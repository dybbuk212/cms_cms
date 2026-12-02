import {fail} from './security.js';
export const ZONE='Africa/Casablanca';
export const localDate=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
export function localParts(value){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return {date:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};}
export function dayTimes(date){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))fail('Date invalide.');
 const d=new Date(date+'T12:00:00Z');if(isNaN(d)||d.toISOString().slice(0,10)!==date)fail('Date invalide.');
 const day=d.getUTCDay(),ranges=day===0?[]:day===6?[[600,810]]:[[540,720],[780,1020]];
 return ranges.flatMap(([start,end])=>{const out=[];for(let m=start;m+20<=end;m+=20)out.push(`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`);return out;});
}
export function toInstant(date,time){
 if(!dayTimes(date).includes(time))fail('Créneau hors horaires du cabinet.');
 const target=Date.parse(date+'T'+time+':00Z');let t=target;
 for(let n=0;n<4;n++){const p=localParts(t);const delta=target-Date.parse(p.date+'T'+p.time+':00Z');if(!delta)return new Date(t).toISOString();t+=delta;}
 fail('Heure locale invalide.');
}
export function validateDay(date){dayTimes(date);const today=localDate();if(date<today||Date.parse(date+'T12:00:00Z')>Date.now()+90*86400000)fail('Choisissez une date dans les 90 prochains jours.');return date;}
export function validateInstant(value){const dt=new Date(value);if(isNaN(dt)||!/(Z|[+-]\d{2}:\d{2})$/.test(value))fail('Date avec fuseau requise.');const iso=dt.toISOString(),p=localParts(iso);validateDay(p.date);if(iso!==toInstant(p.date,p.time)||dt.getTime()<=Date.now())fail('Créneau invalide ou passé.');return iso;}
export async function occupied(db,start,end,exclude=''){
 const a=await db.prepare("SELECT id FROM appointments WHERE status='confirmed' AND id<>? AND unixepoch(confirmed_at) < unixepoch(?) AND unixepoch(confirmed_at)+1200 > unixepoch(?) LIMIT 1").bind(exclude,end,start).first();
 if(a)return true;
 return !!await db.prepare('SELECT id FROM calendar_blocks WHERE unixepoch(starts_at)<unixepoch(?) AND unixepoch(ends_at)>unixepoch(?) LIMIT 1').bind(end,start).first();
}
export async function assertFree(db,start,exclude=''){if(await occupied(db,start,new Date(Date.parse(start)+1200000).toISOString(),exclude))fail('Ce créneau n’est plus disponible. Actualisez l’agenda.',409);}
export async function availability(db,date){
 validateDay(date);const times=dayTimes(date);if(!times.length)return {date,timeZone:ZONE,duration:20,slots:[]};
 const from=toInstant(date,times[0]),until=new Date(Date.parse(toInstant(date,times.at(-1)))+1200000).toISOString();
 const appointments=(await db.prepare("SELECT confirmed_at FROM appointments WHERE status='confirmed' AND unixepoch(confirmed_at)<unixepoch(?) AND unixepoch(confirmed_at)+1200>unixepoch(?)").bind(until,from).all()).results;
 const blocks=(await db.prepare('SELECT starts_at,ends_at FROM calendar_blocks WHERE unixepoch(starts_at)<unixepoch(?) AND unixepoch(ends_at)>unixepoch(?)').bind(until,from).all()).results;
 const intervals=[...appointments.map(a=>[Date.parse(a.confirmed_at),Date.parse(a.confirmed_at)+1200000]),...blocks.map(b=>[Date.parse(b.starts_at),Date.parse(b.ends_at)])];
 const slots=times.map(time=>({time,start:toInstant(date,time)})).filter(s=>{const start=Date.parse(s.start);return start>Date.now()&&!intervals.some(([a,b])=>a<start+1200000&&b>start);});
 return {date,timeZone:ZONE,duration:20,slots};
}
