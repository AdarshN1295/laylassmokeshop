const {test}=require('node:test');const assert=require('node:assert/strict');const {readFileSync}=require('node:fs');const path=require('node:path');
const dbPath=require.resolve('../src/config/db');
const product={id:'p1',title:'Glass </script> "Pipe"',handle:'glass-pipe',vendor:'RAW',description:'<p>A hand made glass pipe with a deep bowl &amp; a carry pouch for travel.</p>',tags:['Pipes'],images:['/uploads/products/a.webp'],selling_price:'19.5',quantity:4,available:true,sku:'GP1',updated_at:new Date('2026-12-01T00:00:00Z')};
let offline=false,reviews={total:'0',average:null};
require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:{async query(sql,params=[]){
 if(offline)throw new Error('offline');
 if(sql.includes('FROM website_content'))return{rows:[]};
 if(sql.includes('FROM reviews'))return{rows:[reviews]};
 if(sql.includes('FROM product_variants'))return{rows:[]};
 if(sql.includes('FROM blog_posts'))return{rows:sql.includes('slug = $1')&&params[0]!=='first'?[]:[{slug:'first',title:'First post',excerpt:'Short intro',published_at:'2026-12-02',tags:'["guide"]'}]};
 return{rows:params.length&&!['p1','glass-pipe'].includes(params[0])?[]:[product]};
}}};
process.env.STOREFRONT_URL='http://localhost:5173';
const {pageHead,renderHead,sitemapXml,robotsTxt,openingHours,postalAddress}=require('../src/services/seo');
const value=(head,name)=>head.tags.find(tag=>tag.attrs.name===name||tag.attrs.property===name)?.attrs.content;
const canonical=head=>head.tags.find(tag=>tag.attrs.rel==='canonical')?.attrs.href;
const graph=head=>JSON.parse(head.tags.find(tag=>tag.tag==='script').text)['@graph'];
const node=(head,type)=>graph(head).find(item=>item['@type']===type);

test('every public page has its own title, description, keywords and canonical link',async()=>{
 const paths=['/','/collections/all','/collections/all?category=pipes','/pages/about-us','/pages/contact','/blogs','/blogs/first','/faq','/policy','/policies/shipping-policy','/policies/refund-policy','/policies/privacy-policy','/policies/terms-of-service','/policies/age-verification','/product/glass-pipe'];
 const titles=new Set(),descriptions=new Set();
 for(const item of paths){const [pathname,search]=item.split('?');const head=await pageHead(pathname,search);
  assert.equal(head.status,200,item);assert.ok(value(head,'keywords'),item);assert.match(value(head,'robots'),/^index/,item);assert.match(canonical(head),/^https:\/\/laylas\.info\//,item);
  assert.ok(value(head,'description').length<=160,item);titles.add(head.title);descriptions.add(value(head,'description'));
  assert.ok(value(head,'og:image').startsWith('https://'),item);}
 assert.equal(titles.size,paths.length);assert.equal(descriptions.size,paths.length);
});
test('duplicate addresses share one canonical link; private, search and missing pages are not indexed',async()=>{
 assert.equal(canonical(await pageHead('/about/')),'https://laylas.info/pages/about-us');
 assert.equal(canonical(await pageHead('/product/p1')),'https://laylas.info/product/glass-pipe');
 assert.equal(canonical(await pageHead('/collections','category=PIPES')),'https://laylas.info/collections/all?category=Pipes');
 for(const [pathname,search,status] of [['/cart','',200],['/account','',200],['/collections/all','search=x',200],['/collections/all','category=nope',200],['/nope','',404],['/product/nope','',404],['/blogs/nope','',404],['/policies/constructor','',404],['/%E0%A4%A','',404]]){
  const head=await pageHead(pathname,search);assert.equal(head.status,status,pathname);assert.match(value(head,'robots'),/^noindex/);assert.equal(canonical(head),undefined);}
});
test('homepage schema describes the shop, the site and the products shown',async()=>{
 const head=await pageHead('/');const store=node(head,'Store');
 assert.equal(store.address.postalCode,'43202');assert.equal(store.openingHoursSpecification.opens,'09:00');assert.equal(store.sameAs,undefined);
 for(const type of ['Organization','WebSite','WebPage'])assert.ok(node(head,type),type);
 assert.equal(node(head,'ItemList').itemListElement[0].url,'https://laylas.info/product/glass-pipe');
});
test('product schema has a price and stock, and a rating only when there are approved reviews',async()=>{
 let item=node(await pageHead('/product/glass-pipe'),'Product');
 assert.equal(item.offers.price,'19.50');assert.match(item.offers.availability,/InStock$/);assert.equal(item.aggregateRating,undefined);
 reviews={total:'3',average:'4.3333'};item=node(await pageHead('/product/glass-pipe'),'Product');assert.equal(item.aggregateRating.ratingValue,4.3);assert.equal(item.aggregateRating.reviewCount,3);
});
test('product text cannot break out of the page head',async()=>{
 const html=renderHead('<head><!--seo:start--><title>x</title><!--seo:end--></head>',await pageHead('/product/glass-pipe'));
 assert.equal(html.match(/<\/script>/g).length,1);assert.equal(html.match(/<title>/g).length,1);assert.ok(html.includes('Glass &lt;/script&gt; &quot;Pipe&quot;'));
 assert.ok(readFileSync(path.join(__dirname,'../../client/customer/index.html'),'utf8').match(/<!--seo:start-->[\s\S]+<!--seo:end-->/));
});
test('a database failure still serves the page, without delisting it',async()=>{
 const original=console.error;console.error=()=>{};offline=true;
 try{const head=await pageHead('/');assert.equal(head.status,200);assert.match(value(head,'robots'),/^index/);}finally{offline=false;console.error=original;}
});
test('sitemap and robots list the public pages',async()=>{
 const xml=await sitemapXml();for(const loc of ['https://laylas.info/</loc>','/product/glass-pipe<','/blogs/first<','?category=Pipes<','<image:loc>https://laylas.info/uploads/products/a.webp'])assert.ok(xml.includes(loc),loc);
 assert.ok(!xml.includes('/cart'));assert.match(robotsTxt(),/Sitemap: https:\/\/laylas\.info\/sitemap\.xml/);
});
test('hours and address are only structured when they are clear',()=>{
 assert.deepEqual([openingHours('Every day: 9 AM - 12 AM').closes,openingHours('Daily 10:30am to 9pm').opens,openingHours('Call us')],['00:00','10:30',undefined]);
 assert.equal(postalAddress('Somewhere'),'Somewhere');
});
test('server and storefront use the same homepage product selection',()=>{
 const read=file=>readFileSync(path.join(__dirname,file),'utf8');assert.equal(read('../src/services/homepageProducts.mjs'),read('../../client/shared/homepageProducts.js'));
});
