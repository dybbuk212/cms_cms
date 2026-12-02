import test from 'node:test';
import assert from 'node:assert/strict';
import {dayTimes,toInstant,localParts,availability} from '../functions/_lib/agenda.js';
import {onRequest} from '../functions/api/[[path]].js';
test('20-minute weekday slots respect lunch and closing time',()=>{const times=dayTimes('2026-12-03');assert.equal(times.length,21);assert.equal(times[0],'09:00');assert.equal(times.at(-1),'16:40');assert(!times.includes('12:00'));assert(!times.includes('17:00'));});
test('Saturday final full slot ends before 13:30; Sunday closed',()=>{assert.equal(dayTimes('2026-12-05').at(-1),'13:00');assert.deepEqual(dayTimes('2026-12-06'),[]);});
test('Casablanca timezone preserves local appointment time with the runtime timezone database',()=>{
 // Future timezone rules can change between ICU/tzdata releases. The contract
 // is 09:00 in Casablanca, not a permanently fixed future UTC offset.
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Casablanca',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 for(const date of ['2026-12-03','2026-03-03','2027-02-16']){
  const iso=toInstant(date,'09:00');
  assert.deepEqual(localParts(iso),{date,time:'09:00'});
  assert.equal(clock.format(new Date(iso)),'09:00');
  assert.equal(toInstant(date,'09:20'),new Date(Date.parse(iso)+20*60000).toISOString());
 }
});
test('Casablanca historical standard and Ramadan offsets are both supported',()=>{
 // Known historical dates, both Tuesdays. Keep exact UTC regression checks
 // without assuming a future legal timezone rule remains unchanged.
 assert.equal(toInstant('2024-12-03','09:00'),'2024-12-03T08:00:00.000Z');
 assert.equal(toInstant('2024-03-12','09:00'),'2024-03-12T09:00:00.000Z');
});
test('Invalid calendar date and out-of-hours slots rejected',()=>{assert.throws(()=>dayTimes('2026-02-30'));assert.throws(()=>toInstant('2026-12-03','09:10'));assert.throws(()=>toInstant('2026-12-06','09:00'));});
test('Availability removes confirmed overlaps and blocks, never exposes patient data',async()=>{let d=new Date(Date.now()+2*86400000);while([0,6].includes(d.getUTCDay()))d=new Date(d.getTime()+86400000);const date=d.toISOString().slice(0,10),start=toInstant(date,'09:00'),block=toInstant(date,'10:00');const db={prepare(sql){return {bind(){return this;},async all(){return {results:sql.includes('FROM appointments')?[{confirmed_at:start,name:'PRIVATE'}]:[{starts_at:block,ends_at:new Date(Date.parse(block)+1200000).toISOString()}]};}};}};const result=await availability(db,date);assert(!result.slots.some(s=>['09:00','10:00'].includes(s.time)));assert(result.slots.some(s=>s.time==='09:20'));assert(!JSON.stringify(result).includes('PRIVATE'));});
test('Agenda endpoint fails closed unless enabled',async()=>{const r=await onRequest({request:new Request('https://example.org/api/availability?date=2026-12-03'),env:{DB:{}},waitUntil(){}});assert.equal(r.status,503);});
test('Calendar administration requires signed Access identity',async()=>{for(const path of ['calendar','calendar/manual','calendar/blocks']){const r=await onRequest({request:new Request('https://example.org/api/admin/'+path),env:{DB:{},CF_ACCESS_ISSUER:'https://cabinet.cloudflareaccess.com',CF_ACCESS_AUD:'test'},waitUntil(){}});assert.equal(r.status,401);}});
