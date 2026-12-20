const {pickupOnly}=require('../config/commercePhase');
const approved=require('../config/approvedDelivery.json');
const {HttpError}=require('./orderService');
const defaults={ageRequired:false,minimumAge:21,homeFee:0,localFee:0,homeEnabled:true,pickupEnabled:false,localEnabled:false,allowedStates:[],blockedStates:[],localZips:[],pickupAddress:{},pickupInstructions:'',localInstructions:''};
async function readRules(db){const row=(await db.query("SELECT data FROM store_settings WHERE section='checkout-rules'")).rows[0];const data=typeof row?.data==='string'?JSON.parse(row.data):row?.data;const rules={...defaults,...data};return pickupOnly()?{...rules,homeEnabled:false,localEnabled:false,pickupEnabled:true,pickupAddress:{...approved.pickupAddress,...rules.pickupAddress},pickupInstructions:rules.pickupInstructions||approved.pickupInstructions}:rules;}
function validateRules(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Invalid rules');
 for(const key of ['homeFee','localFee'])if(data[key]!==undefined&&(!Number.isFinite(data[key])||data[key]<0||data[key]>10000))throw new Error('Invalid delivery fee');
 for(const key of ['ageRequired','homeEnabled','pickupEnabled','localEnabled'])if(typeof data[key]!=='boolean')throw new Error(key+' must be true or false');
 if(!Number.isInteger(data.minimumAge)||data.minimumAge<21||data.minimumAge>120)throw new Error('Minimum age must be 21 or greater');
 for(const key of ['allowedStates','blockedStates','localZips'])if(!Array.isArray(data[key])||data[key].length>500||data[key].some(v=>typeof v!=='string'||!(key==='localZips'?/^\d{5}$/:/^[A-Z]{2}$/).test(v)))throw new Error('Invalid '+key);
 if(data.localEnabled&&!data.localZips.length)throw new Error('Add local delivery ZIP codes first');
 if(data.pickupEnabled){const a=data.pickupAddress;if(!a||!a.address1||!a.city||!a.state||!/^\d{5}$/.test(a.zipCode||''))throw new Error('Complete pickup address first');}
 return data;
}
async function evaluateRules(db,{customerId,delivery='home',state,zipCode}){
 const rules=await readRules(db);
 if(!['home','pickup','local'].includes(delivery))throw new HttpError(400,'Invalid delivery method');
 if(!rules[delivery==='home'?'homeEnabled':delivery==='pickup'?'pickupEnabled':'localEnabled'])throw new HttpError(400,'This delivery method is unavailable');
 const normalizeUsState=value=>require('../config/usStates.json').find(([code,name])=>code.toLowerCase()===String(value||'').toLowerCase()||name.toLowerCase()===String(value||'').toLowerCase())?.[0];
 const destination=normalizeUsState(delivery==='pickup'?rules.pickupAddress.state:state);
 if(!destination)throw new HttpError(400,'Select a valid US state');
 if(rules.blockedStates.includes(destination)||(rules.allowedStates.length&&!rules.allowedStates.includes(destination)))throw new HttpError(409,'Orders are not available for this destination');
 if(delivery==='local'&&rules.localState&&destination!==rules.localState)throw new HttpError(409,'Local delivery is not available in this state');
 if(delivery==='local'&&(!/^\d{5}(?:-\d{4})?$/.test(String(zipCode||''))||!rules.localZips.includes(String(zipCode).slice(0,5))))throw new HttpError(409,'Local delivery is not available for this ZIP code');
 if(rules.ageRequired){const customer=(await db.query('SELECT age_verified_at, age_verified_minimum FROM customers WHERE id=$1',[customerId])).rows[0];if(!customer?.age_verified_at || Number(customer.age_verified_minimum||0)<rules.minimumAge)throw new HttpError(403,'Age verification is required. Contact the store to complete verification before ordering.');}
 return {rules,state:destination,details:delivery==='pickup'?{address:rules.pickupAddress,instructions:rules.pickupInstructions}:delivery==='local'?{instructions:rules.localInstructions}:{}};
}
// Checks every checkout must pass, whichever way it is paid: consents, age verification and
// delivery restrictions. Returns the address to validate, the fee, and what to store on the order.
async function prepareCheckout(db,{customerId,body}){
 if(body.ageConfirmed!==true || body.termsAccepted!==true || body.privacyAcknowledged!==true) throw new HttpError(400,'Confirm your age and acknowledge the required policies before placing your order.');
 const delivery=body.delivery||'home',input=body.shippingAddress;
 const {rules,details}=await evaluateRules(db,{customerId,delivery,state:input?.state,zipCode:input?.zipCode});
 return {
  delivery,
  address:delivery==='pickup'?{...rules.pickupAddress,fullName:input?.fullName,phone:input?.phone,country:'US'}:input,
  shippingFee:delivery==='pickup'?0:delivery==='local'?rules.localFee:rules.homeFee,
  details:{...details,consents:{ageConfirmed:true,declaredMinimumAge:18,termsAccepted:true,privacyAcknowledged:true,acceptedAt:new Date().toISOString(),termsPath:'/policies/terms-of-service',privacyPath:'/policies/privacy-policy'}},
 };
}
module.exports={defaults,readRules,validateRules,evaluateRules,prepareCheckout};
