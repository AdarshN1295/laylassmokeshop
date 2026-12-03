const {test}=require('node:test');const assert=require('node:assert/strict');
const {defaults,validateRules,evaluateRules}=require('../src/services/checkoutRules');
const {computeTotals}=require('../src/services/pricing');
test('delivery rules reject missing local coverage and invalid pickup configuration',()=>{
 assert.doesNotThrow(()=>validateRules({...defaults}));
 assert.throws(()=>validateRules({...defaults,localEnabled:true}),/ZIP/);
 assert.throws(()=>validateRules({...defaults,pickupEnabled:true}),/address/);
 assert.throws(()=>validateRules({...defaults,localFee:-1}),/fee/);
 assert.throws(()=>validateRules({...defaults,minimumAge:18}),/21/);
});
test('delivery fees enter server tax calculation and pickup can remain free',()=>{
 const common={items:[{unit_price:100,quantity:1}],gst:{defaultRate:8,pricesIncludeTax:false,taxOnShipping:true,stateRates:[]},shippingState:'OH',paymentMethod:'cod'};
 assert.equal(computeTotals({...common,shippingFee:5}).total,113.4);
 assert.equal(computeTotals({...common,shippingFee:0}).total,108);
});
test('higher minimum age requires new approval and blocked states cannot be bypassed by full name',async()=>{
 const rules={...defaults,ageRequired:true,minimumAge:25};
 const db={query:async sql=>({rows:sql.includes('store_settings')?[{data:rules}]:[{age_verified_at:new Date(),age_verified_minimum:21}]})};
 await assert.rejects(evaluateRules(db,{customerId:'x',state:'OH'}),e=>e.status===403);
 rules.blockedStates=['OH'];
 await assert.rejects(evaluateRules(db,{customerId:'x',state:'Ohio'}),e=>e.status===409);
});
