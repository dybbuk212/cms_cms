import {build} from 'vite';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
const await_free_read=f=>readFileSync(f,'utf8');
import React from 'react';
import {renderToString} from 'react-dom/server';
import {buildContentPages} from './build-content.mjs';
import {homeJsonLd} from '../shared/seo-layout.js';
// Source unique de l'origine : SITE_URL (variable d'environnement) sinon wrangler.jsonc. Évite deux bases d'URL (build vs Worker).
const wranglerUrl=(()=>{try{return JSON.parse(await_free_read('wrangler.jsonc')).vars.SITE_URL}catch{return undefined}})();
const domain=process.env.SITE_URL||wranglerUrl||'https://dermatologue-tanger.com';
if(!/^https:\/\/[^/]+$/.test(domain))throw Error('SITE_URL must be an HTTPS origin without trailing slash');
await build();
for(const lang of ['fr','ar']){
 const source=lang==='ar'?'main-ar':'main';
 const dir='.prerender/'+lang;
 await build({configFile:false,define:{'import.meta.env.VITE_UI_PREVIEW':'false'},plugins:[(await import('@vitejs/plugin-react')).default()],build:{ssr:`src/${source}.jsx`,outDir:dir,emptyOutDir:true}});
 const {App,SiteHeader}=await import(pathToFileURL(path.resolve(dir,source+'.js')).href);
 let body=renderToString(React.createElement(App));body=body.replace(/<link rel="preload" as="image"[^>]*?\/>/g,'');
 const dest=lang==='ar'?'dist/ar/index.html':'dist/index.html';
 let html=await fs.readFile(lang==='ar'?'dist/ar.html':'dist/index.html','utf8');
 let metadata=await fs.readFile(`seo/head-${lang}.html`,'utf8');metadata=metadata.replaceAll('https://dermatologue-tanger.com',domain);
 // JSON-LD de l'accueil : un seul graphe (WebSite, WebPage, Physician avec geo/image, Person) généré depuis shared/site-config.js
 const headTitle=metadata.match(/<title>([^<]*)<\/title>/)[1],headDesc=metadata.match(/<meta name="description" content="([^"]*)"/)[1];
 metadata=metadata.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,()=>homeJsonLd(domain,lang,{title:headTitle,description:headDesc}));
 html=html.replace(/<head>([\s\S]*?)<\/head>/,(whole,head)=>{
  const assets=head.match(/<(?:script|link)\b[^>]*(?:src|href)="\/assets\/[^>]*(?:><\/script>|>)/g)||[];
  return '<head>'+metadata+assets.join('')+'</head>';
 }).replace('<div id="root"></div>','<div id="root">'+body+'</div>');
 html=html.replace('<html lang="fr">','<html lang="fr-MA" dir="ltr">');
 await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,html);
 const legalShell=await fs.readFile('dist/legal-shell.html','utf8');
 const legalAssets=(legalShell.match(/<(?:script|link)\b[^>]*(?:src|href)="\/assets\/[^>]*(?:><\/script>|>)/g)||[]).join('');
 for(const slug of ['mentions-legales','confidentialite','cookies']){
  const legalDest='dist/'+(lang==='ar'?'ar/':'')+slug+'.html';
  let legal=await fs.readFile(legalDest,'utf8');
  legal=legal.replaceAll('https://dermatologue-tanger.com',domain); // canonical / hreflang suivent SITE_URL
  legal=legal.replace(/<header>[\s\S]*?<\/header>/,'<div id="top" class="page-top"></div><div id="legal-menu">'+renderToString(React.createElement(SiteHeader,{lang,legalPage:slug+'.html'}))+'</div>');
  legal=legal.replace('<style>',legalAssets+'<style>').replace('<body>','<body class="legal-page">');
  legal=legal.replace('</head>',`<style>
   .legal-page{padding-top:0}.legal-page #legal-menu{position:sticky;top:0;z-index:40}.legal-page .floating-header{position:relative;padding:20px 2.2%;border:0;justify-content:space-between}.legal-page .floating-header a{font-weight:inherit}
   .legal-page main{max-width:940px;padding:45px 25px 65px;margin:auto}.legal-page main h1{font-size:44px;line-height:1.3}.legal-page main h2{font-size:26px;line-height:1.4}.legal-page main section{padding:26px 0;border-bottom:1px solid #dce1d7}
   .legal-page .floating-header .identity-pill{font-weight:400}.legal-page main p{line-height:1.85}.legal-page .toc{display:block;position:static;box-shadow:none}.legal-page .toc a{padding:0;border:0;font-size:inherit}.legal-page .site-search{font-family:Arial,sans-serif}.legal-page .site-search h2{font-size:32px}
   @media(max-width:600px){.legal-page{padding-top:0}.legal-page main{padding:28px 6vw}.legal-page main h1{font-size:32px}.legal-page .floating-header{padding:12px 4%}}
  </style></head>`);
  await fs.writeFile(legalDest,legal);
 }

}
await fs.rm('dist/legal-shell.html');
await buildContentPages({domain});
await fs.mkdir('dist/admin',{recursive:true});await fs.rename('dist/admin.html','dist/admin/index.html');await fs.rm('dist/ar.html');
// Prevent Pages' default SPA fallback returning the homepage for deleted URLs.
await fs.writeFile('dist/404.html','<!doctype html><html lang="fr"><meta charset="utf-8"><title>Page introuvable</title><h1>Page introuvable / الصفحة غير موجودة</h1><a href="/">Accueil / الرئيسية</a></html>');
// Worker routing lives in worker/index.js and wrangler.jsonc.
await fs.writeFile('dist/robots.txt',`User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /\nDisallow: /admin\nDisallow: /api\n\nSitemap: ${domain}/sitemap.xml\n`);
console.log('Bilingual pages prerendered. Runtime booking/notifications are controlled by Worker variables and bindings.');
