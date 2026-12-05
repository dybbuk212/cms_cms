// Envoi manuel uniquement, après mise en production et vérification de l'indexabilité.
// INDEXNOW_CONFIRM=YES INDEXNOW_KEY=... SITE_URL=https://votre-domaine node scripts/indexnow.mjs
const key = process.env.INDEXNOW_KEY;
const origin = process.env.SITE_URL;
if (process.env.INDEXNOW_CONFIRM !== 'YES' || !/^[a-zA-Z0-9-]{8,128}$/.test(key || '') || !/^https:\/\/[^/]+$/.test(origin || '')) throw new Error('Confirmation YES, clé valide et origine HTTPS sans slash final requises.');
const base = new URL(origin);
if (base.hostname.endsWith('.workers.dev') || base.username || base.password || base.search || base.hash) throw new Error('Domaine de production requis, jamais workers.dev.');
async function get(url) { const r = await fetch(url, {redirect: 'error'}); if (!r.ok) throw new Error(`HTTP ${r.status}: ${url}`); if (/noindex/i.test(r.headers.get('x-robots-tag') || '')) throw new Error('Réponse noindex : envoi interdit.'); return r; }
const home = await (await get(origin + '/')).text();
if (/<meta\b(?=[^>]*name=["']robots["'])(?=[^>]*content=["'][^"']*noindex)[^>]*>/i.test(home)) throw new Error('Accueil noindex.');
if ((await (await get(`${origin}/${key}.txt`)).text()).trim() !== key) throw new Error('Fichier de clé incorrect.');
const xml = await (await get(origin + '/sitemap.xml')).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replaceAll('&amp;', '&'));
if (!urlList.length || urlList.length > 10000 || urlList.some(url => new URL(url).origin !== base.origin)) throw new Error('Sitemap vide, trop grand ou origine étrangère.');
const res = await fetch('https://api.indexnow.org/indexnow', {method: 'POST', headers: {'Content-Type': 'application/json; charset=utf-8'}, body: JSON.stringify({host: base.host, key, keyLocation: `${origin}/${key}.txt`, urlList})});
if (!res.ok) throw new Error(`IndexNow HTTP ${res.status}`);
console.log(`${urlList.length} URL soumises, HTTP ${res.status}. Ne garantit ni indexation ni classement. Google ne participe pas à IndexNow.`);
