const { test } = require('node:test');
const assert = require('node:assert/strict');
const { cancellationBlock, notifyCancellation } = require('../src/services/orderCancellation');
test('cancellation eligibility protects paid and shipping orders', () => {
 const order = {status:'confirmed',payment_method:'cod',payment_status:'pending',fulfilment_status:'unfulfilled'};
 assert.equal(cancellationBlock(order),'');
 for(const overrides of [{status:'pending'},{payment_status:'paid'},{payment_method:'razorpay'},{paid_at:new Date()},{fulfilment_status:'processing'},{fulfilment_status:'shipped'},{fulfilment_status:'delivered'},{shiprocket_order_id:'123'},{shiprocket_shipment_id:'456'},{awb_code:'TRACK'},{shipped_at:new Date()},{fulfilment_error:'Courier timeout'}]) assert.ok(cancellationBlock({...order,...overrides}));
});
test('cancellation notifications go to customer and store without affecting the committed result', async () => {
 const mailer = require('../src/services/mailer'); const previous = mailer.sendMail; const inbox = process.env.ADMIN_ORDER_EMAIL;
 const sent = []; process.env.ADMIN_ORDER_EMAIL='store@example.invalid';
 mailer.sendMail=async mail=>{sent.push(mail);throw new Error('SMTP unavailable');};
 try {
  await notifyCancellation({order_number:'TEST-CANCEL',customer_info:{email:'customer@example.invalid'},items:[],cancellation_reason:'Changed my mind'});
  assert.deepEqual(sent.map(mail=>mail.to).sort(),['customer@example.invalid','store@example.invalid']);
  assert.ok(sent.every(mail=>mail.text.includes('Changed my mind') && mail.text.includes('No COD payment')));
 } finally { mailer.sendMail=previous; if(inbox===undefined) delete process.env.ADMIN_ORDER_EMAIL; else process.env.ADMIN_ORDER_EMAIL=inbox; }
});
