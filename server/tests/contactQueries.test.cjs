const {test}=require('node:test');const assert=require('node:assert/strict');const {randomUUID}=require('node:crypto');
process.env.DOTENV_CONFIG_QUIET='true';
test('contact validation rejects malformed input and missing consent',()=>{
 const {validateQuery}=require('../src/services/contactQueries');const valid={name:'Customer',email:' CUSTOMER@EXAMPLE.COM ',subject:'Help',message:'Please help with my order.',consent:true};
 assert.equal(validateQuery(valid).email,'customer@example.com');
 for(const patch of [{consent:false},{email:'bad'},{message:'short'},{subject:'x'.repeat(161)},{name:'Sender\r\nHeader'}])assert.throws(()=>validateQuery({...valid,...patch}));
});
test('contact form saves and emails; admin views/deletes; failed notifications remain recoverable', {skip:process.env.RUN_SHOPPING_DB_TEST!=='1'},async()=>{
 const dbPath=require.resolve('../src/config/db');const pool=require(dbPath);const connection=await pool.connect();let server;
 const originalRecipient=process.env.CONTACT_QUERY_EMAIL;process.env.CONTACT_QUERY_EMAIL='store@example.invalid';
 const mailer=require('../src/services/mailer');const originalSend=mailer.sendMail;const calls=[];let delivered=true;mailer.sendMail=async options=>{calls.push(options);return delivered;};
 await connection.query('BEGIN');const originalPool=require.cache[dbPath].exports;require.cache[dbPath].exports={query:(sql,params)=>connection.query(sql,params)};
 // The unit test loaded this service with the real pool; reload against this transaction.
 delete require.cache[require.resolve('../src/services/contactQueries')];
 try{
  let admin=(await connection.query('SELECT * FROM admin_users LIMIT 1')).rows[0];
  if(!admin){const id=randomUUID();await connection.query("INSERT INTO admin_users(id,email,password_hash,full_name,role) VALUES($1,$2,'unused','Query Test','owner')",[id,`${id}@example.invalid`]);admin=(await connection.query('SELECT * FROM admin_users WHERE id=$1',[id])).rows[0];}
  const token=require('../src/services/adminAuth').signAccessToken(admin);const express=require('express');const app=express();app.use(express.json());app.use('/contact',require('../src/routes/contactRoutes'));
  server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  async function call(path='',method='GET',body,auth=false){const r=await fetch(`http://127.0.0.1:${server.address().port}/contact${path}`,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,...await r.json()};}
  const payload={submissionId:randomUUID(),name:'Customer <name>',email:' Customer@Example.invalid ',subject:'Order support',message:'Help with my order. <script>alert(1)</script>',consent:true};
  assert.equal((await call('','POST',{...payload,consent:false})).status,400);
  const saved=await call('','POST',payload);assert.equal(saved.status,201);assert.equal(saved.success,true);assert.equal(calls.length,1);assert.equal(calls[0].to,'store@example.invalid');assert.equal(calls[0].replyTo.address,'customer@example.invalid');assert.ok(calls[0].html.includes('&lt;script&gt;'));assert.ok(!calls[0].html.includes('<script>'));
  assert.equal((await call('','POST',payload)).status,200);assert.equal(calls.length,1);
  assert.equal((await call('','POST',{...payload,message:'A different message with the same reference.'})).status,409);
  assert.equal((await call()).status,401);assert.equal((await call('/'+saved.id)).status,401);assert.equal((await call('/'+saved.id,'DELETE')).status,401);
  const list=await call('?q=customer%40example.invalid','GET',undefined,true);assert.ok(list.queries.some(q=>q.id===saved.id));assert.equal(list.queries.find(q=>q.id===saved.id).email_status,'sent');
  const viewed=await call('/'+saved.id,'GET',undefined,true);assert.equal(viewed.query.message,payload.message);assert.ok(viewed.query.viewed_at);assert.ok(viewed.query.notified_at);
  assert.equal((await call('/'+saved.id+'/retry-email','POST',{},true)).query.email_status,'sent');assert.equal(calls.length,1);
  delivered=false;const failed=await call('','POST',{...payload,submissionId:randomUUID()});assert.equal(failed.status,201);
  const failedView=await call('/'+failed.id,'GET',undefined,true);assert.equal(failedView.query.email_status,'failed');assert.equal(failedView.query.message,payload.message);
  delivered=true;const retried=await call('/'+failed.id+'/retry-email','POST',{},true);assert.equal(retried.query.email_status,'sent');assert.ok(retried.query.notified_at);
  assert.equal((await call('/'+saved.id,'DELETE',undefined,true)).status,200);assert.equal((await call('/'+saved.id,'GET',undefined,true)).status,404);assert.equal((await call('/'+saved.id,'DELETE',undefined,true)).status,404);
  assert.equal((await call('/invalid-id','GET',undefined,true)).status,400);
  assert.equal(Number((await connection.query('SELECT COUNT(*) AS count FROM contact_queries WHERE id=$1',[failed.id])).rows[0].count),1);
 }finally{if(server)await new Promise(resolve=>server.close(resolve));await connection.query('ROLLBACK');connection.release();require.cache[dbPath].exports=originalPool;await pool.end();mailer.sendMail=originalSend;if(originalRecipient===undefined)delete process.env.CONTACT_QUERY_EMAIL;else process.env.CONTACT_QUERY_EMAIL=originalRecipient;}
});
