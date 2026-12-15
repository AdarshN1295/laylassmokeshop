const {test}=require('node:test');const assert=require('node:assert/strict');
test('API responses include security headers and unknown endpoints are JSON',async()=>{
 const {app}=require('../src/server');const pool=require('../src/config/db');const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
 try{
  const origin=`http://127.0.0.1:${server.address().port}`;
  const response=await fetch(origin+'/api/not-a-real-endpoint');assert.equal(response.status,404);
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');assert.equal(response.headers.get('x-frame-options'),'DENY');assert.equal(response.headers.get('cache-control'),'no-store');assert.equal((await response.json()).success,false);
  const malformed=await fetch(origin+'/api/auth/request-otp',{method:'POST',headers:{'Content-Type':'application/json'},body:'{bad json'});assert.equal(malformed.status,400);assert.equal((await malformed.json()).success,false);
 }finally{await new Promise(resolve=>server.close(resolve));await pool.end();}
});
