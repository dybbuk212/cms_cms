// Contrôle SEO du dossier dist/ après `npm run build`. Sortie en erreur (code 1) si un point bloquant est trouvé.
// Usage : npm run seo:check   |   SEO_STRICT=1 npm run seo:check
import fs from 'node:fs/promises';
import path from 'node:path';
const dist = 'dist', strict = process.env.SEO_STRICT === '1';
const errors = [], warnings = [];
const walk = async d => (await Promise.all((await fs.readdir(d, {withFileTypes: true})).map(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))).flat();
const files = (await walk(dist)).filter(f => f.endsWith('.html'));
const exists = async p => { for (const c of [p, p + '.html', path.join(p, 'index.html')]) try { if ((await fs.stat(path.join(dist, c))).isFile()) return true; } catch {} return false; };
const pageUrl = f => '/' + path.relative(dist, f).replace(/index\.html$/, '').replace(/\.html$/, '');
const attr = (h, re) => (h.match(re) || [])[1];
const pages = {};
for (const f of files) {
  const url = pageUrl(f); if (/^\/(admin|404)/.test(url)) continue;
  const h = await fs.readFile(f, 'utf8'); pages[url] = h;
  const e = m => errors.push(`${url}: ${m}`), w = m => (strict ? errors : warnings).push(`${url}: ${m}`);
  const title = attr(h, /<title>([^<]*)<\/title>/), desc = attr(h, /<meta name="description" content="([^"]*)"/);
  if (!title) e('title manquant'); else if (title.length > 70) w(`title de ${title.length} caractères`);
  if (!desc) e('meta description manquante'); else if (desc.length < 70 || desc.length > 160) w(`description de ${desc.length} caractères`);
  const canon = attr(h, /<link rel="canonical" href="([^"]*)"/);
  if (!canon) e('canonical manquant'); else if (!/^https:\/\/[^/]+/.test(canon)) e('canonical non absolu');
  const noindex = /noindex/.test(h.match(/<meta name="robots"[^>]*>/)?.[0] || '');
  const h1 = (h.match(/<h1[\s>]/g) || []).length; if (h1 !== 1) e(`${h1} balise(s) h1 (1 attendue)`);
  if (!/<html[^>]*lang="(fr|ar)-MA"/.test(h)) e('attribut lang manquant');
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { e('JSON-LD invalide'); } }
  if (!noindex && !/application\/ld\+json/.test(h)) w('aucune donnée structurée');
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) e('image sans alt');
  if (!noindex) for (const m of h.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) { const t = m[1]; if (/^\/(assets|api|admin)/.test(t) || t === '/') continue; if (!(await exists(t))) e(`lien interne cassé : ${t}`); }
}
// hreflang réciproque : si A cite B, B doit citer A
const alts = {};
for (const [url, h] of Object.entries(pages)) { alts[url] = {}; for (const m of h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)) alts[url][m[1]] = new URL(m[2]).pathname; }
for (const [url, a] of Object.entries(alts)) for (const [lang, target] of Object.entries(a)) {
  if (target === url || lang === 'x-default') continue;
  const t = pages[target] ? alts[target] : pages[target.replace(/\/$/, '')] ? alts[target.replace(/\/$/, '')] : null;
  if (!t) errors.push(`${url}: hreflang ${lang} vers ${target} introuvable dans dist`);
  else if (!Object.values(t).includes(url)) errors.push(`${url}: hreflang sans retour depuis ${target}`);
}
// sitemap : chaque adresse du manifeste doit exister
try {
  const man = JSON.parse(await fs.readFile(path.join(dist, 'seo-manifest.json'), 'utf8'));
<<<<<<< Updated upstream
  for (const p of man.pages) for (const loc of Object.values(p.paths)) if (!(await exists(loc))) errors.push(`sitemap: ${loc} n'existe pas dans dist`);
=======
  for (const p of man.pages) for (const loc of Object.values(p.paths)) {
    if (!(await exists(loc))) errors.push(`sitemap: ${loc} n'existe pas dans dist`);
    const target=pages[loc]||pages[loc.replace(/\/$/,'')];
    if(target && /noindex/.test(target.match(/<meta name="robots"[^>]*>/)?.[0]||'')) errors.push(`sitemap: ${loc} est marqué noindex`);
  }
>>>>>>> Stashed changes
  console.log(`Sitemap : ${man.pages.reduce((n, p) => n + Object.keys(p.paths).length, 0)} adresses (hors articles D1).`);
} catch { errors.push('dist/seo-manifest.json manquant'); }
const robots = await fs.readFile(path.join(dist, 'robots.txt'), 'utf8').catch(() => '');
if (!/Sitemap: https:\/\//.test(robots)) errors.push('robots.txt : ligne Sitemap manquante');
if (/Disallow:\s*\/\s*$/m.test(robots)) errors.push('robots.txt bloque tout le site');
console.log(`${Object.keys(pages).length} pages contrôlées.`);
warnings.forEach(x => console.log('⚠', x)); errors.forEach(x => console.log('✗', x));
if (errors.length) { console.log(`\n${errors.length} erreur(s).`); process.exit(1); } else console.log('✓ Aucun problème bloquant.');
