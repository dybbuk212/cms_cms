import {clinicalRoute} from '../_lib/clinical.js';
import {reasons,normalizePhone} from '../../shared/appointment-fields.js';
import {availability,assertFree,validateDay,validateInstant,toInstant,localParts,dayTimes} from '../_lib/agenda.js';
import {json,fail,checkOrigin,readBody,text,requireText,authenticate,permit,audit} from '../_lib/security.js';
import {enqueue,processJobs} from '../_lib/notifications.js';
const stamp=()=>new Date().toISOString();
const uuid=/^[a-f0-9-]{36}$/i;
async function rateLimit(request,env){
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 if(!env.RATE_LIMIT_SALT)fail('Security configuration missing',503);
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.RATE_LIMIT_SALT+ip));
 const key=Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,'0')).join('')+':'+Math.floor(Date.now()/3600000);
 const row=await env.DB.prepare('INSERT INTO rate_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key,Math.floor(Date.now()/1000)+3600).first();
 if(row.count>10)fail('Trop de demandes. Réessayez plus tard.',429);
}
export async function onRequest(context){
 const {request,env}=context;
 try{
  const url=new URL(request.url),path=url.pathname.replace(/^\/api\/?/,'').replace(/\/$/,'');const method=request.method;
  if(path==='config'&&method==='GET')return json({bookingEnabled:!!env.DB&&env.BOOKING_ENABLED==='true'&&env.LEGAL_READY==='true',agendaEnabled:env.AGENDA_ENABLED==='true',turnstileSiteKey:env.TURNSTILE_SITE_KEY||''});
  if(!env.DB)fail('Database unavailable',503);
  if(path==='availability'&&method==='GET'){
   if(env.AGENDA_ENABLED!=='true'||env.BOOKING_ENABLED!=='true'||env.LEGAL_READY!=='true')fail('Agenda non activé. Appelez le cabinet.',503);
   return json(await availability(env.DB,url.searchParams.get('date')||''));
  }
  if(path==='appointments'&&method==='POST'){
   checkOrigin(request,env);
   if(env.BOOKING_ENABLED!=='true'||env.LEGAL_READY!=='true')fail('Les demandes en ligne ne sont pas encore activées. Appelez le cabinet.',503);
   await rateLimit(request,env);const d=await readBody(request);
   if(d.website)fail('Invalid request');
   const id=requireText(d.id,36);if(!uuid.test(id))fail('Invalid request ID');
   const name=requireText(d.name,100),phone=normalizePhone(requireText(d.phone,28)),email=requireText(d.email,180),date=requireText(d.preferredDate,10);
   if(!/^\+[1-9]\d{7,14}$/.test(phone))fail('Téléphone au format international requis.');
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('E-mail invalide.');
   const reason=requireText(d.reason,30),message=d.message==null?'':d.message;
   if(!reasons.some(r=>r[0]===reason)||typeof message!=='string'||message.length>1000)fail('Motif ou message invalide.');
   if(!['fr','ar'].includes(d.language)||!['morning','afternoon'].includes(d.preferredPeriod)||d.acknowledged!==true||typeof d.whatsappOptIn!=='boolean')fail('Invalid fields');
   const chosen=new Date(date+'T12:00:00Z');const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Casablanca'});
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(chosen)||chosen.toISOString().slice(0,10)!==date||date<today||chosen.getTime()>Date.now()+90*86400000||chosen.getUTCDay()===0)fail('Date souhaitée invalide.');
   const preferredTime=text(d.preferredTime,5);
   if(env.AGENDA_ENABLED!=='true')fail('Agenda non activé. Appelez le cabinet.',503);
   validateDay(date);const requestedStart=toInstant(date,preferredTime);
   if(Date.parse(requestedStart)<=Date.now())fail('Créneau passé.');
   if(d.preferredPeriod!==(Number(preferredTime.slice(0,2))<12?'morning':'afternoon'))fail('Période invalide.');
   if(!env.TURNSTILE_SECRET_KEY||!env.TURNSTILE_SITE_KEY)fail('Anti-spam configuration missing',503);
   const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:text(d.turnstileToken,2048),remoteip:request.headers.get('CF-Connecting-IP')||''})});
   const result=await verify.json();if(!result.success||result.hostname!==new URL(env.SITE_URL).hostname||result.action!=='booking')fail('Veuillez vérifier le contrôle anti-spam.',403);
   // Idempotency identifier is random and does not grant access to patient data.
   const old=await env.DB.prepare('SELECT id FROM appointments WHERE id=?').bind(id).first();if(old)return json({ok:true,reference:id.slice(0,8)},200);
   await assertFree(env.DB,requestedStart);
   const now=stamp();await env.DB.batch([
    env.DB.prepare('INSERT INTO appointments(id,name,phone,email,preferred_date,preferred_period,language,whatsapp_opt_in,consent_version,created_at,updated_at,preferred_time,consultation_reason,patient_message) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,name,phone,email,date,d.preferredPeriod,d.language,d.whatsappOptIn?1:0,'booking-notice-v2',now,now,preferredTime,reason,message.trim()),
    ...['email','whatsapp'].map(channel=>env.DB.prepare('INSERT INTO notification_jobs(id,appointment_id,event,channel,created_at,updated_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),id,'created',channel,now,now))
   ]);
   context.waitUntil(processJobs(env));return json({ok:true,reference:id.slice(0,8),status:'pending'},201);
  }
  if(path.startsWith('admin')){
   const user=await authenticate(request,env);
   if(method!=='GET')checkOrigin(request,env);
   if(path==='admin/calendar'&&method==='GET'){
    permit(user,['doctor','secretary']);const date=validateDay(url.searchParams.get('date')||'');
    const low=new Date(Date.parse(date+'T00:00:00Z')-86400000).toISOString(),high=new Date(Date.parse(date+'T00:00:00Z')+2*86400000).toISOString();
    const appointments=(await env.DB.prepare("SELECT * FROM appointments WHERE status='confirmed' AND unixepoch(confirmed_at)>=unixepoch(?) AND unixepoch(confirmed_at)<unixepoch(?) ORDER BY confirmed_at").bind(low,high).all()).results.filter(a=>localParts(a.confirmed_at).date===date);
    const blocks=(await env.DB.prepare('SELECT * FROM calendar_blocks WHERE unixepoch(starts_at)<unixepoch(?) AND unixepoch(ends_at)>unixepoch(?) ORDER BY starts_at').bind(high,low).all()).results.filter(b=>localParts(b.starts_at).date<=date&&localParts(new Date(Date.parse(b.ends_at)-1).toISOString()).date>=date);
    await audit(env.DB,user,'read','calendar',date);return json({...(await availability(env.DB,date)),appointments:appointments.map(a=>({...a,confirmed_local:localParts(a.confirmed_at).time})),blocks:blocks.map(b=>({...b,starts_local:localParts(b.starts_at).date+' '+localParts(b.starts_at).time,ends_local:localParts(b.ends_at).date+' '+localParts(b.ends_at).time}))});
   }
   if(path==='admin/calendar/blocks'&&method==='POST'){
    permit(user,['doctor','secretary']);const d=await readBody(request),date=validateDay(d.date),times=dayTimes(date);
    if(!times.length)fail('Le cabinet est fermé ce jour.');
    const start=toInstant(date,d.time||times[0]),end=d.time?new Date(Date.parse(start)+1200000).toISOString():new Date(Date.parse(toInstant(date,times.at(-1)))+1200000).toISOString();
    const id=crypto.randomUUID();await env.DB.prepare('INSERT INTO calendar_blocks VALUES(?,?,?,?,?)').bind(id,start,end,stamp(),user.email).run();await audit(env.DB,user,'block','calendar',id);return json({ok:true},201);
   }
   if(/^admin\/calendar\/blocks\/[a-f0-9-]{36}$/.test(path)&&method==='DELETE'){
    permit(user,['doctor','secretary']);const id=path.split('/')[3];await env.DB.prepare('DELETE FROM calendar_blocks WHERE id=?').bind(id).run();await audit(env.DB,user,'unblock','calendar',id);return json({ok:true});
   }
   if(path==='admin/calendar/manual'&&method==='POST'){
    permit(user,['doctor','secretary']);const d=await readBody(request),date=validateDay(d.date),start=validateInstant(toInstant(date,d.time));
    const name=requireText(d.name,100),phone=requireText(d.phone,16);if(!/^\+[1-9]\d{7,14}$/.test(phone))fail('Téléphone au format international requis.');await assertFree(env.DB,start);
    const id=crypto.randomUUID(),now=stamp();await env.DB.prepare("INSERT INTO appointments(id,name,phone,preferred_date,preferred_period,language,status,confirmed_at,created_at,updated_at,preferred_time) VALUES(?,?,?,?,?,?,'confirmed',?,?,?,?)").bind(id,name,phone,date,Number(d.time.slice(0,2))<12?'morning':'afternoon','fr',start,now,now,d.time).run();await audit(env.DB,user,'manual-booking','appointment',id);return json({ok:true},201);
   }
   if(path.startsWith('admin/clinical/'))return await clinicalRoute(context,user,path.slice(6));
   if(path==='admin/me'&&method==='GET')return json(user);
   if(path==='admin/appointments'&&method==='GET'){
    permit(user,['doctor','secretary']);const {results}=await env.DB.prepare('SELECT * FROM appointments ORDER BY created_at DESC LIMIT 200').all();for(const a of results){if(a.confirmed_at){const local=localParts(a.confirmed_at);a.confirmed_local=local.date.split('-').reverse().join('/')+' '+local.time;}}
    await audit(env.DB,user,'read-list','appointments','recent-200');return json(results);
   }
   if(/^admin\/appointments\/[a-f0-9-]{36}$/.test(path)&&method==='PATCH'){
    permit(user,['doctor','secretary']);const id=path.split('/')[2],d=await readBody(request);
    if(d.action==='disable_whatsapp'){
     if(!Number.isInteger(d.version))fail('Version required');
     const changed=await env.DB.prepare('UPDATE appointments SET whatsapp_opt_in=0,version=version+1,updated_at=? WHERE id=? AND version=?').bind(stamp(),id,d.version).run();if(!changed.meta.changes)fail('Actualisez la demande.',409);
     await env.DB.prepare("UPDATE notification_jobs SET status='skipped',error_code='OPT_OUT',updated_at=? WHERE appointment_id=? AND channel='whatsapp' AND status IN ('pending','failed')").bind(stamp(),id).run();
     await audit(env.DB,user,'whatsapp-opt-out','appointment',id);return json({ok:true});
    }
    if(!['confirmed','declined','cancelled'].includes(d.status)||!Number.isInteger(d.version))fail('Invalid status');
    const current=await env.DB.prepare('SELECT status FROM appointments WHERE id=?').bind(id).first();if(!current)fail('Not found',404);
    if(!(current.status==='pending'&&['confirmed','declined','cancelled'].includes(d.status))&&!(current.status==='confirmed'&&d.status==='cancelled'))fail('Transition not allowed',409);
    let confirmedAt=null;
    if(d.status==='confirmed'){
     confirmedAt=requireText(d.confirmedAt,40);const dt=new Date(confirmedAt);
     if(isNaN(dt)||dt.getTime()<Date.now()||!/(Z|[+-]\d{2}:\d{2})$/.test(confirmedAt))fail('Confirmation requires a future ISO date with timezone');confirmedAt=validateInstant(dt.toISOString());await assertFree(env.DB,confirmedAt,id);
    }
    const change=await env.DB.prepare('UPDATE appointments SET status=?,confirmed_at=COALESCE(?,confirmed_at),updated_at=?,version=version+1 WHERE id=? AND version=? AND status=?').bind(d.status,confirmedAt,stamp(),id,d.version,current.status).run();if(!change.meta.changes)fail('Demande modifiée par un autre utilisateur. Actualisez.',409);
    await audit(env.DB,user,'status:'+d.status,'appointment',id);await enqueue(env.DB,id,d.status);context.waitUntil(processJobs(env));return json({ok:true});
   }
   if(path==='admin/articles'&&method==='GET'){
    permit(user,['doctor','moderator']);return json((await env.DB.prepare(user.role==='doctor'?'SELECT * FROM articles WHERE author_email=? ORDER BY updated_at DESC LIMIT 200':'SELECT * FROM articles ORDER BY updated_at DESC LIMIT 200').bind(...(user.role==='doctor'?[user.email]:[])).all()).results);
   }
   if(path==='admin/articles'&&method==='POST'){
    permit(user,['doctor']);const d=await readBody(request),id=crypto.randomUUID(),now=stamp();
    const title=requireText(d.title,150),slug=requireText(d.slug,100),body=requireText(d.body,12000),excerpt=text(d.excerpt,300);
    if(!['fr','ar'].includes(d.language)||!/^[-a-z0-9]+$/.test(slug))fail('Langue ou identifiant invalide. Utilisez un slug latin.');
    await env.DB.prepare('INSERT INTO articles(id,language,slug,title,excerpt,body,author_email,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,d.language,slug,title,excerpt,body,user.email,now,now).run();await audit(env.DB,user,'create','article',id);return json({id},201);
   }
   if(/^admin\/articles\/[a-f0-9-]{36}$/.test(path)&&method==='PATCH'){
    permit(user,['doctor','moderator']);const id=path.split('/')[2],d=await readBody(request);if(!Number.isInteger(d.version))fail('Version required');
    const a=await env.DB.prepare('SELECT * FROM articles WHERE id=?').bind(id).first();if(!a)fail('Not found',404);
    let status=a.status,title=a.title,body=a.body,excerpt=a.excerpt,note=a.moderator_note,reviewer=a.reviewed_by,reviewed=a.reviewed_at;
    if(user.role==='doctor'){
     if(a.author_email!==user.email||!['draft','changes_requested'].includes(a.status)||!['save','submit'].includes(d.action))fail('Not permitted',403);
     title=requireText(d.title,150);body=requireText(d.body,12000);excerpt=text(d.excerpt,300);status=d.action==='submit'?'submitted':'draft';reviewer=null;reviewed=null;
    }else{
     if(!((a.status==='submitted'&&['publish','request_changes'].includes(d.action))||(a.status==='published'&&d.action==='unpublish')))fail('Transition not allowed',409);
     if(d.action==='publish'&&env.LEGAL_READY!=='true')fail('Validation éditoriale et juridique de lancement requise.',503);
     status=d.action==='publish'?'published':'changes_requested';note=text(d.note,1000);if(status==='changes_requested'&&!note)fail('Précisez les corrections demandées.');reviewer=user.email;reviewed=stamp();
    }
    const changed=await env.DB.prepare('UPDATE articles SET title=?,body=?,excerpt=?,status=?,moderator_note=?,reviewed_by=?,reviewed_at=?,updated_at=?,version=version+1 WHERE id=? AND version=? AND status=?').bind(title,body,excerpt,status,note,reviewer,reviewed,stamp(),id,d.version,a.status).run();if(!changed.meta.changes)fail('Article modifié. Actualisez.',409);
    await audit(env.DB,user,d.action,'article',id);return json({ok:true});
   }
   if(path==='admin/notifications'&&method==='GET'){
    permit(user,['doctor','secretary']);return json((await env.DB.prepare('SELECT id,appointment_id,event,channel,status,attempts,error_code,created_at,updated_at FROM notification_jobs ORDER BY created_at DESC LIMIT 100').all()).results);
   }
   if(path==='admin/notifications/process'&&method==='POST'){permit(user,['doctor','secretary']);await audit(env.DB,user,'process','notifications','queue');return json(await processJobs(env));}
   if(path==='admin/audit'&&method==='GET'){permit(user,['doctor']);return json((await env.DB.prepare('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 100').all()).results);}
   fail('Route not found',404);
  }
  if(path==='articles'&&method==='GET'){
   if(env.LEGAL_READY!=='true')return json([]);
   const lang=url.searchParams.get('lang')==='ar'?'ar':'fr';return json((await env.DB.prepare("SELECT language,slug,title,excerpt,reviewed_at FROM articles WHERE status='published' AND language=? ORDER BY reviewed_at DESC LIMIT 50").bind(lang).all()).results);
  }
  fail('Route not found',404);
 }catch(e){if(/UNIQUE constraint failed|CHECK constraint failed|COVERAGE_HOLDER_CONFLICT|CLINICAL_LINK_INVALID/.test(String(e.message)))return json({error:'Données en conflit ou version périmée. Vérifiez les champs et actualisez.'},409);if(String(e.message).includes('AGENDA_CONFLICT'))return json({error:'Conflit : ce créneau est déjà occupé. Actualisez l’agenda.'},409);return json({error:e.status?e.message:'Service indisponible. Réessayez ou contactez le cabinet.'},e.status||503);}
}
