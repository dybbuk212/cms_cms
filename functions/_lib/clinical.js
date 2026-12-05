import {localParts} from './agenda.js';
import {json,fail,permit,readBody,requireText,audit} from './security.js';
import {provider,patientInput,clinicalInput,calendarDate,totalCentimes,bounded} from '../../shared/clinical-validation.js';
const localLabel=value=>{const p=localParts(value);return p.date.split('-').reverse().join('/')+' '+p.time;};
const now=()=>new Date().toISOString(),uuid=/^[a-f0-9-]{36}$/i;
const id=v=>{if(!uuid.test(v||''))fail('Identifiant invalide.');return v;};
const version=d=>{if(!Number.isInteger(d.version)||d.version<1)fail('Version requise.');return d.version;};
export async function clinicalRoute({request,env},user,path){
 const db=env.DB,method=request.method,url=new URL(request.url);permit(user,['doctor','secretary']);
 if(env.CLINICAL_ENABLED!=='true')fail('Module clinique non activé. Appliquez la migration 0004 et vérifiez la configuration.',503);
 const one=async(sql,...p)=>db.prepare(sql).bind(...p).first();
 if(path==='clinical/references'&&method==='GET'){
  permit(user,['doctor']);const kind=url.searchParams.get('kind');if(!['cim10','ngap','medications'].includes(kind))fail('Référentiel invalide.');
  const term=(url.searchParams.get('q')||'').slice(0,100).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(term.length<2)return json([]);
  const q='%'+term.replace(/[!%_]/g,x=>'!'+x)+'%';const rows=(await db.prepare("SELECT code,label,source,payload_json FROM clinical_reference_catalog WHERE kind=? AND search_text LIKE ? ESCAPE '!' ORDER BY label LIMIT 30").bind(kind,q).all()).results;return json(rows.map(row=>({...row,payload:JSON.parse(row.payload_json),payload_json:undefined})));
 }
 if(path==='clinical/patients'&&method==='GET'){
  const q=(url.searchParams.get('q')||'').slice(0,150);const rows=(await db.prepare('SELECT * FROM clinical_patients WHERE full_name LIKE ? OR cin=? ORDER BY updated_at DESC LIMIT 100').bind('%'+q+'%',q.toUpperCase()).all()).results;await audit(db,user,'read-list','patients','max-100');return json(rows);
 }
 if(path==='clinical/patients'&&method==='POST'){
  const d=patientInput(await readBody(request)),pid=crypto.randomUUID(),t=now();
  await db.prepare('INSERT INTO clinical_patients(id,full_name,birth_date,sex,cin,phone,email,address,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(pid,...Object.values(d),t,t).run();await audit(db,user,'create','patient',pid);return json({id:pid},201);
 }
 if(/^clinical\/patients\/[a-f0-9-]{36}$/.test(path)){
  const pid=id(path.split('/')[2]);const p=await one('SELECT * FROM clinical_patients WHERE id=?',pid);if(!p)fail('Patient introuvable.',404);
  if(method==='GET'){
   const links=(await db.prepare("SELECT a.id,a.preferred_date,a.preferred_time,a.confirmed_at,a.status,l.arrived_at FROM clinical_appointment_links l JOIN appointments a ON a.id=l.appointment_id WHERE l.patient_id=? ORDER BY a.created_at DESC LIMIT 100").bind(pid).all()).results;
   const coverages=(await db.prepare('SELECT c.*,p.full_name AS insured_name FROM clinical_coverages c JOIN clinical_patients p ON p.id=c.insured_patient_id WHERE c.patient_id=? ORDER BY c.created_at DESC').bind(pid).all()).results;
   const consultations=user.role==='doctor'?(await db.prepare('SELECT id,appointment_id,status,version,started_at,validated_at FROM clinical_consultations WHERE patient_id=? ORDER BY started_at DESC LIMIT 100').bind(pid).all()).results:[];
   await audit(db,user,'read','patient',pid);return json({patient:p,links:links.map(a=>({...a,confirmed_local:a.confirmed_at?localLabel(a.confirmed_at):'',arrived_local:a.arrived_at?localLabel(a.arrived_at):''})),coverages,consultations:consultations.map(c=>({...c,started_local:localLabel(c.started_at)}))});
  }
  if(method==='PATCH'){
   const d=await readBody(request),v=version(d),values=patientInput(d);const r=await db.prepare('UPDATE clinical_patients SET full_name=?,birth_date=?,sex=?,cin=?,phone=?,email=?,address=?,version=version+1,updated_at=? WHERE id=? AND version=?').bind(...Object.values(values),now(),pid,v).run();if(!r.meta.changes)fail('Dossier modifié. Actualisez.',409);await audit(db,user,'update','patient',pid);return json({ok:true});
  }
 }
 if(/^clinical\/appointments\/[a-f0-9-]{36}\/(link|arrive|start)$/.test(path)&&method==='POST'){
  const [, ,aid,action]=path.split('/');id(aid);const a=await one('SELECT id,status FROM appointments WHERE id=?',aid);if(!a)fail('Rendez-vous introuvable.',404);if(a.status!=='confirmed')fail('Le rendez-vous doit être confirmé.',409);
  const d=await readBody(request);
  if(action==='link'){
   const pid=id(d.patientId);if(!await one('SELECT id FROM clinical_patients WHERE id=?',pid))fail('Patient introuvable.',404);
   const old=await one('SELECT patient_id FROM clinical_appointment_links WHERE appointment_id=?',aid);if(old&&old.patient_id!==pid)fail('Rendez-vous déjà rattaché à un autre patient. Ne pas fusionner les dossiers ; contactez le responsable.',409);
   await db.prepare('INSERT OR IGNORE INTO clinical_appointment_links(appointment_id,patient_id,linked_by,created_at) VALUES(?,?,?,?)').bind(aid,pid,user.email,now()).run();const saved=await one('SELECT patient_id FROM clinical_appointment_links WHERE appointment_id=?',aid);if(saved.patient_id!==pid)fail('Rattachement concurrent. Actualisez.',409);await audit(db,user,'link-patient','appointment',aid);return json({patientId:pid});
  }
  const link=await one('SELECT * FROM clinical_appointment_links WHERE appointment_id=?',aid);if(!link)fail('Rattachez d’abord un dossier patient vérifié.',409);
  if(action==='arrive'){await db.prepare('UPDATE clinical_appointment_links SET arrived_at=COALESCE(arrived_at,?) WHERE appointment_id=?').bind(now(),aid).run();await audit(db,user,'arrived','appointment',aid);return json({ok:true});}
  permit(user,['doctor']);if(!link.arrived_at)fail('Enregistrez l’arrivée du patient.',409);
  const old=await one('SELECT id FROM clinical_consultations WHERE appointment_id=?',aid);if(old)return json(old);
  const vid=crypto.randomUUID(),t=now();await db.prepare('INSERT OR IGNORE INTO clinical_consultations(id,appointment_id,patient_id,doctor_email,started_at,updated_at) VALUES(?,?,?,?,?,?)').bind(vid,aid,link.patient_id,user.email,t,t).run();await audit(db,user,'start','consultation',vid);return json(await one('SELECT id FROM clinical_consultations WHERE appointment_id=?',aid),201);
 }
 if(path==='clinical/coverages'&&method==='POST'){
  const d=await readBody(request),pid=id(d.patientId),holder=id(d.insuredPatientId),org=d.organization,rel=d.relationship,member=requireText(d.membershipNumber,80),start=calendarDate(d.validFrom),end=calendarDate(d.validUntil);
  if(!['CNSS','CNOPS','MGPAP'].includes(org)||!['SELF','SPOUSE','CHILD','PARENT','OTHER'].includes(rel)||(rel==='SELF')!==(pid===holder)||(start&&end&&end<start))fail('Affiliation ou relation incohérente.');
  const cid=crypto.randomUUID();await db.prepare('INSERT INTO clinical_coverages(id,patient_id,organization,insured_patient_id,membership_number,relationship,valid_from,valid_until,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(cid,pid,org,holder,member,rel,start,end,now()).run();await audit(db,user,'create','coverage',cid);return json({id:cid},201);
 }
 if(/^clinical\/documents\/[a-f0-9-]{36}$/.test(path)&&method==='GET'){
  permit(user,['doctor']);const eid=id(path.split('/')[2]);const saved=await one('SELECT snapshot_json FROM clinical_document_events WHERE id=?',eid);if(!saved)fail('Document introuvable.',404);await audit(db,user,'read-snapshot','clinical-document',eid);return json(JSON.parse(saved.snapshot_json));
 }
 if(path.startsWith('clinical/consultations')){
  permit(user,['doctor']);
  if(path==='clinical/consultations'&&method==='GET'){const rows=(await db.prepare('SELECT c.id,c.patient_id,c.status,c.version,c.started_at,p.full_name FROM clinical_consultations c JOIN clinical_patients p ON p.id=c.patient_id ORDER BY c.updated_at DESC LIMIT 100').all()).results;await audit(db,user,'read-list','consultations','max-100');return json(rows.map(c=>({...c,started_local:localLabel(c.started_at)})));}
  const parts=path.split('/'),vid=id(parts[2]),action=parts[3],c=await one('SELECT * FROM clinical_consultations WHERE id=?',vid);if(!c)fail('Consultation introuvable.',404);
  if(!action&&method==='GET'){
   const p=await one('SELECT * FROM clinical_patients WHERE id=?',c.patient_id);const docs=(await db.prepare('SELECT id,type,version,created_at,created_by FROM clinical_document_events WHERE consultation_id=? ORDER BY created_at DESC LIMIT 100').bind(vid).all()).results;await audit(db,user,'read','consultation',vid);return json({...c,started_local:localLabel(c.started_at),data:JSON.parse(c.clinical_json),patient:p,documents:docs,provider});
  }
  if(!action&&method==='PATCH'){
   const d=await readBody(request),v=version(d),validate=d.action==='validate';if(!['save','validate','reopen'].includes(d.action))fail('Action invalide.');
   if(d.action==='reopen'){
    if(c.status!=='validated')fail('Consultation non validée.',409);const reason=requireText(d.reason,500);const t=now();await db.batch([
     db.prepare('UPDATE clinical_revisions SET reopened_reason=? WHERE consultation_id=? AND version=?').bind(reason,vid,c.version),
     db.prepare("UPDATE clinical_consultations SET status='draft',version=CASE WHEN version=? THEN version+1 ELSE -1 END,validated_at=NULL,validated_by=NULL,updated_at=? WHERE id=? AND status='validated'").bind(v,t,vid)
    ]);await audit(db,user,'reopen','consultation',vid);return json({ok:true});
   }
   if(c.status!=='draft')fail('Consultation validée : ouvrir une révision avant modification.',409);
   const data=clinicalInput(d.data,validate);if(validate&&d.acknowledged!==true)fail('Validation explicite du médecin requise.');
   const p=await one('SELECT * FROM clinical_patients WHERE id=?',c.patient_id);
   if(validate&&d.patientVersion!==p.version)fail('Identité du patient modifiée. Actualisez le dossier et vérifiez à nouveau.',409);
   const t=now();const update=db.prepare('UPDATE clinical_consultations SET clinical_json=?,status=?,version=CASE WHEN version=? THEN version+1 ELSE -1 END,updated_at=?,validated_at=?,validated_by=? WHERE id=? AND status=\'draft\'').bind(JSON.stringify(data),validate?'validated':'draft',v,t,validate?t:null,validate?user.email:null,vid);
   const results=await db.batch(validate?[update,db.prepare("INSERT INTO clinical_revisions(consultation_id,version,snapshot_json,actor,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM clinical_consultations WHERE id=? AND version=? AND status='validated')").bind(vid,v+1,JSON.stringify({patient:p,provider,clinical:data}),user.email,t,vid,v+1)]:[update]);if(!results[0].meta.changes)fail('Consultation modifiée. Actualisez avant de réessayer.',409);
   await audit(db,user,validate?'validate':'save','consultation',vid);return json({ok:true});
  }
  if(action==='documents'&&method==='POST'){
   const d=await readBody(request);if(c.status!=='validated'||version(d)!==c.version)fail('Validez la dernière version avant de générer un document.',409);
   if(!['prescription','fees','insurance-preparation'].includes(d.type))fail('Type de document invalide.');
   const revision=await one('SELECT snapshot_json FROM clinical_revisions WHERE consultation_id=? AND version=?',vid,c.version);if(!revision)fail('Version validée sans instantané. Ouvrez une révision et validez à nouveau.',409);const frozen=JSON.parse(revision.snapshot_json),data=clinicalInput(frozen.clinical,true),p=frozen.patient;if(d.type==='prescription'&&!data.medications.length)fail('Aucun médicament prescrit.');if(d.type==='fees'&&!data.acts.length)fail('Aucun acte enregistré.');
   let insurance=null;if(d.type==='insurance-preparation'){
    const cov=await one('SELECT * FROM clinical_coverages WHERE id=? AND patient_id=?',id(d.coverageId),c.patient_id);if(!cov)fail('Affiliation incompatible.',400);const date=localParts(c.started_at).date;if((cov.valid_from&&date<cov.valid_from)||(cov.valid_until&&date>cov.valid_until))fail('Affiliation hors période à la date des soins.');insurance={...cov,insured:await one('SELECT full_name,birth_date,cin,address FROM clinical_patients WHERE id=?',cov.insured_patient_id)};
   }
   // No clinical notes, diagnosis or medical plan in printable administrative snapshots.
   const printable={acts:data.acts,medications:d.type==='prescription'?data.medications:[],advice:d.type==='prescription'?data.advice:''};
   let form=null;if(d.form){if(d.type!=='insurance-preparation'||!insurance||!['CNSS','CNOPS'].includes(insurance.organization))fail('Modèle indisponible pour cette affiliation.');if(!['full','fields'].includes(d.form.mode)||d.form.ack!==true)fail('Confirmez le caractère SPECIMEN du document.');const dx=Number(d.form.dx||0),dy=Number(d.form.dy||0);if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)>30||Math.abs(dy)>30)fail('Décalage maximal : 30 mm.');form={organization:insurance.organization,mode:d.form.mode,dx,dy,templateVersion:'specimen-2020-v1',templateSha256:insurance.organization==='CNSS'?'25a3c383547769440f015f2a01fdddff3bd854bef86cceed91eefbb8efb6dc48':'439e5cb82c3520984b4602f9d9204dc010bc60b60a53645e2d55d24e4cc862e4',testOnly:true};}
   const eid=crypto.randomUUID(),snapshot={id:eid,type:d.type,consultationId:vid,version:c.version,patient:p,provider:frozen.provider,insurance,form,data:printable,totalCentimes:totalCentimes(data),careDate:c.started_at,careLocalDate:localParts(c.started_at).date,generatedAt:now(),generatedLocalDate:localParts(now()).date,validatedBy:c.validated_by};
   // A concurrent edit invalidates this request rather than exporting a stale draft.
   const r=await db.prepare("INSERT INTO clinical_document_events(id,consultation_id,version,type,snapshot_json,created_by,created_at) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM clinical_consultations WHERE id=? AND version=? AND status='validated')").bind(eid,vid,c.version,d.type,JSON.stringify(snapshot),user.email,snapshot.generatedAt,vid,c.version).run();if(!r.meta.changes)fail('Version modifiée. Actualisez.',409);
   await audit(db,user,'generate:'+d.type,'consultation',vid);return json(snapshot,201);
  }
 }
 fail('Route clinique introuvable.',404);
}
