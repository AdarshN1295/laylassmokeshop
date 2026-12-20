process.env.COMMERCE_PHASE='2';
// Opt-in local database acceptance test. All test records are rolled back.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
process.env.DOTENV_CONFIG_QUIET='true';
process.env.ONLINE_PAYMENTS_ENABLED='false';
process.env.COD_ENABLED='true';
test('shopping API: stock, persistence, account merge and owner isolation', {skip:process.env.RUN_SHOPPING_DB_TEST!=='1'},async()=>{
 const dbPath=require.resolve('../src/config/db');const pool=require(dbPath);
 const connection=await pool.connect();let server;let nesting=0;
 await connection.query('BEGIN');
 await connection.query("INSERT INTO store_settings(section,data) VALUES('checkout-rules',$1) ON CONFLICT(section) DO UPDATE SET data=EXCLUDED.data",[JSON.stringify({homeEnabled:true,pickupEnabled:false,localEnabled:false,ageRequired:false,allowedStates:[],blockedStates:[],localZips:[],homeFee:0,localFee:0})]);
 const transaction={
  async query(sql,params){
   if(sql==='BEGIN'){nesting++;return connection.query(`SAVEPOINT shopping_${nesting}`);}
   if(sql==='COMMIT'){const result=await connection.query(`RELEASE SAVEPOINT shopping_${nesting}`);nesting--;return result;}
   if(sql==='ROLLBACK'&&!nesting)return {rows:[],rowCount:0}; // Like a real database: nothing open, nothing to undo.
   if(sql==='ROLLBACK'){await connection.query(`ROLLBACK TO SAVEPOINT shopping_${nesting}`);const result=await connection.query(`RELEASE SAVEPOINT shopping_${nesting}`);nesting--;return result;}
   return connection.query(sql,params);
  },release(){}
 };
 require.cache[dbPath].exports={query:transaction.query,connect:async()=>transaction};
 try {
  const productId=randomUUID(),customerId=randomUUID(),otherId=randomUUID();
  await connection.query("INSERT INTO products(id,title,selling_price,quantity,available,status,images) VALUES($1,'Shopping integration test',12.5,3,TRUE,'active','[]')",[productId]);
  for(const id of [customerId,otherId])await connection.query('INSERT INTO customers(id,email) VALUES($1,$2)',[id,`${id}@example.invalid`]);
  require("../src/services/mailer").sendMail=async()=>true; // Never send integration-test email.
  const {signAccessToken}=require('../src/services/customerAuth');
  const customer=(await connection.query('SELECT * FROM customers WHERE id=$1',[customerId])).rows[0];
  const other=(await connection.query('SELECT * FROM customers WHERE id=$1',[otherId])).rows[0];
  const token=signAccessToken(customer),otherToken=signAccessToken(other);
  const express=require('express');const app=express();app.use(express.json());app.use('/cart',require('../src/routes/cartRoutes'));app.use('/wishlist',require('../src/routes/wishlistRoutes'));app.use('/auth',require('../src/routes/customerAuthRoutes'));app.use('/orders',require('../src/routes/orderRoutes'));app.use('/payment',require('../src/routes/payments'));app.use('/customers',require('../src/routes/customerRoutes'));
  server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  async function call(path,method='GET',body,bearer){const response=await fetch(`http://127.0.0.1:${server.address().port}${path}`,{method,headers:{'Content-Type':'application/json',...(bearer?{Authorization:`Bearer ${bearer}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,...await response.json()};}
  const addressInput={fullName:'Test Customer',phone:'(614) 555-0123',address1:'123 Main St',address2:'Apt 2',city:'Columbus',state:'Ohio',zipCode:'43215-1234',country:'US'};
  const firstAddress=await call('/auth/addresses','POST',addressInput,token);
  assert.equal(firstAddress.status,201);assert.equal(firstAddress.address.state,'OH');assert.equal(firstAddress.address.phone,'+16145550123');assert.equal(firstAddress.address.zipCode,'43215-1234');assert.equal(firstAddress.address.isDefault,true);
  const secondAddress=await call('/auth/addresses','POST',{...addressInput,label:'Work',isDefault:true},token);
  assert.equal(secondAddress.status,201);
  const addressList=(await call('/auth/addresses','GET',undefined,token)).addresses;
  assert.equal(addressList.filter(address=>address.isDefault).length,1);
  assert.equal((await call(`/auth/addresses/${firstAddress.address.id}`,'PUT',addressInput,otherToken)).status,404);
  assert.equal((await call(`/auth/addresses/${firstAddress.address.id}`,'DELETE',undefined,otherToken)).status,404);
  assert.equal((await call(`/auth/addresses/${secondAddress.address.id}`,'DELETE',undefined,token)).status,200);
  assert.equal((await call('/auth/addresses','GET',undefined,token)).addresses[0].isDefault,true);
  assert.equal((await call('/auth/addresses','POST',{...addressInput,state:'Invalid'},token)).status,400);
  const cart=(await call('/cart','POST',{})).cart;
  let result=await call(`/cart/${cart.id}/items`,'POST',{productId,quantity:2});assert.equal(result.status,200);assert.equal(result.cart.items[0].quantity,2);
  assert.equal((await call(`/cart/${cart.id}/items`,'POST',{productId,quantity:2})).status,409);
  assert.equal((await call(`/cart/${cart.id}/items/${productId}`,'PATCH',{quantity:4})).status,409);
  const wishlist=(await call('/wishlist','POST',{})).wishlist;
  assert.equal((await call(`/wishlist/${wishlist.id}/items`,'POST',{productId})).status,200);
  assert.equal((await call(`/wishlist/${wishlist.id}/items`,'POST',{productId})).wishlist.items.length,1);
  result=await call('/cart/claim','POST',{cartId:cart.id},token);assert.equal(result.status,200);const ownedCart=result.cart;
  assert.equal(ownedCart.items[0].quantity,2);
  result=await call('/wishlist/claim','POST',{wishlistId:wishlist.id},token);assert.equal(result.status,200);const ownedWish=result.wishlist;
  assert.equal(ownedWish.items[0].product_id,productId);
  assert.equal((await call(`/cart/${ownedCart.id}`)).status,401);
  assert.equal((await call(`/cart/${ownedCart.id}`,'GET',undefined,otherToken)).status,403);
  assert.equal((await call(`/wishlist/${ownedWish.id}/items/${productId}`,'DELETE',undefined,otherToken)).status,403);
  assert.equal((await call('/cart/mine','GET',undefined,token)).cart.items[0].quantity,2);
  // Configure a fictional test-only tax rate inside the outer rollback transaction.
  await connection.query("INSERT INTO store_settings(section,data) VALUES('sales-tax-settings',$1) ON CONFLICT(section) DO UPDATE SET data=EXCLUDED.data",[JSON.stringify({defaultRate:5,pricesIncludeTax:false,taxOnShipping:false,stateRates:[]})]);
  assert.equal((await call('/orders/checkout-config','GET',undefined,token)).taxReady,true);
  assert.equal((await call('/orders/pickup-check?zipCode=43215')).available,false);
  assert.equal((await call('/orders/pickup-check?zipCode=00000')).available,false);
  const quote=await call(`/orders/quote?cartId=${ownedCart.id}&state=OH`,'GET',undefined,token);
  assert.equal(quote.status,200);assert.equal(quote.totals.currency,'USD');assert.equal(quote.totals.total,26.25);assert.equal(quote.paymentMethod,'cod');
  assert.equal((await call('/orders/quote?cartId='+ownedCart.id+'&state=OH&delivery=pickup','GET',undefined,token)).status,400);
  assert.equal((await call('/orders/checkout-config','GET',undefined,token)).paymentMethods[0].id,'cod');
  assert.equal((await call('/payment/create-order','POST',{},token)).status,503);
  process.env.COD_ENABLED='false';
  assert.deepEqual((await call('/orders/checkout-config','GET',undefined,token)).paymentMethods,[]);
  assert.equal((await call('/orders/place-order','POST',{},token)).status,503);
  process.env.COD_ENABLED='true';
  const checkout={ageConfirmed:true,termsAccepted:true,privacyAcknowledged:true,cartId:ownedCart.id,paymentMethod:'cod',shippingAddress:addressInput,expectedTotal:26.25};
  assert.equal((await call('/orders/place-order','POST',checkout,otherToken)).status,404);
  assert.equal((await call('/orders/place-order','POST',{...checkout,expectedTotal:1},token)).status,409);
  assert.equal((await call('/orders/place-order','POST',{...checkout,termsAccepted:false},token)).status,400);
  assert.equal((await call('/orders/place-order','POST',{...checkout,ageConfirmed:false},token)).status,400);
  assert.equal((await call('/orders/place-order','POST',{...checkout,privacyAcknowledged:false},token)).status,400);
  const placed=await call('/orders/place-order','POST',checkout,token);
  assert.equal(placed.status,201);assert.equal(placed.order.fulfillment_details.consents.termsAccepted,true);assert.ok(placed.order.fulfillment_details.consents.acceptedAt);assert.equal(placed.order.customer.email,customer.email);
  assert.equal(placed.order.total_amount,26.25);assert.equal(placed.order.payment_status,'pending');
  const replay=await call('/orders/place-order','POST',checkout,token);
  assert.equal(replay.order.order_number,placed.order.order_number);assert.equal(replay.alreadyPlaced,true);
  assert.equal(Number((await connection.query('SELECT quantity FROM products WHERE id=$1',[productId])).rows[0].quantity),1);
  assert.equal((await call(`/orders/number/${placed.order.order_number}`,'GET',undefined,otherToken)).status,404);
  assert.equal((await call(`/orders/number/${placed.order.order_number}`,'GET',undefined,token)).order.order_number,placed.order.order_number);
  assert.equal((await call(`/orders/cart/${ownedCart.id}`,'GET',undefined,token)).order.order_number,placed.order.order_number);

  // Variants reserve both variant and base inventory, with atomic rollback on failure.
  const nextCart=(await call('/cart/mine','GET',undefined,token)).cart;
  await connection.query('UPDATE products SET quantity=10 WHERE id=$1',[productId]);
  const sku=`variant-${randomUUID()}`;
  await connection.query("INSERT INTO product_variants(product_id,title,sku,selling_price,quantity,available,position) VALUES($1,'COD variant',$2,15,1,TRUE,0)",[productId,sku]);
  const variant=(await connection.query('SELECT id FROM product_variants WHERE sku=$1',[sku])).rows[0];
  assert.equal((await call(`/cart/${nextCart.id}/items`,'POST',{productId,quantity:1,variantId:variant.id},token)).status,200);
  await connection.query('UPDATE product_variants SET quantity=0 WHERE id=$1',[variant.id]);
  assert.equal((await call(`/orders/quote?cartId=${nextCart.id}&state=OH`,'GET',undefined,token)).status,409);
  await connection.query('UPDATE product_variants SET quantity=1 WHERE id=$1',[variant.id]);
  const variantQuote=await call(`/orders/quote?cartId=${nextCart.id}&state=OH`,'GET',undefined,token);
  assert.equal(variantQuote.totals.total,15.75);
  const variantCheckout={...checkout,cartId:nextCart.id,expectedTotal:variantQuote.totals.total};
  assert.equal((await call('/orders/place-order','POST',variantCheckout)).status,401);
  assert.equal((await call('/orders/place-order','POST',{...variantCheckout,shippingAddress:{}},token)).status,400);
  assert.equal((await call('/orders/place-order','POST',{...variantCheckout,paymentMethod:'razorpay'},token)).status,400);
  await connection.query('UPDATE products SET quantity=0 WHERE id=$1',[productId]);
  assert.equal((await call('/orders/place-order','POST',variantCheckout,token)).status,409);
  assert.equal(Number((await connection.query('SELECT quantity FROM product_variants WHERE id=$1',[variant.id])).rows[0].quantity),1);
  await connection.query('UPDATE products SET quantity=10 WHERE id=$1',[productId]);
  const variantOrder=await call('/orders/place-order','POST',variantCheckout,token);
  assert.equal(variantOrder.status,201);
  assert.equal(Number((await connection.query('SELECT quantity FROM product_variants WHERE id=$1',[variant.id])).rows[0].quantity),0);
  assert.equal(Number((await connection.query('SELECT quantity FROM products WHERE id=$1',[productId])).rows[0].quantity),9);
  // Only the owner can record cash; a repeat must not change collection metadata.
  let admin=(await connection.query('SELECT * FROM admin_users LIMIT 1')).rows[0];
  if(!admin){const id=randomUUID();await connection.query("INSERT INTO admin_users(id,email,password_hash,full_name,role) VALUES($1,$2,'unused','COD Test Owner','owner')",[id,`${id}@example.invalid`]);admin=(await connection.query('SELECT * FROM admin_users WHERE id=$1',[id])).rows[0];}
  const adminToken=require('../src/services/adminAuth').signAccessToken(admin);
  const firstPage=await call('/orders?page=1&limit=1','GET',undefined,adminToken);
  assert.equal(firstPage.status,200);assert.equal(firstPage.orders.length,1);assert.ok(firstPage.total>=2);assert.equal(firstPage.page,1);
  const secondPage=await call('/orders?page=2&limit=1','GET',undefined,adminToken);
  assert.equal(secondPage.orders.length,1);assert.notEqual(firstPage.orders[0].id,secondPage.orders[0].id);

  assert.equal((await call(`/orders/${placed.order.id}/collect-cod`,'POST',{confirmed:true},token)).status,401);
  assert.equal((await call(`/orders/${placed.order.id}/collect-cod`,'POST',{},adminToken)).status,400);
  const collected=await call(`/orders/${placed.order.id}/collect-cod`,'POST',{confirmed:true},adminToken);
  assert.equal(collected.status,200);assert.equal(collected.order.payment_status,'paid');
  assert.ok(collected.order.paid_at);
  assert.equal(new Date(collected.order.paid_at).getMonth(),new Date().getMonth());
  const firstCollection=(await connection.query('SELECT paid_at,payment_details FROM orders WHERE id=$1',[placed.order.id])).rows[0];
  const recollected=await call(`/orders/${placed.order.id}/collect-cod`,'POST',{confirmed:true},adminToken);
  assert.equal(recollected.alreadyCollected,true);
  assert.equal(recollected.order.paid_at,collected.order.paid_at);
  const afterReplay=(await connection.query('SELECT paid_at,payment_details FROM orders WHERE id=$1',[placed.order.id])).rows[0];
  assert.deepEqual(afterReplay,firstCollection);
  // Cancellation is ownership checked, restores both stock levels once, and reverses purchase totals.
  const cancelPath = `/orders/${variantOrder.order.id}/cancel`;
  assert.equal(variantOrder.order.can_cancel,true);
  assert.equal((await call(cancelPath,'POST',{reason:'Changed my mind'})).status,401);
  assert.equal((await call(cancelPath,'POST',{reason:'Changed my mind'},otherToken)).status,404);
  assert.equal((await call(cancelPath,'POST',{reason:'x'},token)).status,400);
  assert.equal((await call(`/orders/${placed.order.id}/cancel`,'POST',{reason:'Changed my mind'},token)).status,409);
  await connection.query("UPDATE orders SET fulfilment_status='processing' WHERE id=$1",[variantOrder.order.id]);
  assert.equal((await call(cancelPath,'POST',{reason:'Changed my mind'},token)).status,409);
  await connection.query("UPDATE orders SET fulfilment_status='unfulfilled' WHERE id=$1",[variantOrder.order.id]);
  const cancelledOrder=await call(cancelPath,'POST',{reason:'Changed my mind'},token);
  assert.equal(cancelledOrder.status,200);assert.equal(cancelledOrder.order.status,'cancelled');
  assert.equal(cancelledOrder.order.payment_status,'cancelled');assert.equal(cancelledOrder.order.can_cancel,false);
  assert.equal(cancelledOrder.order.cancelled_by,'customer');assert.ok(cancelledOrder.order.cancelled_at);
  assert.equal(Number((await connection.query('SELECT quantity FROM products WHERE id=$1',[productId])).rows[0].quantity),10);
  assert.equal(Number((await connection.query('SELECT quantity FROM product_variants WHERE id=$1',[variant.id])).rows[0].quantity),1);
  const cancelledReplay=await call(cancelPath,'POST',{reason:'Changed my mind'},token);
  assert.equal(cancelledReplay.alreadyCancelled,true);
  assert.equal((await call(`/orders/${variantOrder.order.id}/admin-cancel`,'POST',{reason:'Admin retry'},adminToken)).alreadyCancelled,true);
  assert.equal((await call(`/orders/${variantOrder.order.id}/collect-cod`,'POST',{confirmed:true},adminToken)).status,409);
  assert.equal((await call(`/orders/${variantOrder.order.id}/ship`,'POST',{},adminToken)).status,409);
  assert.equal((await call(`/orders/${variantOrder.order.id}/admin-cancel`,'POST',{reason:'Admin retry'},token)).status,401);
  assert.equal(Number((await connection.query('SELECT quantity FROM products WHERE id=$1',[productId])).rows[0].quantity),10);
  const customerAfterCancel=(await connection.query('SELECT orders_count,total_spent FROM customers WHERE id=$1',[customerId])).rows[0];
  assert.equal(Number(customerAfterCancel.orders_count),1);assert.equal(Number(customerAfterCancel.total_spent),26.25);
  // Place another order and cancel it from admin, preserving the actor and reason.
  const adminCart=(await call('/cart/mine','GET',undefined,token)).cart;
  await call(`/cart/${adminCart.id}/items`,'POST',{productId,quantity:1},token);
  const adminQuote=await call(`/orders/quote?cartId=${adminCart.id}&state=OH`,'GET',undefined,token);
  const adminPlaced=await call('/orders/place-order','POST',{...checkout,cartId:adminCart.id,expectedTotal:adminQuote.totals.total},token);
  const adminCancelled=await call(`/orders/${adminPlaced.order.id}/admin-cancel`,'POST',{reason:'Customer requested cancellation'},adminToken);
  assert.equal(adminCancelled.status,200);assert.equal(adminCancelled.order.cancelled_by,'admin');
  assert.equal(adminCancelled.order.cancellation_reason,'Customer requested cancellation');
  assert.equal((await call(`/orders/number/${adminPlaced.order.order_number}`,'GET',undefined,token)).order.status,'cancelled');
  // Customer records are never readable or writable anonymously.
  assert.equal((await call('/customers','POST',{email:customer.email,fullName:'Attacker'})).status,401);
  assert.equal((await call('/customers','POST',{email:customer.email,fullName:'Attacker'},token)).status,401);
  // Configurable age, restrictions, pickup and local delivery lifecycle.
  const rules={ageRequired:true,minimumAge:21,homeEnabled:true,pickupEnabled:true,localEnabled:true,allowedStates:['OH'],blockedStates:[],localZips:['43215'],pickupAddress:{address1:'123 Test Street',city:'Columbus',state:'OH',zipCode:'43215'},pickupInstructions:'Bring your order number',localInstructions:'Call on arrival'};
  await connection.query("INSERT INTO store_settings(section,data) VALUES('checkout-rules',$1) ON CONFLICT(section) DO UPDATE SET data=EXCLUDED.data",[JSON.stringify(rules)]);
  const rulesCart=(await call('/cart/mine','GET',undefined,token)).cart;
  await call(`/cart/${rulesCart.id}/items`,'POST',{productId,quantity:1},token);
  const ruleQuote=`/orders/quote?cartId=${rulesCart.id}&state=OH&delivery=pickup`;
  assert.equal((await call(ruleQuote,'GET',undefined,token)).status,403);
  assert.equal((await call(`/orders/customers/${customerId}/verify-age`,'POST',{confirmed:true},token)).status,401);
  assert.equal((await call(`/orders/customers/${customerId}/verify-age`,'POST',{confirmed:true},adminToken)).status,200);
  // Online checkout enforces the same sign-in, ownership, consent, age and destination rules as COD.
  const razorpay=require('../src/config/razorpay');const crypto=require('node:crypto');
  const savedEnv=Object.fromEntries(['RAZORPAY_KEY_ID','RAZORPAY_KEY_SECRET','ONLINE_PAYMENTS_ENABLED'].map(key=>[key,process.env[key]]));
  Object.assign(process.env,{RAZORPAY_KEY_ID:'test',RAZORPAY_KEY_SECRET:'test-secret',ONLINE_PAYMENTS_ENABLED:'true'});
  let providerOrder;
  razorpay.orders={create:async input=>providerOrder={id:`order_${randomUUID()}`,...input}};
  razorpay.payments={fetch:async id=>({id,order_id:providerOrder.id,status:'captured',amount:providerOrder.amount,currency:providerOrder.currency,email:other.email,method:'card'})};
  const onlineCart=(await call('/cart/mine','GET',undefined,token)).cart;
  await call(`/cart/${onlineCart.id}/items/${productId}`,'DELETE',undefined,token);
  await connection.query('UPDATE product_variants SET quantity=5 WHERE id=$1',[variant.id]);
  const baseStock=Number((await connection.query('SELECT quantity FROM products WHERE id=$1',[productId])).rows[0].quantity);
  assert.equal((await call(`/cart/${onlineCart.id}/items`,'POST',{productId,quantity:2,variantId:variant.id},token)).status,200);
  const online={...checkout,cartId:onlineCart.id,paymentMethod:'razorpay'};
  assert.equal((await call('/payment/create-order','POST',online)).status,401);
  assert.equal((await call('/payment/create-order','POST',online,otherToken)).status,404);
  assert.equal((await call('/payment/create-order','POST',{...online,ageConfirmed:false},token)).status,400);
  assert.equal((await call('/payment/create-order','POST',{...online,shippingAddress:{...addressInput,state:'CA'}},token)).status,409);
  await connection.query('UPDATE customers SET age_verified_at=NULL WHERE id=$1',[customerId]);
  assert.equal((await call('/payment/create-order','POST',online,token)).status,403);
  await connection.query('UPDATE customers SET age_verified_at=CURRENT_TIMESTAMP WHERE id=$1',[customerId]);
  assert.equal(providerOrder,undefined);
  const started=await call('/payment/create-order','POST',online,token);
  assert.equal(started.status,200);assert.equal(started.order.delivery_method,'home');assert.equal(started.order.fulfillment_details.consents.ageConfirmed,true);
  const signature=crypto.createHmac('sha256','test-secret').update(`${providerOrder.id}|pay_test`).digest('hex');
  const verification={razorpay_order_id:providerOrder.id,razorpay_payment_id:'pay_test',razorpay_signature:signature};
  assert.equal((await call('/payment/verify','POST',verification)).order.payment_status,'paid');
  assert.equal((await call('/payment/verify','POST',verification)).alreadyPaid,true);
  // Stock drops once on both levels, and the order stays with the account that placed it.
  assert.equal(Number((await connection.query('SELECT quantity FROM product_variants WHERE id=$1',[variant.id])).rows[0].quantity),3);
  assert.equal(Number((await connection.query('SELECT quantity FROM products WHERE id=$1',[productId])).rows[0].quantity),baseStock-2);
  assert.equal((await connection.query('SELECT customer_id FROM orders WHERE id=$1',[started.order.id])).rows[0].customer_id,customerId);
  for(const [key,value] of Object.entries(savedEnv)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
  // The paid cart is closed, so the pickup checks below continue on a fresh one.
  Object.assign(rulesCart,(await call('/cart/mine','GET',undefined,token)).cart);
  await call(`/cart/${rulesCart.id}/items`,'POST',{productId,quantity:1},token);
  const pickupQuote=await call(ruleQuote.replace(onlineCart.id,rulesCart.id),'GET',undefined,token);assert.equal(pickupQuote.status,200);
  assert.equal((await call(`/orders/quote?cartId=${rulesCart.id}&state=CA&delivery=home`,'GET',undefined,token)).status,409);
  assert.equal((await call(`/orders/quote?cartId=${rulesCart.id}&state=OH&delivery=local&zipCode=99999`,'GET',undefined,token)).status,409);
  assert.equal((await call(`/orders/quote?cartId=${rulesCart.id}&state=OH&delivery=local&zipCode=43215`,'GET',undefined,token)).status,200);
  const picked=await call('/orders/place-order','POST',{...checkout,cartId:rulesCart.id,delivery:'pickup',shippingAddress:{fullName:addressInput.fullName,phone:addressInput.phone},expectedTotal:pickupQuote.totals.total},token);
  assert.equal(picked.status,201);assert.equal(picked.order.delivery_method,'pickup');assert.equal(picked.order.shipping_address.address1,'123 Test Street');
  assert.equal((await call(`/orders/${picked.order.id}/ship`,'POST',{},adminToken)).status,409);
  assert.equal((await call(`/orders/${picked.order.id}/complete-local`,'POST',{},adminToken)).status,409);
  assert.equal((await call(`/orders/${picked.order.id}/collect-cod`,'POST',{confirmed:true},adminToken)).status,200);
  assert.equal((await call(`/orders/${picked.order.id}/complete-local`,'POST',{},adminToken)).order.fulfilment_status,'delivered');
  assert.equal((await call(`/orders/${picked.order.id}/complete-local`,'POST',{},adminToken)).status,409);
  rules.blockedStates=['OH'];await connection.query("UPDATE store_settings SET data=$1 WHERE section='checkout-rules'",[JSON.stringify(rules)]);
  const blockedCart=(await call('/cart/mine','GET',undefined,token)).cart;
  await call(`/cart/${blockedCart.id}/items`,'POST',{productId,quantity:1},token);
  assert.equal((await call(`/orders/quote?cartId=${blockedCart.id}&state=Ohio`,'GET',undefined,token)).status,409);
  await call(`/cart/${blockedCart.id}/items/${productId}`,'DELETE',undefined,token);
  assert.equal((await call('/cart/mine','GET',undefined,token)).cart.items.length,0);
  assert.equal((await call(`/wishlist/${ownedWish.id}/items/${productId}`,'DELETE',undefined,token)).wishlist.items.length,0);

  // Phase 1 must override saved Phase 2 settings and reject forged delivery/payment requests.
  rules.blockedStates=[];await connection.query("UPDATE store_settings SET data=$1 WHERE section='checkout-rules'",[JSON.stringify(rules)]);
  process.env.COMMERCE_PHASE='1';
  process.env.ONLINE_PAYMENTS_ENABLED='true';
  const phaseConfig=await call('/orders/checkout-config','GET',undefined,token);
  assert.equal(phaseConfig.commercePhase,1);
  assert.equal(phaseConfig.homeEnabled,false);assert.equal(phaseConfig.localEnabled,false);assert.equal(phaseConfig.pickupEnabled,true);
  assert.deepEqual(phaseConfig.paymentMethods,[{id:'cod',label:'Cash at pickup'}]);
  const phaseCart=(await call('/cart/mine','GET',undefined,token)).cart;
  await call(`/cart/${phaseCart.id}/items`,'POST',{productId,quantity:1},token);
  assert.equal((await call(`/orders/quote?cartId=${phaseCart.id}&state=OH&delivery=home`,'GET',undefined,token)).status,400);
  assert.equal((await call(`/orders/quote?cartId=${phaseCart.id}&state=OH&delivery=local&zipCode=43215`,'GET',undefined,token)).status,400);
  const phaseQuote=await call(`/orders/quote?cartId=${phaseCart.id}&state=OH&delivery=pickup`,'GET',undefined,token);
  assert.equal(phaseQuote.status,200);assert.equal(Number(phaseQuote.totals.shippingAmount),0);
  const phasePayload={...checkout,cartId:phaseCart.id,delivery:'pickup',shippingAddress:{fullName:'Pickup Customer',phone:addressInput.phone},expectedTotal:phaseQuote.totals.total};
  assert.equal((await call('/orders/place-order','POST',{...phasePayload,paymentMethod:'razorpay'},token)).status,400);
  const phaseOrder=await call('/orders/place-order','POST',phasePayload,token);
  assert.equal(phaseOrder.status,201);assert.equal(phaseOrder.order.delivery_method,'pickup');assert.equal(phaseOrder.order.payment_status,'pending');
  const profile=(await connection.query('SELECT full_name,phone FROM customers WHERE id=$1',[customerId])).rows[0];
  assert.equal(profile.full_name,'Pickup Customer');assert.equal(profile.phone,phaseOrder.order.shipping_address.phone);
  assert.equal((await call('/orders/place-order','POST',phasePayload,token)).order.id,phaseOrder.order.id);
  assert.equal((await call(`/orders/${phaseOrder.order.id}/complete-local`,'POST',{},adminToken)).status,409);
  assert.equal((await call(`/orders/${phaseOrder.order.id}/collect-cod`,'POST',{confirmed:true},adminToken)).status,200);
  assert.equal((await call(`/orders/${phaseOrder.order.id}/complete-local`,'POST',{},adminToken)).order.fulfilment_status,'delivered');
 } finally {
  if(server)await new Promise(resolve=>server.close(resolve));
  await connection.query('ROLLBACK');connection.release();await pool.end();
 }
});
