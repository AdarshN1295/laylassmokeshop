import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
const schema = JSON.parse(await readFile(new URL('../../shared/websiteContentSchema.json', import.meta.url), 'utf8'));
const source = (await readFile(new URL('../src/lib/websiteContent.js', import.meta.url), 'utf8'))
 .replace('import { useEffect, useSyncExternalStore } from "react";', 'const useEffect = () => {}; const useSyncExternalStore = () => {};')
 .replace('import schema from "../../../shared/websiteContentSchema.json";', `const schema = ${JSON.stringify(schema)};`)
 .replace('import { API_BASE_URL } from "./catalog.js";', 'const API_BASE_URL = "https://api.example.invalid/api";');
let version=0;
const fresh=()=>import(`data:text/javascript;base64,${Buffer.from(source+`\n//${version++}`).toString('base64')}`);
function reply(content, status=200) { return {ok:status===200,json:async()=>({success:status===200,content})}; }

test('website reader uses exact defaults and publishes text, images, lists and visibility',async()=>{
 const cms=await fresh();const field=schema.pages.homepage.groups.flatMap(group=>group.fields).find(field=>field.type==='text');
 assert.equal(cms.cmsText('homepage',field.key),field.default);
 const image=schema.pages.homepage.groups.flatMap(group=>group.fields).find(field=>field.type==='image');
 globalThis.fetch=async()=>reply({version:2,fields:{[field.key]:'Published heading',[image.key]:{url:'/uploads/website-content/banner.webp'}},lists:{categories:[['New category',{url:'/uploads/website-content/category.webp'}]]},hidden:{hero:true}});
 await cms.loadWebsiteContent('homepage');
 assert.equal(cms.cmsText('homepage',field.key),'Published heading');assert.equal(cms.cmsImage('homepage',image.key),'https://api.example.invalid/uploads/website-content/banner.webp');
 assert.deepEqual(cms.cmsList('homepage','categories'),[['New category','https://api.example.invalid/uploads/website-content/category.webp']]);assert.equal(cms.cmsHidden('homepage','hero'),true);
 globalThis.fetch=async()=>reply({fields:{[field.key]:''},lists:{categories:[]},hidden:{hero:false}});
 await cms.loadWebsiteContent('homepage');assert.equal(cms.cmsText('homepage',field.key),'');assert.deepEqual(cms.cmsList('homepage','categories'),[]);assert.equal(cms.cmsHidden('homepage','hero'),false);
});
test('unavailable content keeps site defaults and shared requests are deduplicated',async()=>{
 const cms=await fresh();let calls=0;globalThis.fetch=async()=>{calls++;throw new Error('Offline');};
 await Promise.all([cms.loadWebsiteContent('about'),cms.loadWebsiteContent('about')]);assert.equal(calls,1);
 const field=schema.pages.about.groups.flatMap(group=>group.fields).find(field=>field.type==='text');assert.equal(cms.cmsText('about',field.key),field.default);
 assert.equal(cms.safeWebsiteUrl('javascript:alert(1)'), '');assert.equal(cms.safeWebsiteUrl('//evil.example'), '');assert.equal(cms.safeWebsiteUrl('/collections/all'),'/collections/all');
});
test('frontend bindings and server schema agree, with default images available to both apps',async()=>{
 const serverSchema=JSON.parse(await readFile(new URL('../../../server/src/config/websiteContentSchema.json',import.meta.url),'utf8'));assert.deepEqual(serverSchema,schema);
 const files=['pages/Home.jsx','pages/About.jsx','pages/Collections.jsx','pages/FAQ.jsx','pages/Contact.jsx','pages/Product.jsx','pages/Blogs.jsx','src/components/StoreHeader.jsx','src/components/StoreFooter.jsx'];
 for(const file of files){const code=await readFile(new URL('../'+file,import.meta.url),'utf8');for(const match of code.matchAll(/cms(Text|Image|List|Hidden)\("([^"]+)", "([^"]+)"\)/g)){const [,kind,section,key]=match;const page=schema.pages[section];assert.ok(page,section);assert.ok(kind==='List'?page.lists.some(list=>list.key===key):kind==='Hidden'?page.groups.some(group=>group.id===key):page.groups.some(group=>group.fields.some(field=>field.key===key)),`${file}: ${kind} ${key}`);}}
 const paths=new Set(JSON.stringify(schema).match(/\/website-defaults\/[^"\\]+/g)||[]);
 for(const path of paths){await access(new URL('../public'+path,import.meta.url));await access(new URL('../../admin/public'+path,import.meta.url));}
});
