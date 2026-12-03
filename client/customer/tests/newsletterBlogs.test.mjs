import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const newsSource=(await readFile(new URL('../src/lib/newsletter.js',import.meta.url),'utf8')).replace('import { API_BASE_URL } from "./catalog.js";','const API_BASE_URL="/api";');
const blogsSource=(await readFile(new URL('../src/lib/publishedBlogs.js',import.meta.url),'utf8')).replace('import { useEffect, useState } from "react";','const useEffect=()=>{};const useState=()=>{};').replace('import { API_BASE_URL } from "./catalog.js";','const API_BASE_URL="https://api.example.invalid/api";');
const news=await import(`data:text/javascript;base64,${Buffer.from(newsSource).toString('base64')}`);
const blogs=await import(`data:text/javascript;base64,${Buffer.from(blogsSource).toString('base64')}`);
function reply(status,data){return{ok:status<400,status,json:async()=>data};}
test('newsletter normalizes email and handles saved/duplicate replies',async()=>{
 const calls=[];globalThis.fetch=async(url,options)=>{calls.push({url,options});return reply(201,{success:true,message:'Subscribed',alreadySubscribed:false});};
 assert.equal((await news.subscribeNewsletter(' Customer@Example.com ')).alreadySubscribed,false);
 assert.equal(calls[0].url,'/api/newsletter/subscribe');assert.deepEqual(JSON.parse(calls[0].options.body),{email:'customer@example.com'});
 globalThis.fetch=async()=>reply(200,{success:true,message:'Already subscribed',alreadySubscribed:true});
 assert.equal((await news.subscribeNewsletter('customer@example.com')).alreadySubscribed,true);
});
test('newsletter surfaces validation, rate-limit and network failures',async()=>{
 globalThis.fetch=async()=>{throw new Error('Must not call API');};await assert.rejects(news.subscribeNewsletter('bad'),/valid email/);
 globalThis.fetch=async()=>reply(429,{success:false,message:'Try again later'});await assert.rejects(news.subscribeNewsletter('customer@example.com'),/Try again later/);
 globalThis.fetch=async()=>{throw new Error('Offline');};await assert.rejects(news.subscribeNewsletter('customer@example.com'),/reach the store/);
});
test('published article API maps media, reading time and detail paths',async()=>{
 const row={title:'Guide',slug:'the-guide',category:'Guides',publishedAt:'2026-11-13',readingMinutes:'4',coverImage:'/uploads/products/cover.webp',content:'<p>Full article</p>'};
 globalThis.fetch=async(url)=>{assert.ok(url.endsWith('/blog/public/list'));return reply(200,{success:true,body:[row]});};
 const posts=await blogs.fetchPublishedBlogs();assert.equal(posts[0].image,'https://api.example.invalid/uploads/products/cover.webp');assert.equal(posts[0].minutes,4);assert.equal(blogs.blogPath(posts[0]),'/blogs/the-guide');
 globalThis.fetch=async(url)=>{assert.ok(url.endsWith('/blog/public/the-guide'));return reply(200,{success:true,body:row});};
 assert.equal((await blogs.fetchPublishedBlog('the-guide')).content,row.content);
});
test('missing or unpublished articles preserve 404, and API failures are actionable',async()=>{
 globalThis.fetch=async()=>reply(404,{success:false,message:'Post not found'});await assert.rejects(blogs.fetchPublishedBlog('draft'),error=>error.status===404);
 globalThis.fetch=async()=>reply(500,{success:false,message:'Unavailable'});await assert.rejects(blogs.fetchPublishedBlogs(),/Unavailable/);
});
