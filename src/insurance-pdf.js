import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import JsBarcode from 'jsbarcode';
// PRELIMINARY SPECIMEN mapping only. Never claim these mirrored scans are current accepted forms.
export async function insurancePDF(s){
 if(!s.form?.testOnly||!['CNSS','CNOPS'].includes(s.form.organization))throw Error('Modèle de test indisponible.');
 const org=s.form.organization.toLowerCase(),max=org==='cnss'?2:9;if(s.data.acts.length>max)throw Error('Trop de lignes pour ce fond de test. Aucun acte ne sera tronqué : utiliser la préparation simple ou réduire les lignes après vérification.');
 const [source,fontResponse]=await Promise.all([fetch('/forms/'+org+'-specimen.pdf'),fetch('/fonts/DejaVuSans.ttf')]);if(!source.ok||!fontResponse.ok)throw Error('Fond ou police PDF indisponible.');
 const original=await PDFDocument.load(await source.arrayBuffer()),pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);const font=await pdf.embedFont(await fontResponse.arrayBuffer(),{subset:true});
 const canvas=document.createElement('canvas');JsBarcode(canvas,s.provider.inpe,{format:'CODE128',width:2,height:36,fontSize:13,margin:3,displayValue:true});const barcode=await pdf.embedPng(canvas.toDataURL('image/png'));
 const date=v=>v?v.split('-').reverse().join('/'):'',insured=s.insurance.insured;
 for(let i=0;i<original.getPageCount();i++){
  const input=original.getPage(i),{width:w,height:h}=input.getSize(),page=pdf.addPage([841.8898,595.2756]);const scale=Math.min(841.8898/w,595.2756/h),ox=(841.8898-w*scale)/2,oy=(595.2756-h*scale)/2;
  if(s.form.mode==='full'){const bg=await pdf.embedPage(input);page.drawPage(bg,{x:ox,y:oy,width:w*scale,height:h*scale});}
  const dx=s.form.dx*72/25.4,dy=s.form.dy*72/25.4;
  function text(value,x,y,size=8,maxWidth=180){const valueText=String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ');let fit=size;while(font.widthOfTextAtSize(valueText,fit)>maxWidth&&fit>6)fit-=.25;if(font.widthOfTextAtSize(valueText,fit)>maxWidth)throw Error('Texte trop long pour le fond de test : utiliser la préparation simple ou corriger le champ.');page.drawText(valueText,{font,size:fit*scale,x:ox+x*scale+dx,y:oy+(h-y)*scale-dy,color:rgb(0,0,.25)});}
  const p=s.patient,cnss=org==='cnss';
  if(i===0){
   if(cnss){text(insured.full_name,650,152,9,275);text(s.insurance.membership_number,673,173,8,130);text(insured.cin,790,194,8,108);text(insured.address,600,255,8,365);text((s.totalCentimes/100).toFixed(2),770,282,9,85);text(p.full_name,650,345,9,260);text(date(p.birth_date),735,362,8,168);text(p.cin,665,380,8,100);if(p.sex==='M')text('X',722,400,9,15);if(p.sex==='F')text('X',817,400,9,15);if(s.insurance.relationship==='SPOUSE')text('X',707,234,9,15);if(s.insurance.relationship==='CHILD')text('X',900,234,9,15);page.drawImage(barcode,{x:ox+666*scale+dx,y:oy+(h-467)*scale-dy,width:118*scale,height:28*scale});}
   else{text(insured.full_name,480,128,8,208);text(s.insurance.membership_number,565,141,7,65);text(insured.cin,565,169,7,65);text(insured.address,456,216,7,270);text((s.totalCentimes/100).toFixed(2),560,244,8,125);text(p.full_name,485,301,8,200);text(date(p.birth_date),567,314,7,65);text(p.cin,567,328,7,65);if(p.sex==='M')text('X',563,341,8,10);if(p.sex==='F')text('X',621,341,8,10);if(s.insurance.relationship==='SPOUSE')text('X',576,200,8,10);if(s.insurance.relationship==='CHILD')text('X',652,200,8,10);text(s.provider.inpe,510,372,7,85);}
  }else{
   s.data.acts.forEach((a,n)=>{const y=cnss?(n===0?129:231):95+n*18;text(date(s.careLocalDate),cnss?114:24,y,cnss?7:6,cnss?58:56);text(a.code,cnss?181:85,y,7,cnss?62:42);text([a.letter,a.ngap].filter(Boolean).join(' '),cnss?255:135,y,7,cnss?60:36);text((a.amountCentimes/100).toFixed(2),cnss?325:225,y,7,cnss?58:39);if(cnss)page.drawImage(barcode,{x:ox+123*scale+dx,y:oy+(h-(n===0?201:302))*scale-dy,width:118*scale,height:23*scale});});
  }
  // Never write into signature/cachet, pharmacy, agency, biology or paramedical fields.
  page.drawText('SPECIMEN / TEST — NE PAS DEPOSER — MODELE ET POSITIONNEMENT NON VALIDES',{font,size:8,x:12,y:583,color:rgb(.75,0,0)});
 }
 pdf.setTitle(s.form.organization+' — SPECIMEN TEST — '+s.form.mode);pdf.setSubject('Essai uniquement. Fond tiers non vérifié comme version acceptée.');pdf.setAuthor(s.provider.name);return new Blob([await pdf.save()],{type:'application/pdf'});
}
