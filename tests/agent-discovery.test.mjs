import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../worker/index.js';
const origin='https://cms-cms.jkharchafi.workers.dev';
const ctx={waitUntil(){}};
const envFor=(type='text/html; charset=utf-8',status=200)=>({SITE_URL:origin,ASSETS:{fetch:async()=>new Response('<h1>Public</h1>',{status,headers:{'Content-Type':type,Link:'</existing>; rel="help"'}})}});
test('Discovery Link is present on public FR/AR GET and HEAD, preserves existing links and noindex',async()=>{
 for(const path of ['/','/ar/','/docteur/']) for(const method of ['GET','HEAD']){
  const r=await worker.fetch(new Request(origin+path,{method}),envFor(),ctx);
  assert.equal(r.status,200);
  assert.match(r.headers.get('Link'),/rel="sitemap"/);
  assert.match(r.headers.get('Link'),/rel="robots"/);
  assert.match(r.headers.get('Link'),/rel="help"/);
  assert.match(r.headers.get('X-Robots-Tag'),/noindex/);
  assert.ok(!/api-catalog|oauth|mcp/.test(r.headers.get('Link')));
  if(method==='HEAD')assert.equal(await r.text(),'');
 }
});
test('Discovery does not advertise on non-HTML, error or POST responses',async()=>{
 for(const [type,status,method] of [['application/json',200,'GET'],['text/html',404,'GET'],['text/html',200,'POST']]){
  const r=await worker.fetch(new Request(origin+'/',{method}),envFor(type,status),ctx);
  assert.ok(!/rel="sitemap"/.test(r.headers.get('Link')||''));
 }
});
test('Private admin response never advertises discovery and remains blocked',async()=>{
 const r=await worker.fetch(new Request(origin+'/admin/'),envFor(),ctx);
 assert.notEqual(r.status,200);assert.equal(r.headers.get('Link'),null);
 assert.match(r.headers.get('Cache-Control'),/no-store/);
});
test('Robots generation and source declare content policy and private prefixes',()=>{
 const script=fs.readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');
 const source=fs.readFileSync(new URL('../public/robots.txt',import.meta.url),'utf8');
 for(const text of [script,source]){
  assert.ok(text.includes('Content-Signal: search=yes, ai-input=yes, ai-train=no'));
  assert.ok(text.includes('Disallow: /admin'));assert.ok(text.includes('Disallow: /api'));
 }
});
