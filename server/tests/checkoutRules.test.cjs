process.env.COMMERCE_PHASE='2';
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

test('approved delivery configuration covers fifty states and only the approved Ohio local ZIPs',async()=>{
 const approved=require('../src/config/approvedDelivery.json');
 assert.equal(new Set(approved.allowedStates).size,50);
 const rules={...defaults,...approved};const db={query:async()=>({rows:[{data:rules}]})};
 for(const state of approved.allowedStates)await evaluateRules(db,{delivery:'home',state});
 for(const zipCode of ['43201','43202','43210','43212','43214','43215','43201-1234'])await evaluateRules(db,{delivery:'local',state:'OH',zipCode});
 for(const [state,zipCode] of [['OH','43203'],['CA','43201'],['OH','43201xyz']])await assert.rejects(evaluateRules(db,{delivery:'local',state,zipCode}),e=>e.status===409);
 const pickup=await evaluateRules(db,{delivery:'pickup',state:'CA'});assert.equal(pickup.state,'OH');assert.equal(pickup.details.address.address1,'2498 Summit St');
 rules.blockedStates=['CA'];await assert.rejects(evaluateRules(db,{delivery:'home',state:'CA'}),e=>e.status===409);
});
