// Node 22.12+; in-memory SQLite only, no Cloudflare credentials or network calls.
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {onRequest} from '../functions/api/[[path]].js';
import {toInstant} from '../functions/_lib/agenda.js';
const sqlite=new DatabaseSync(':memory:');
for(const f of ['0001_initial.sql','0002_agenda.sql','0003_appointment_details.sql'])sqlite.exec(fs.readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
const db={prepare(sql){let params=[];return {bind(...p){params=p;return this;},async first(){return sqlite.prepare(sql).get(...params)||null;},async all(){return {results:sqlite.prepare(sql).all(...params)};},async run(){const r=sqlite.prepare(sql).run(...params);return {meta:{changes:Number(r.changes)}};}};},async batch(statements){sqlite.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());sqlite.exec('COMMIT');return out;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const env={DB:db,SITE_URL:'https://example.org',BOOKING_ENABLED:'true',LEGAL_READY:'true',AGENDA_ENABLED:'true',NOTIFICATIONS_ENABLED:'false',TURNSTILE_SITE_KEY:'test-public',TURNSTILE_SECRET_KEY:'test-private',RATE_LIMIT_SALT:'test-only'};
const request=(path,body)=>onRequest({request:new Request(env.SITE_URL+'/api/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json',Origin:env.SITE_URL}:{},body:body?JSON.stringify(body):undefined}),env,waitUntil(){}});
let d=new Date(Date.now()+2*86400000);while([0,6].includes(d.getUTCDay()))d=new Date(d.getTime()+86400000);const date=d.toISOString().slice(0,10);
const body=()=>({id:crypto.randomUUID(),name:'TEST ONLY',phone:'0600000000',email:'test@example.org',reason:'general',message:'Organisation seulement',preferredDate:date,preferredTime:'09:00',preferredPeriod:'morning',language:'fr',acknowledged:true,whatsappOptIn:false,turnstileToken:'test-token'});
const oldFetch=globalThis.fetch;let verified=true;
globalThis.fetch=async()=>Response.json({success:verified,hostname:'example.org',action:'booking'});
try{
 let r=await request('availability?date='+date);assert.equal(r.status,200);assert((await r.json()).slots.some(s=>s.time==='09:00'));
 for(const bad of [{email:''},{reason:'invalid'},{message:'x'.repeat(1001)}]){const res=await request('appointments',{...body(),...bad});assert.equal(res.status,400);}
 const first=body();r=await request('appointments',first);assert.equal(r.status,201,await r.text());assert.equal(sqlite.prepare('SELECT preferred_time FROM appointments WHERE id=?').get(first.id).preferred_time,'09:00');
 const saved=sqlite.prepare('SELECT * FROM appointments WHERE id=?').get(first.id);assert.equal(saved.consultation_reason,'general');assert.equal(saved.patient_message,'Organisation seulement');assert.equal(saved.phone,'+212600000000');
 r=await request('appointments',body());assert.equal(r.status,201); // Pending does not block.
 r=await request('appointments',first);assert.equal(r.status,200);assert.equal(sqlite.prepare('SELECT count(*) AS n FROM appointments').get().n,2);
 verified=false;r=await request('appointments',body());assert.equal(r.status,403);verified=true;
 sqlite.prepare("UPDATE appointments SET status='confirmed',confirmed_at=? WHERE id=?").run(toInstant(date,'09:00'),first.id);
 r=await request('availability?date='+date);const pub=await r.json();assert(!pub.slots.some(s=>s.time==='09:00'));assert(!JSON.stringify(pub).includes('TEST ONLY'));
 r=await request('appointments',body());assert.equal(r.status,409);
 sqlite.prepare("UPDATE appointments SET status='cancelled' WHERE id=?").run(first.id);
 r=await request('availability?date='+date);assert((await r.json()).slots.some(s=>s.time==='09:00'));
 let sat=new Date(Date.now()+86400000);while(sat.getUTCDay()!==6)sat=new Date(sat.getTime()+86400000);r=await request('appointments',{...body(),preferredDate:sat.toISOString().slice(0,10),preferredTime:'13:00',preferredPeriod:'afternoon'});assert.equal(r.status,201,await r.text());
 console.log('PASS: API + actual in-memory SQLite: availability, pending coexistence, persisted hour, idempotency, Turnstile rejection, confirmed exclusion, 409 conflict, cancellation release, no public patient details.');
}finally{globalThis.fetch=oldFetch;sqlite.close();}
