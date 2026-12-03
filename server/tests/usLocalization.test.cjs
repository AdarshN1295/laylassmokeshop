const {test}=require('node:test');
const assert=require('node:assert/strict');
const dbPath=require.resolve('../src/config/db');
require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:{query:async()=>({rows:[]})}};
const {computeTotals,getGstSettings}=require('../src/services/pricing');
const {validateShippingAddress,validateCustomer}=require('../src/services/validation');
test('USD totals use cents, configured tax, and no inherited COD fee',()=>{
 const totals=computeTotals({items:[{unit_price:19.99,quantity:2}],gst:{defaultRate:5,pricesIncludeTax:false,taxOnShipping:false,stateRates:[]},paymentMethod:'cod'});
 assert.equal(totals.currency,'USD');assert.equal(totals.total,41.98);assert.equal(totals.amountInCents,4198);assert.equal(totals.codFee,0);
});
test('US address accepts ZIP+4 and formatted phone; rejects Indian-only address',()=>{
 const address={fullName:'Customer',phone:'+1 (614) 555-0123',address1:'123 Main St',city:'Columbus',state:'OH',zipCode:'43215-1234'};
 const result=validateShippingAddress(address);assert.equal(result.error,undefined);assert.equal(result.address.country,'US');assert.equal(result.address.pincode,'43215-1234');
 assert.ok(validateShippingAddress({...address,country:'India'}).error);
 assert.ok(validateShippingAddress({...address,zipCode:'452010'}).error);
 assert.equal(validateCustomer({phone:'+1 (614) 555-0123'}).error,undefined);
});
test('checkout requires explicit US tax configuration',async()=>{
 delete process.env.US_SALES_TAX_RATE;await assert.rejects(getGstSettings(),/Configure US sales tax/);
 process.env.US_SALES_TAX_RATE='0';assert.equal((await getGstSettings()).defaultRate,0);delete process.env.US_SALES_TAX_RATE;
});

test('US addresses normalize state, ZIP+4 and phone without accepting malformed data',()=>{
 const base={fullName:'Customer',phone:'1-614-555-0123',address1:'123 Main St',city:'Columbus',state:'ohio',zipCode:'012341234'};
 const result=validateShippingAddress(base);assert.equal(result.address.state,'OH');assert.equal(result.address.pincode,'01234-1234');assert.equal(result.address.phone,'+16145550123');
 for(const patch of [{state:'Unknown'},{zipCode:'43215-12345'},{phone:'+44 20 1234 5678'},{state:'AE',city:'Columbus'}])assert.ok(validateShippingAddress({...base,...patch}).error);
 assert.equal(validateShippingAddress({...base,state:'AE',city:'APO'}).error,undefined);
});
