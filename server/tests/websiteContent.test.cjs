const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const schema=require('../src/config/websiteContentSchema.json');
const {validateWebsiteContent,safeUrl}=require('../src/services/websiteContentValidation');
function defaults(page){return {version:2,fields:Object.fromEntries(page.groups.flatMap(group=>group.fields).map(field=>[field.key,field.default])),lists:Object.fromEntries(page.lists.map(list=>[list.key,list.default])),hidden:Object.fromEntries(page.groups.map(group=>[group.id,false]))};}
test('all page defaults validate, and unsafe links, malformed lists and visibility are rejected',()=>{
 for(const [section,page] of Object.entries(schema.pages))assert.doesNotThrow(()=>validateWebsiteContent(section,defaults(page)),section);
 const data=defaults(schema.pages.homepage);const urlField=schema.pages.homepage.groups.flatMap(group=>group.fields).find(field=>field.type==='url');
 data.fields[urlField.key]='javascript:alert(1)';assert.throws(()=>validateWebsiteContent('homepage',data),/link/);
 assert.equal(safeUrl('//evil.example'),false);assert.equal(safeUrl('/\\evil'),false);assert.equal(safeUrl('/collections/all'),true);
 const invalid=defaults(schema.pages.faqs);invalid.lists.questions='not an array';assert.throws(()=>validateWebsiteContent('faqs',invalid),/list/);
 invalid.lists.questions=[];invalid.hidden['section-2']='true';assert.throws(()=>validateWebsiteContent('faqs',invalid),/visibility/);
});
test('Website admin saves publish to the public page reader, preserving empty values and list order', {skip:process.env.RUN_SHOPPING_DB_TEST!=='1'},async()=>{
 process.env.DOTENV_CONFIG_QUIET='true';const dbPath=require.resolve('../src/config/db');const pool=require(dbPath);const connection=await pool.connect();let server;
 await connection.query('BEGIN');require.cache[dbPath].exports={query:(sql,params)=>connection.query(sql,params)};
 try{
  let admin=(await connection.query('SELECT * FROM admin_users LIMIT 1')).rows[0];
  if(!admin){const id=randomUUID();await connection.query("INSERT INTO admin_users(id,email,password_hash,full_name,role) VALUES($1,$2,'unused','Website Test','owner')",[id,`${id}@example.invalid`]);admin=(await connection.query('SELECT * FROM admin_users WHERE id=$1',[id])).rows[0];}
  const token=require('../src/services/adminAuth').signAccessToken(admin);const express=require('express');const app=express();app.use(express.json());app.use('/content',require('../src/routes/websiteContentRoutes'));
  server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  async function call(section,method='GET',data,bearer){const response=await fetch(`http://127.0.0.1:${server.address().port}/content/${section}`,{method,headers:{'Content-Type':'application/json',...(bearer?{Authorization:`Bearer ${bearer}`}:{})},...(data?{body:JSON.stringify({data})}:{})});return{status:response.status,...await response.json()};}
  for(const [section,page]of Object.entries(schema.pages)){
   const data=defaults(page);const first=page.groups.flatMap(group=>group.fields).find(field=>field.type==='text');if(first)data.fields[first.key]='Website integration test';
   assert.equal((await call(section,'PUT',data)).status,401);
   assert.equal((await call(section,'PUT',data,token)).status,200,section);
   assert.deepEqual((await call(section)).content,data,section);
  }
  const faq=defaults(schema.pages.faqs);faq.lists.questions=[];faq.hidden['section-2']=true;
  assert.equal((await call('faqs','PUT',faq,token)).status,200);assert.deepEqual((await call('faqs')).content.lists.questions,[]);
  const home=defaults(schema.pages.homepage);const field=schema.pages.homepage.groups.flatMap(group=>group.fields).find(field=>field.type==='url');home.fields[field.key]='javascript:alert(1)';assert.equal((await call('homepage','PUT',home,token)).status,400);
  assert.equal((await call('unknown','PUT',{},token)).status,404);
 }finally{if(server)await new Promise(resolve=>server.close(resolve));await connection.query('ROLLBACK');connection.release();await pool.end();}
});
