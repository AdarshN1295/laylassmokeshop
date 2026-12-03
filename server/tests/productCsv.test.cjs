const {test}=require('node:test');const assert=require('node:assert/strict');const {productCsv}=require('../src/services/productCsv');
test('CSV preserves product fields, rich text, JSON variants, quotes and newlines safely',()=>{
 const csv=productCsv([{id:'p1',title:'A, "B"',description:'<p>First\nSecond</p>',images:['/uploads/a.png'],unsafe:' =SUM(1,2)'}],[{id:3,product_id:'p1',sku:'V1',quantity:2}]);
 assert.ok(csv.startsWith('\uFEFF"id"'));assert.ok(csv.includes('"A, ""B"""'));assert.ok(csv.includes('<p>First\nSecond</p>'));assert.ok(csv.includes('variants_json'));assert.ok(csv.includes('""sku"":""V1""'));assert.ok(csv.includes("' =SUM(1,2)"));
 assert.equal(productCsv([],[],['id','title']),'\uFEFF"id","title","variants_json"\r\n');
});
