import {onRequest as api} from '../functions/api/[[path]].js';
import {onRequestGet as article} from '../functions/conseils/[[path]].js';
import {onRequestGet as sitemap} from '../functions/sitemap.xml.js';
import {authenticate,json} from '../functions/_lib/security.js';
export default {
 async fetch(request,env,execution){
  const requestUrl=new URL(request.url),path=requestUrl.pathname;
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
   }else if(/^\/(ar\/)?articles(\/|$)/.test(path)){
    // Ancienne rubrique /articles/ -> /conseils/ (301, jamais vers l'accueil)
    const m=path.match(/^(\/ar)?\/articles(?:\/([-a-z0-9]{1,100}))?\/?$/);
    if(!m)response=new Response('Not found',{status:404});
    else response=Response.redirect(requestUrl.origin+(m[1]||'')+'/conseils/'+(m[2]?m[2]+'/':''),301);
   }else if(/^\/(ar\/)?conseils\/[-a-z0-9]+\/?$/.test(path)){
    if(!['GET','HEAD'].includes(request.method))return json({error:'Method not allowed'},405,{Allow:'GET, HEAD'});
    response=await env.ASSETS.fetch(request);
    if(response.status===404)response=await article(context);
   }else response=await env.ASSETS.fetch(request);
  }catch(e){response=json({error:e.status?e.message:'Service indisponible.'},e.status||503);}
  const headers=new Headers(response.headers);
  // RFC 8288 syntax; sitemap/robots are discovery conventions, not API claims.
  const publicHtml = ['GET','HEAD'].includes(request.method)
   && response.status === 200
   && /^text\/html(?:;|$)/i.test(headers.get('Content-Type') || '')
   && !/^\/(?:admin|api)(?:\/|$)/.test(path);
  if(publicHtml){
   headers.append('Link',`<${requestUrl.origin}/sitemap.xml>; rel="sitemap"; type="application/xml"`);
   headers.append('Link',`<${requestUrl.origin}/robots.txt>; rel="robots"; type="text/plain"`);
  }
  headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','strict-origin-when-cross-origin');
  // Préproduction : jamais indexée. L'en-tête disparaît seul sur le vrai domaine.
  if(requestUrl.hostname.endsWith('.workers.dev'))headers.set('X-Robots-Tag','noindex, nofollow');
  if(path.startsWith('/admin')||path.startsWith('/api/')){headers.set('Cache-Control','no-store');headers.set('X-Robots-Tag','noindex, nofollow');}
  return new Response(request.method==='HEAD'?null:response.body,{status:response.status,statusText:response.statusText,headers});
 }
};
