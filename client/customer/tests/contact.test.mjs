import test from 'node:test';import assert from 'node:assert/strict';import {readFile}from'node:fs/promises';
const source=(await readFile(new URL('../src/lib/contact.js',import.meta.url),'utf8')).replace('import { API_BASE_URL } from "./catalog.js";','const API_BASE_URL="/api";');
const {submitContactQuery}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const form={name:'Customer',email:'customer@example.com',subject:'Order support',message:'Please help with my order.',consent:true};
test('contact submission sends every field and preserves the idempotency reference',async()=>{
 const calls=[];globalThis.fetch=async(url,options)=>{calls.push({url,options});return{ok:true,json:async()=>({success:true,id:'test-reference',message:'Received'})};};
 const result=await submitContactQuery(form,'test-reference');assert.equal(result.message,'Received');assert.equal(calls[0].url,'/api/contact');assert.deepEqual(JSON.parse(calls[0].options.body),{...form,submissionId:'test-reference'});assert.equal(form.message,'Please help with my order.');
});
test('contact server and network failures are actionable and do not mutate the draft',async()=>{
 globalThis.fetch=async()=>({ok:false,json:async()=>({success:false,message:'Please agree to be contacted'})});await assert.rejects(submitContactQuery(form,'reference'),/agree/);
 globalThis.fetch=async()=>{throw new Error('Offline');};await assert.rejects(submitContactQuery(form,'reference'),/message has been kept/);assert.equal(form.email,'customer@example.com');
});
