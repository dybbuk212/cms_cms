import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTurnstile,turnstileHint} from '../src/turnstile.js';
test('Turnstile loader shares one script and pending promise',async()=>{
 const savedWindow=globalThis.window,savedDocument=globalThis.document;
 let count=0,script;
 globalThis.window={};
 globalThis.document={querySelector:()=>null,createElement:()=>{const e=new EventTarget();e.dataset={};e.remove=()=>{};return e;},head:{appendChild:e=>{script=e;count++;}}};
 try{
  const a=loadTurnstile(),b=loadTurnstile();assert.equal(a,b);assert.equal(count,1);
  const api={render(){}};window.turnstile=api;script.dispatchEvent(new Event('load'));
  assert.equal(await a,api);assert.equal(await loadTurnstile(),api);assert.equal(count,1);
 }finally{globalThis.window=savedWindow;globalThis.document=savedDocument;}
});
test('Domain errors have an actionable French diagnosis',()=>{assert.match(turnstileHint('110200'),/domaine/);});
test('Arabic errors are translated and do not expose credentials',()=>{assert.match(turnstileHint('SCRIPT_NETWORK_ERROR',true),/الاتصال/);assert.doesNotMatch(turnstileHint('110100'),/SECRET_KEY/);});
