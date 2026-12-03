import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = (await readFile(new URL('../src/lib/customerAuth.js', import.meta.url), 'utf8'))
  .replace('import { API_BASE_URL } from "./catalog.js";', 'const API_BASE_URL = "/api";');
let instance = 0;
async function fresh() { return import(`data:text/javascript;base64,${Buffer.from(source + `\n// ${instance++}`).toString('base64')}`); }
function reply(status, data) { return { ok: status < 400, status, json: async () => data }; }
test('email OTP creates session, saves real profile and signs out', async () => {
 const auth = await fresh(); const calls = [];
 globalThis.fetch = async (url, options) => {
  calls.push({url, options});
  if(url.endsWith('request-otp')) return reply(200,{success:true,otpLength:4});
  if(url.endsWith('verify-otp')) return reply(200,{success:true,accessToken:'first',customer:{email:'shopper@example.com'}});
  if(url.endsWith('/me')) return reply(200,{success:true,customer:{fullName:'Shopper',email:'shopper@example.com'}});
  return reply(200,{success:true});
 };
 await auth.requestLoginOtp('shopper@example.com');
 await auth.verifyLoginOtp('shopper@example.com','1234');
 assert.equal(auth.getCustomerSession().customer.email,'shopper@example.com');
 await auth.saveCustomerProfile({fullName:'Shopper'});
 assert.equal(auth.getCustomerSession().customer.fullName,'Shopper');
 assert.equal(calls[2].options.headers.Authorization,'Bearer first');
 assert.equal(calls[1].options.credentials,'include');
 await auth.logoutCustomer(); assert.equal(auth.getCustomerSession(),null);
});
test('parallel restoration rotates refresh cookie only once',async () => {
 const auth=await fresh(); let calls=0;
 globalThis.fetch=async()=> { calls++; await new Promise(resolve=>setTimeout(resolve,10)); return reply(200,{success:true,accessToken:'restored',customer:{}}); };
 await Promise.all([auth.restoreCustomerSession(),auth.restoreCustomerSession()]);
 assert.equal(calls,1); assert.equal(auth.getCustomerSession().accessToken,'restored');
});
test('expired access token refreshes and retries request with new token',async()=> {
 const auth=await fresh(); let reads=0;
 globalThis.fetch=async(url, options)=> {
  if(url.endsWith('verify-otp'))return reply(200,{success:true,accessToken:'expired',customer:{}});
  if(url.endsWith('refresh'))return reply(200,{success:true,accessToken:'renewed',customer:{}});
  reads++; if(reads===1)return reply(401,{success:false,message:'Expired'});
  assert.equal(options.headers.Authorization,'Bearer renewed');return reply(200,{success:true,orders:[]});
 };
 await auth.verifyLoginOtp('shopper@example.com','1234');
 assert.deepEqual((await auth.customerRequest('orders',{method:'GET'})).orders,[]);
 assert.equal(reads,2);
});
test('missing refresh session becomes signed out; network errors allow retry',async()=> {
 const auth=await fresh(); globalThis.fetch=async()=>reply(401,{success:false});
 await auth.restoreCustomerSession(); assert.equal(auth.getAuthSnapshot().loading,false);assert.equal(auth.getAuthSnapshot().error,'');
 globalThis.fetch=async()=>{throw new Error('offline');};
 await assert.rejects(auth.restoreCustomerSession(),/Unable to reach/);
 assert.match(auth.getAuthSnapshot().error,/Unable to reach/);
});
test('invalid OTP and failed logout do not falsely report success',async()=> {
 const auth=await fresh();globalThis.fetch=async()=>reply(401,{success:false,message:'Incorrect code'});
 await assert.rejects(auth.verifyLoginOtp('shopper@example.com','0000'),/Incorrect code/);
 assert.equal(auth.getCustomerSession(),null);
 globalThis.fetch=async()=>reply(200,{success:true,accessToken:'token',customer:{}});
 await auth.verifyLoginOtp('shopper@example.com','1234');
 globalThis.fetch=async()=>reply(500,{success:false,message:'Try again'});
 await assert.rejects(auth.logoutCustomer(),/Try again/);assert.ok(auth.getCustomerSession());
});
