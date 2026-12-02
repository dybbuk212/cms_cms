let pending;
export function loadTurnstile(){
 if(window.turnstile)return Promise.resolve(window.turnstile);
 if(pending)return pending;
 pending=new Promise((resolve,reject)=>{
  const existing=document.querySelector('script[data-cabinet-turnstile]');
  const script=existing||document.createElement('script');let timer;
  const cleanup=()=>{clearTimeout(timer);script.removeEventListener('load',ready);script.removeEventListener('error',failed);};
  const ready=()=>{cleanup();if(window.turnstile)resolve(window.turnstile);else{pending=undefined;reject(Error('API_UNAVAILABLE'));}};
  const failed=()=>{cleanup();script.remove();pending=undefined;reject(Error('SCRIPT_NETWORK_ERROR'));};
  script.addEventListener('load',ready,{once:true});script.addEventListener('error',failed,{once:true});
  timer=setTimeout(failed,20000);
  if(!existing){script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.defer=true;script.dataset.cabinetTurnstile='true';document.head.appendChild(script);}
 });
 return pending;
}
export function turnstileHint(code,ar=false){
 const c=String(code||'UNKNOWN');
 if(['110100','110110'].includes(c))return ar?'مفتاح الموقع غير صالح. يجب أن تتحقق العيادة من إعدادات الودجت.':'Clé publique invalide : le cabinet doit vérifier la configuration du widget.';
 if(c==='110200')return ar?'هذا النطاق غير مصرح به في إعدادات Turnstile.':'Ce nom de domaine n’est pas autorisé dans le widget Turnstile.';
 if(c==='110500')return ar?'المتصفح غير مدعوم. جرّب متصفحاً محدّثاً.':'Navigateur non pris en charge : essayez un navigateur à jour.';
 if(c==='SCRIPT_NETWORK_ERROR')return ar?'تعذّر تحميل خدمة التحقق. تحقّق من الاتصال والإضافات ثم أعد المحاولة.':'Le service de vérification ne se charge pas. Vérifiez la connexion et les extensions, puis réessayez.';
 return ar?'تعذّر إكمال التحقق. أعد المحاولة أو جرّب متصفحاً آخر.':'La vérification n’a pas abouti. Réessayez ou utilisez un autre navigateur.';
}
