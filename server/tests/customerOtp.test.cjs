const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
process.env.DOTENV_CONFIG_QUIET = 'true';
process.env.JWT_SECRET = 'test-only-secret-at-least-thirty-two-characters';
let record; let consumed;
const dbPath = require.resolve('../src/config/db');
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: {
 async query(sql) {
  if (sql.includes('SELECT *')) return { rows: [record] };
  if (sql.includes('AND attempts <')) { const rowCount = consumed ? 0 : 1; consumed = true; return { rowCount }; }
  if (sql.includes('attempts = attempts + 1')) { record.attempts++; return {rowCount:1}; }
  if (sql.includes('SELECT attempts'))return {rows:[{attempts:record.attempts}]};
  return {rowCount:1};
 }
}};
const { verifyOtp } = require('../src/services/customerAuth');
function reset() {
 consumed = false;
 record = { id: 'otp-test', attempts: 0, expires_at: new Date(Date.now()+60000),
  code_hash: crypto.createHmac('sha256',process.env.JWT_SECRET).update('email:shopper@example.com:1234').digest('hex') };
}
test('concurrent OTP verification allows exactly one consumption', async()=> {
 reset();const results = await Promise.allSettled([verifyOtp({email:'shopper@example.com'},'1234'),verifyOtp({email:'shopper@example.com'},'1234')]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 assert.equal(results.find(r=>r.status==='rejected').reason.code,'CODE_USED');
});
test('expired and incorrect OTPs are rejected', async()=> {
 reset();record.expires_at=new Date(Date.now()-1000);
 await assert.rejects(verifyOtp({email:'shopper@example.com'},'1234'),{code:'CODE_EXPIRED'});
 reset();await assert.rejects(verifyOtp({email:'shopper@example.com'},'9999'),{code:'BAD_CODE'});
 assert.equal(record.attempts,1);assert.equal(consumed,false);
});
