const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
process.env.DOTENV_CONFIG_QUIET = 'true';
test('product content round-trips rich text, image labels and flags on create/edit', { skip: process.env.RUN_SHOPPING_DB_TEST !== '1' }, async () => {
 const dbPath = require.resolve('../src/config/db');
 const pool = require(dbPath); const connection = await pool.connect(); let server;
 await connection.query('BEGIN');
 require.cache[dbPath].exports = { query: (sql, params) => connection.query(sql, params) };
 try {
  let admin = (await connection.query('SELECT * FROM admin_users LIMIT 1')).rows[0];
  if (!admin) {
   const id = randomUUID();
   await connection.query("INSERT INTO admin_users(id,email,password_hash,full_name,role) VALUES($1,$2,'unused','Product Test Owner','owner')", [id, `${id}@example.invalid`]);
   admin = (await connection.query('SELECT * FROM admin_users WHERE id=$1', [id])).rows[0];
  }
  const token = require('../src/services/adminAuth').signAccessToken(admin);
  const express = require('express'); const app = express(); app.use(express.json()); app.use('/api', require('../src/routes/userRoutes'));
  server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  const call = async (path, method, body) => {
   const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {method, headers: {'Content-Type':'application/json',Authorization:`Bearer ${token}`}, body:JSON.stringify(body)});
   return {status:response.status,...await response.json()};
  };
  const id=randomUUID();
  const payload={id,title:'Product content test',handle:id,selling_price:20,quantity:2,available:true,status:'active',tags:['Vapes'],images:[],description:'<p>Description</p>',how_to_use:'<ol><li>Use safely</li></ol>',benefits:'<p><strong>Easy to use</strong></p>',specifications:'<p>8000 puffs</p>',image_text:'8000 PUFFS',product_flag:'Bestseller'};
  const created=await call('/product/add/new-product','POST',payload);
  assert.equal(created.status,201);
  for (const field of ['description','how_to_use','benefits','specifications','image_text','product_flag']) assert.equal(created.data[field],payload[field]);
  const edited={...payload,how_to_use:'<h2>Instructions</h2><p>Updated</p>',image_text:'',product_flag:'New Arrival'};
  const updated=await call(`/product/update/${id}`,'PUT',edited);
  assert.equal(updated.status,200);assert.equal(updated.data.how_to_use,edited.how_to_use);assert.equal(updated.data.image_text,'');assert.equal(updated.data.product_flag,'New Arrival');
  assert.equal((await call(`/product/update/${id}`,'PUT',{...edited,image_text:'x'.repeat(121)})).status,400);
  assert.equal((await call(`/product/update/${id}`,'PUT',{...edited,product_flag:'x'.repeat(41)})).status,400);
  const row=(await connection.query('SELECT title,product_flag,image_text FROM products WHERE id=$1',[id])).rows[0];
  assert.equal(row.product_flag,'New Arrival');assert.equal(row.image_text,'');
  const publicResponse=await fetch(`http://127.0.0.1:${server.address().port}/api/product/get/data`);
  assert.equal(publicResponse.status,200);
  assert.ok((await publicResponse.json()).body.some(product=>product.id===id));
  await connection.query("INSERT INTO reviews(id,product_id,reviewer_name,title,message,rating,status) VALUES($1,$2,'Test','Review','Approved review text',4,'approved')",[randomUUID(),id]);
  const rated=await(await fetch(`http://127.0.0.1:${server.address().port}/api/product/get/data`)).json();
  assert.equal(Number(rated.body.find(product=>product.id===id).rating),4);
  assert.equal(Number(rated.body.find(product=>product.id===id).reviews),1);
  await connection.query("UPDATE products SET status='draft' WHERE id=$1",[id]);
  const draftList=await(await fetch(`http://127.0.0.1:${server.address().port}/api/product/get/data`)).json();
  assert.ok(!draftList.body.some(product=>product.id===id));
  const privateResponse=await fetch(`http://127.0.0.1:${server.address().port}/api/product/admin/data`);
  assert.equal(privateResponse.status,401);
  const adminList=await call('/product/admin/data','GET');assert.ok(adminList.body.some(product=>product.id===id));

 } finally {
  if(server) await new Promise(resolve=>server.close(resolve));
  await connection.query('ROLLBACK');connection.release();await pool.end();
 }
});
