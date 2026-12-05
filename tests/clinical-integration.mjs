import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';import assert from 'node:assert/strict';
import {clinicalRoute} from '../functions/_lib/clinical.js';
const sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');for(const f of ['0001_initial.sql','0002_agenda.sql','0003_appointment_details.sql','0004_clinical_workspace.sql','0005_reference_catalogs.sql'])sql.exec(fs.readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
const db={prepare(query){let params=[];return {bind(...p){params=p;return this;},async first(){return sql.prepare(query).get(...params)||null;},async all(){return {results:sql.prepare(query).all(...params)};},async run(){return {meta:{changes:Number(sql.prepare(query).run(...params).changes)}};}};},async batch(statements){sql.exec('BEGIN');try{const out=[];for(const st of statements)out.push(await st.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
const doctor={email:'doctor@example.org',role:'doctor'},secretary={email:'secretary@example.org',role:'secretary'},mod={email:'moderator@example.org',role:'moderator'};
const env={DB:db,CLINICAL_ENABLED:'true'};
async function run(path,method='GET',body,user=doctor,extra={}){const response=await clinicalRoute({request:new Request('https://example.org/api/admin/clinical/'+path,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}),env:{...env,...extra}},user,'clinical/'+path.split('?')[0]);return response.json();}
const reject=async(fn,status)=>assert.rejects(fn,e=>e.status===status||/constraint failed|CLINICAL_LINK_INVALID/.test(e.message));
const input={full_name:'PATIENT TEST',birth_date:'1990-03-07',sex:'U',cin:'AB123456',phone:'0600000000',email:'',address:'Adresse fictive'};
try{
 assert.equal(sql.prepare('SELECT count(*) n FROM clinical_reference_catalog').get().n,6105);
 await reject(()=>run('references?kind=cim10&q=L40','GET',undefined,secretary),403);
 const codes=await run('references?kind=cim10&q=L40');assert(codes.some(r=>r.code==='L40'));
 assert.equal((await run('references?kind=cim10&q=%25')).length,0);
 const meds=await run('references?kind=medications&q=fluconazole');assert(meds.length>0);assert(meds[0].source.includes('2014'));
 await reject(()=>run('patients','GET',undefined,mod),403);await reject(()=>run('patients','GET',undefined,doctor,{CLINICAL_ENABLED:'false'}),503);
 await reject(()=>run('patients','POST',{...input,birth_date:'2026-02-30'}),400);
 const p=await run('patients','POST',input,secretary);const other=await run('patients','POST',{...input,full_name:'TITULAIRE TEST',cin:'CD654321'});
 await reject(()=>run('patients','POST',input),409); // underlying unique constraint accepted by adapter predicate
 let info=await run('patients/'+p.id);assert.equal(info.patient.phone,'+212600000000');
 const aid=crypto.randomUUID();sql.prepare("INSERT INTO appointments(id,name,phone,preferred_date,preferred_period,language,status,confirmed_at,created_at,updated_at) VALUES(?,?,?,'2026-12-10','morning','fr','confirmed','2026-12-10T09:00:00Z','now','now')").run(aid,'DEMANDEUR TEST','+212600000000');
 await reject(()=>run('appointments/'+aid+'/start','POST',{}),409);
 await run('appointments/'+aid+'/link','POST',{patientId:p.id},secretary);await reject(()=>run('appointments/'+aid+'/link','POST',{patientId:other.id}),409);
 await reject(()=>run('appointments/'+aid+'/start','POST',{}),409);await run('appointments/'+aid+'/arrive','POST',{},secretary);
 await reject(()=>run('appointments/'+aid+'/start','POST',{},secretary),403);
 const v=await run('appointments/'+aid+'/start','POST',{});assert.equal((await run('appointments/'+aid+'/start','POST',{})).id,v.id);
 await reject(()=>run('consultations/'+v.id,'GET',undefined,secretary),403);assert.deepEqual((await run('patients/'+p.id,'GET',undefined,secretary)).consultations,[]);
 const data={notes:'SECRET NOTES',diagnosisCode:'TEST-ONLY',diagnosisLabel:'SECRET DIAGNOSIS',plan:'SECRET PLAN',advice:'Conseils fictifs',acts:[{label:'ACTE TEST',code:'',letter:'',ngap:'',amountCentimes:30000}],medications:[{name:'MEDICAMENT FICTIF',strength:'DOSAGE TEST',dose:'POSOLOGIE TEST',duration:'DUREE TEST'}]};
 await run('consultations/'+v.id,'PATCH',{action:'save',version:1,data});
 await reject(()=>run('consultations/'+v.id,'PATCH',{action:'save',version:1,data}),409);
 assert.equal((await run('consultations/'+v.id)).version,2);
 await reject(()=>run('consultations/'+v.id+'/documents','POST',{type:'prescription',version:2}),409);
 await reject(()=>run('consultations/'+v.id,'PATCH',{action:'validate',version:2,data,acknowledged:false,patientVersion:1}),400);
 await reject(()=>run('consultations/'+v.id,'PATCH',{action:'validate',version:2,data,acknowledged:true,patientVersion:99}),409);
 await run('consultations/'+v.id,'PATCH',{action:'validate',version:2,data,acknowledged:true,patientVersion:1});
 const snapshot=await run('consultations/'+v.id+'/documents','POST',{type:'prescription',version:3});assert.equal(snapshot.totalCentimes,30000);assert(!JSON.stringify(snapshot).includes('SECRET'));assert.equal(snapshot.provider.inpe,'145256302');assert.equal((await run('documents/'+snapshot.id)).patient.full_name,'PATIENT TEST');await reject(()=>run('documents/'+snapshot.id,'GET',undefined,secretary),403);
 await run('patients/'+p.id,'PATCH',{...input,full_name:'NOM CORRIGE',version:1});const frozen=await run('consultations/'+v.id+'/documents','POST',{type:'fees',version:3});assert.equal(frozen.patient.full_name,'PATIENT TEST');assert.deepEqual(frozen.data.medications,[]);
 await reject(()=>run('consultations/'+v.id,'PATCH',{action:'save',version:3,data}),409);
 const cov=await run('coverages','POST',{patientId:p.id,insuredPatientId:other.id,organization:'CNSS',membershipNumber:'AFF-TEST',relationship:'CHILD',validFrom:'2020-01-01',validUntil:'2030-12-31'},secretary);
 await reject(()=>run('coverages','POST',{patientId:p.id,insuredPatientId:p.id,organization:'CNSS',membershipNumber:'OTHER',relationship:'CHILD'}),400);
 const sheet=await run('consultations/'+v.id+'/documents','POST',{type:'insurance-preparation',coverageId:cov.id,version:3});assert.equal(sheet.insurance.insured.full_name,'TITULAIRE TEST');assert.equal(sheet.type,'insurance-preparation');
 await reject(()=>run('consultations/'+v.id+'/documents','POST',{type:'insurance-preparation',coverageId:cov.id,version:3,form:{mode:'fields',ack:false}}),400);
 await reject(()=>run('consultations/'+v.id+'/documents','POST',{type:'insurance-preparation',coverageId:cov.id,version:3,form:{mode:'fields',ack:true,dx:31}}),400);
 const form=await run('consultations/'+v.id+'/documents','POST',{type:'insurance-preparation',coverageId:cov.id,version:3,form:{mode:'fields',ack:true,dx:2,dy:-1}});assert.equal(form.form.testOnly,true);assert.equal(form.form.dx,2);assert.equal((await run('documents/'+form.id)).form.mode,'fields');assert(!JSON.stringify(form).includes('SECRET'));

 await run('consultations/'+v.id,'PATCH',{action:'reopen',version:3,reason:'Correction test'});assert.equal((await run('consultations/'+v.id)).version,4);assert.equal(sql.prepare('SELECT count(*) AS n FROM clinical_revisions').get().n,1);
 await reject(()=>run('consultations/'+v.id+'/documents','POST',{type:'fees',version:3}),409);
 await run('consultations/'+v.id,'PATCH',{action:'validate',version:4,data,acknowledged:true,patientVersion:2});assert.equal(sql.prepare('SELECT count(*) AS n FROM clinical_revisions').get().n,2);
 assert(sql.prepare('SELECT count(*) AS n FROM audit_log').get().n>15);assert.equal(sql.prepare('SELECT count(*) AS n FROM appointments').get().n,1);
 console.log('PASS: clinical D1 adapter integration: permissions, dates, duplicate CIN, patient links, arrival/start, secretary clinical denial, optimistic concurrency, validation, frozen snapshots, PDF payload privacy, coverages/beneficiaries, revision history and audit.');
}finally{sql.close();}
