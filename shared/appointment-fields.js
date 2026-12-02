export const reasons=[
 ['general','Dermatologie générale','طب الجلد العام'],
 ['dermoscopy','Grains de beauté & dermoscopie','الشامات والمنظار الجلدي'],
 ['acne','Acné & cicatrices','حب الشباب والندبات'],
 ['pigmentation','Pigmentation & taches','التصبغات والبقع'],
 ['hair','Cheveux & cuir chevelu','الشعر وفروة الرأس'],
 ['surgery','Chirurgie dermatologique','جراحة الجلد'],
 ['aesthetic','Médecine esthétique','الطب التجميلي'],
 ['other','Autre','أخرى']
];
export const reasonLabel=(code,lang='fr')=>reasons.find(r=>r[0]===code)?.[lang==='ar'?2:1]|| (lang==='ar'?'غير محدد':'Non renseigné');
export function normalizePhone(value){let p=typeof value==='string'?value.replace(/[\s().-]/g,''):'';if(/^0[5-7]\d{8}$/.test(p))p='+212'+p.slice(1);else if(/^00[1-9]\d{7,14}$/.test(p))p='+'+p.slice(2);return p;}
