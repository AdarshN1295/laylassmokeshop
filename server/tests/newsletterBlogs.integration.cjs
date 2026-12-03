const {test}=require('node:test');const assert=require('node:assert/strict');const {randomUUID}=require('node:crypto');
process.env.DOTENV_CONFIG_QUIET='true';
test('newsletter public signup/admin management and blog publishing lifecycle', {skip:process.env.RUN_SHOPPING_DB_TEST!=='1'},async()=>{
 const dbPath=require.resolve('../src/config/db');const pool=require(dbPath);const connection=await pool.connect();let server;
 await connection.query('BEGIN');require.cache[dbPath].exports={query:(sql,params)=>connection.query(sql,params)};
 try{
  let admin=(await connection.query('SELECT * FROM admin_users LIMIT 1')).rows[0];
  if(!admin){const id=randomUUID();await connection.query("INSERT INTO admin_users(id,email,password_hash,full_name,role) VALUES($1,$2,'unused','Content Test','owner')",[id,`${id}@example.invalid`]);admin=(await connection.query('SELECT * FROM admin_users WHERE id=$1',[id])).rows[0];}
  const token=require('../src/services/adminAuth').signAccessToken(admin);const express=require('express');const app=express();app.use(express.json());app.use('/newsletter',require('../src/routes/newsletterRoutes'));app.use('/blog',require('../src/routes/blogRoutes'));
  server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  const call=async(path,method='GET',body,auth=false)=>{const r=await fetch(`http://127.0.0.1:${server.address().port}${path}`,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return{status:r.status,...await r.json()};};
  assert.equal((await call('/newsletter/subscribe','POST',{email:'bad'})).status,400);
  const email=`newsletter_${randomUUID()}@example.invalid`;
  const subscribed=await call('/newsletter/subscribe','POST',{email:` ${email.toUpperCase()} `});assert.equal(subscribed.status,201);
  const duplicate=await call('/newsletter/subscribe','POST',{email});assert.equal(duplicate.alreadySubscribed,true);
  assert.equal((await call('/newsletter/subscribers')).status,401);
  const listed=await call('/newsletter/subscribers?q='+encodeURIComponent(email)+'&limit=1','GET',undefined,true);
  assert.equal(listed.total,1);assert.equal(listed.subscribers[0].email,email);
  assert.equal((await call(`/newsletter/subscribers/${listed.subscribers[0].uuid}`,'DELETE')).status,401);
  assert.equal((await call(`/newsletter/subscribers/${listed.subscribers[0].uuid}`,'DELETE',undefined,true)).status,200);
  assert.equal((await call('/newsletter/subscribers?q='+encodeURIComponent(email),'GET',undefined,true)).total,0);
  const raceEmail=`race-${randomUUID()}@example.invalid`;
  const races=await Promise.all([call('/newsletter/subscribe','POST',{email:raceEmail}),call('/newsletter/subscribe','POST',{email:raceEmail})]);assert.ok(races.every(r=>r.status<400));
  assert.equal(Number((await connection.query('SELECT COUNT(*) AS total FROM newsletter_subscribers WHERE email=$1',[raceEmail])).rows[0].total),1);
  const id=randomUUID();const slug=`article-${id}`;const post={id,title:'Publication test',slug,content:'<h2>A guide</h2><p>Complete published content</p>',excerpt:'A short introduction',coverImage:'/uploads/products/example.webp',coverAlt:'Cover',author:'Test author',category:'Guides',tags:['Guide','Test'],status:'draft',featured:true};
  assert.equal((await call('/blog/add/new-blog','POST',post)).status,401);
  const draft=await call('/blog/add/new-blog','POST',post,true);assert.equal(draft.status,201);assert.deepEqual(draft.body.tags,post.tags);
  assert.equal((await call('/blog/public/'+slug)).status,404);
  const published=await call('/blog/update/'+id,'PUT',{...post,status:'published'},true);assert.equal(published.status,200);assert.ok(published.body.publishedAt);
  const detail=await call('/blog/public/'+slug);assert.equal(detail.body.content,post.content);assert.deepEqual(detail.body.tags,post.tags);
  assert.ok((await call('/blog/public/list')).body.some(p=>p.id===id));
  assert.equal((await call('/blog/add/new-blog','POST',{...post,id:randomUUID()},true)).status,409);
  assert.equal((await call('/blog/update/'+id,'PUT',{...post,status:'scheduled',publishedAt:'2099-01-01'},true)).status,200);
  assert.equal((await call('/blog/public/'+slug)).status,404);assert.ok(!(await call('/blog/public/list')).body.some(p=>p.id===id));
  assert.equal((await call('/blog/update/'+id,'PUT',{...post,status:'scheduled',publishedAt:'2000-01-01'},true)).status,200);
  assert.equal((await call('/blog/public/'+slug)).status,200);assert.ok((await call('/blog/public/list')).body.some(p=>p.id===id));
  assert.equal((await call('/blog/update/'+id,'PUT',{...post,status:'archived'},true)).status,200);assert.equal((await call('/blog/public/'+slug)).status,404);
  assert.equal((await call('/blog/update/'+id,'PUT',{...post,status:'scheduled',publishedAt:'2026-02-30'},true)).status,400);
  assert.equal((await call('/blog/delete/'+id,'DELETE',undefined,true)).status,200);assert.equal((await call('/blog/public/'+slug)).status,404);
 }finally{if(server)await new Promise(resolve=>server.close(resolve));await connection.query('ROLLBACK');connection.release();await pool.end();}
});
