import {onRequest as api} from '../functions/api/[[path]].js';
import {onRequestGet as article} from '../functions/articles/[[path]].js';
import {onRequestGet as sitemap} from '../functions/sitemap.xml.js';
import {authenticate,json} from '../functions/_lib/security.js';
export default {
 async fetch(request,env,execution){
  const path=new URL(request.url).pathname;
  const context={request,env,waitUntil:promise=>execution.waitUntil(promise)};
  let response;
  try {
   if(path==='/api'||path.startsWith('/api/'))response=await api(context);
   else if(path==='/admin'||path.startsWith('/admin/')){
    await authenticate(request,env);
    response=await env.ASSETS.fetch(request);
   }else if(path==='/sitemap.xml'){
    if(!['GET','HEAD'].includes(request.method))return json({error:'Method not allowed'},405,{Allow:'GET, HEAD'});
    response=await sitemap(context);
   }else if(/^\/(ar\/)?articles\//.test(path)){
    if(!['GET','HEAD'].includes(request.method))return json({error:'Method not allowed'},405,{Allow:'GET, HEAD'});
    response=await article(context);
   }else response=await env.ASSETS.fetch(request);
  }catch(e){response=json({error:e.status?e.message:'Service indisponible.'},e.status||503);}
  const headers=new Headers(response.headers);
  headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','strict-origin-when-cross-origin');
  if(path.startsWith('/admin')||path.startsWith('/api/')){headers.set('Cache-Control','no-store');headers.set('X-Robots-Tag','noindex, nofollow');}
  return new Response(request.method==='HEAD'?null:response.body,{status:response.status,statusText:response.statusText,headers});
 }
};
