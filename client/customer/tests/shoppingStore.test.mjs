import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source=(await readFile(new URL('../src/lib/shoppingStore.js',import.meta.url),'utf8'))
 .replace('import { API_BASE_URL } from "./catalog.js";', 'const API_BASE_URL="/api";')
 .replace('import { customerRequest, getCustomerSession } from "./customerAuth.js";', 'const getCustomerSession=()=>globalThis.testSession; const customerRequest=(path,options)=>globalThis.accountRequest(path,options);');
let sequence=0;
async function setup() {
 const storage=new Map(); globalThis.localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
 globalThis.testSession=null;
 let nextId=0;const lists={cart:{},wishlist:{}};const calls=[];
 async function respond(path,{method='GET',body}={}) {
  if(typeof body==='string')body=JSON.parse(body);
  calls.push({path,method,body});
  const [kind,id,action,product]=path.split('/').filter(Boolean);
  let list=lists[kind][id];
  if(!id && method==='POST') {list={id:`guest-${++nextId}`,status:'active',items:[]};lists[kind][list.id]=list;}
  else if(id==='claim'||id==='mine') {
   list=lists[kind].account ||= {id:'account',status:'active',items:[]};
   const guest=lists[kind][body?.[`${kind}Id`]];
   if(guest){list.items.push(...guest.items);delete lists[kind][guest.id];}
  } else if(action==='items') {
   if(body?.productId==='soldout')throw Object.assign(new Error('Not enough stock'),{status:409});
   const productId=String(body?.productId||product?.split('?')[0]);
   const index=list.items.findIndex(item=>item.product_id===productId && (item.variant_id||0)===(body?.variantId||0));
   if(method==='DELETE')list.items.splice(index,1);
   else if(method==='PATCH')list.items[index].quantity=body.quantity;
   else if(index>=0 && kind==='cart')list.items[index].quantity+=body.quantity;
   else if(index<0)list.items.push({product_id:productId,title:'Product',selling_price:'12.50',images:[],quantity:kind==='cart'?body.quantity:8,status:'active',variant_id:body?.variantId||0});
  }
  return {[kind]:JSON.parse(JSON.stringify(list)),success:true};
 }
 globalThis.fetch=async(url,options)=>{
  try { const data=await respond(url.replace('/api',''),options); return {ok:true,status:200,json:async()=>data}; }
  catch(error){ return {ok:false,status:error.status||500,json:async()=>({success:false,message:error.message})}; }
 };
 globalThis.accountRequest=respond;
 const store=await import(`data:text/javascript;base64,${Buffer.from(source+`\n//${sequence++}`).toString('base64')}`);
 return {store,storage,calls};
}
test('guest cart persists and queued additions share one cart; quantity and removal persist',async()=>{
 const {store,storage,calls}=await setup();await store.syncShopping();
 await Promise.all([store.addCart('p1'),store.addCart('p1')]);
 assert.equal(calls.filter(call=>call.path==='/cart'&&call.method==='POST').length,1);
 assert.equal(store.getShoppingSnapshot().cart.items[0].quantity,2);
 assert.equal(store.getShoppingSnapshot().cartAddCount,2);
 assert.ok(storage.get('laylas_guest_cart'));
 await store.changeCart('p1',3);assert.equal(store.getShoppingSnapshot().cart.items[0].quantity,3);
 await store.syncShopping();assert.equal(store.getShoppingSnapshot().cart.items[0].quantity,3);
 await store.changeCart('p1',0);assert.equal(store.getShoppingSnapshot().cart.items.length,0);
});
test('wishlist toggles saved state and account claim clears guest storage; logout hides account data',async()=>{
 const {store,storage,calls}=await setup();await store.syncShopping();
 await store.toggleWishlist('p1');assert.equal(store.getShoppingSnapshot().wishlist.items.length,1);
 await store.toggleWishlist('p1');assert.equal(store.getShoppingSnapshot().wishlist.items.length,0);
 await store.toggleWishlist('p2');await store.addCart('p2');
 globalThis.testSession={customer:{id:'customer-1'}};await store.syncShopping();
 assert.equal(store.getShoppingSnapshot().wishlist.items[0].product_id,'p2');
 assert.equal(store.getShoppingSnapshot().cart.id,'account');
 assert.equal(storage.size,0);assert.equal(calls.filter(call=>call.path.endsWith('/claim')).length,2);
 globalThis.testSession=null;await store.syncShopping();
 assert.equal(store.getShoppingSnapshot().cart,null);assert.equal(store.getShoppingSnapshot().wishlist,null);
});
test('failed shopping mutation preserves list and exposes error',async()=>{
 const {store}=await setup();await store.syncShopping();await store.addCart('p1');
 await assert.rejects(store.addCart('soldout'),/Not enough stock/);
 assert.equal(store.getShoppingSnapshot().cart.items.length,1);
 assert.match(store.getShoppingSnapshot().error,/Not enough stock/);
 assert.equal(store.getShoppingSnapshot().cartAddCount,1);
});
