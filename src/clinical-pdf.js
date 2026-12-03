import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import JsBarcode from 'jsbarcode';
export async function clinicalPDF(s){
 const response=await fetch('/fonts/DejaVuSans.ttf');if(!response.ok)throw Error('Police PDF indisponible.');
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);const font=await pdf.embedFont(await response.arrayBuffer(),{subset:true});
 pdf.setTitle(s.type==='prescription'?'Ordonnance':s.type==='fees'?'État des honoraires':'Préparation administrative — non officielle');pdf.setAuthor(s.provider.name);
 let page,y;const green=rgb(.14,.30,.26),grey=rgb(.35,.38,.37);
 const safe=v=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ');
 const text=(v,x,yy,size=10)=>page.drawText(safe(v),{x,y:yy,size,font,color:green});
 const canvas=document.createElement('canvas');JsBarcode(canvas,s.provider.inpe,{format:'CODE128',width:2,height:48,margin:20,fontSize:17,displayValue:true});const image=await pdf.embedPng(canvas.toDataURL('image/png'));
 const title=s.type==='prescription'?'ORDONNANCE':s.type==='fees'?'ÉTAT DES HONORAIRES':'PRÉPARATION FEUILLE DE SOINS';
 const date=v=>new Date(v).toLocaleDateString('fr-FR',{timeZone:'Africa/Casablanca'});
 function newPage(){page=pdf.addPage([595.28,841.89]);text(s.provider.name,42,795,18);text(s.provider.specialty,42,776,10);text(s.provider.address,42,757,9);text('Tél. : '+s.provider.phone,42,741,9);text('INPE',449,805,9);page.drawImage(image,{x:405,y:737,width:145,height:58});page.drawLine({start:{x:42,y:722},end:{x:553,y:722},color:green,thickness:1});text(title,42,697,15);let patientY=673,current='';for(const ch of 'Patient : '+s.patient.full_name){if(font.widthOfTextAtSize(safe(current+ch),11)>505){text(current,42,patientY,11);patientY-=16;current=ch;}else current+=ch;}text(current,42,patientY,11);patientY-=18;text('Date de naissance : '+(s.patient.birth_date?s.patient.birth_date.split('-').reverse().join('/'):'Non renseignée'),42,patientY,9);patientY-=17;text('Date des soins : '+(s.careLocalDate?s.careLocalDate.split('-').reverse().join('/'):date(s.careDate))+' · Document : '+(s.generatedLocalDate?s.generatedLocalDate.split('-').reverse().join('/'):date(s.generatedAt)),42,patientY,9);y=patientY-30;}
 function line(v,size=10){const max=505;for(const paragraph of String(v??'').split('\n')){let current='';for(const character of paragraph){if(font.widthOfTextAtSize(safe(current+character),size)>max){if(y<100)newPage();text(current,42,y,size);y-=size+6;current=character;}else current+=character;}if(y<100)newPage();text(current,42,y,size);y-=size+6;}}
 newPage();
 if(s.type==='prescription'){
  s.data.medications.forEach((m,i)=>{line((i+1)+'. '+m.name+' — '+m.strength,11);line('Posologie / voie : '+m.dose);line('Durée / quantité : '+m.duration);y-=10;});if(s.data.advice){line('Conseils :',11);line(s.data.advice);}
 }else{
  if(s.type==='insurance-preparation'){
   line('NON OFFICIEL — NE PAS DÉPOSER AUPRÈS DE L’ORGANISME',11);line('Ce document est une préparation administrative, pas une feuille de soins réglementaire.');const c=s.insurance;line('Organisme : '+c.organization);line('Assuré : '+c.insured.full_name);line('Affiliation / immatriculation : '+c.membership_number);line('Relation : '+c.relationship);line('CIN assuré : '+c.insured.cin);line('Adresse assuré : '+c.insured.address);y-=10;
  }else line('Non acquitté : ce document ne constitue pas une preuve de paiement.');
  s.data.acts.forEach((a,i)=>{line((i+1)+'. '+a.label,11);line('Code : '+a.code+' · Lettre-clé : '+a.letter+' · Cotation NGAP : '+a.ngap);line('Montant facturé : '+(a.amountCentimes/100).toFixed(2)+' MAD');y-=8;});line('Total honoraires : '+(s.totalCentimes/100).toFixed(2)+' MAD',12);
 }
 if(y<190)newPage();y-=25;line('Signature et cachet du médecin :');
 const pages=pdf.getPages();pages.forEach((p,i)=>{p.drawText('Réf. '+s.id+' · version consultation '+s.version,{x:42,y:40,size:7,font,color:grey});p.drawText((i+1)+' / '+pages.length,{x:520,y:40,size:8,font,color:grey});});
 const bytes=await pdf.save();return new Blob([bytes],{type:'application/pdf'});
}
export function downloadPDF(blob,s){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=(s.type==='prescription'?'ORDONNANCE':s.type==='fees'?'HONORAIRES':'PREPARATION_NON_OFFICIELLE')+'_'+s.patient.full_name.replace(/[^\p{L}\p{N}-]+/gu,'_')+'_'+s.generatedAt.slice(0,10)+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
