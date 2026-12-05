import fs from 'node:fs/promises';
import path from 'node:path';
import {entries} from '../content/registry.mjs';
import {guideSlugs} from '../content/guide-slugs.mjs';
import {patientArticles} from '../src/patient-articles.js';
import {renderEntry, renderIndex, entryPath, indexPath, homePath} from '../shared/seo-layout.js';
import {site} from '../shared/site-config.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const keyBySlug = Object.fromEntries(Object.entries(guideSlugs).map(([k, s]) => [s, k]));

/** Les guides du CMS utilisent des ancres (#conseils, #dermatologie) pensées pour la fenêtre modale : on les convertit en vrais liens. */
export function transformGuideHtml(html, lang) {
  const p = lang === 'ar' ? '/ar' : '';
  return html
    .replace(/<a data-guide="([-\w]+)" href="#conseils">/g, (_, k) => `<a href="${p}/conseils/${guideSlugs[k]}/">`)
    .replace(/<a data-section="true" href="#(\w+)">/g, (_, id) => `<a href="${p}/#${id}">`)
    .replace(/<h3>/g, '<h2>').replace(/<\/h3>/g, '</h2>');
}

async function loadHtml(e, lang) {
  if (e.source === 'guide') return transformGuideHtml(patientArticles[lang][e.key].html, lang);
  const file = path.resolve('content', e.kind === 'page' ? 'pages' : 'articles', `${e.slug}.${lang}.html`);
  return fs.readFile(file, 'utf8');
}
const titleOf = (e, lang) => e[lang]?.title || (e.source === 'guide' ? patientArticles[lang][e.key].title : '');
const wordCount = html => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

/** Règles de qualité. Erreurs = build bloqué. Avertissements = visibles ; SEO_STRICT=1 les transforme en erreurs (jour de la bascule). */
export function validateEntries(list, {strict = false} = {}) {
  const errors = [], warnings = [], seen = new Set();
  for (const e of list) {
    const id = `${e.kind}/${e.slug}`, err = m => errors.push(`${id}: ${m}`), warn = m => (strict ? errors : warnings).push(`${id}: ${m}`);
    if (!SLUG.test(e.slug)) err('slug invalide (a-z, 0-9, tirets)');
    if (seen.has(id)) err('slug en double'); seen.add(id);
    if (e.status !== 'published') continue;
    for (const lang of e.langs) {
      const m = e[lang] || {}, t = titleOf(e, lang);
      if (!t) err(`${lang}: titre manquant`);
      if (t.length > 70) warn(`${lang}: titre de ${t.length} caractères (visez ≤ 60)`);
      const d = (m.description || '').length;
      if (d < 70 || d > 160) err(`${lang}: description de ${d} caractères (70–160 requis)`);
    }
    if (e.langs.length === 2 && !(e.fr && e.ar)) err('version FR et AR requises pour le hreflang');
    if (e.kind === 'article') {
      if (!e.reviewedAt) warn('pas de date de relecture du docteur (reviewedBy non publié)');
      if (!e.sources?.length) warn('aucune source médicale');
    }
    for (const r of e.related || []) if (!list.some(x => x.slug === r && x.kind === 'article' && x.status === 'published')) warn(`lien « related » vers « ${r} » non publié`);
  }
  return {errors, warnings};
}

export async function resolveEntries(list = entries) {
  const out = [];
  for (const e of list.filter(x => x.status === 'published')) {
    for (const lang of e.langs) {
      const html = await loadHtml(e, lang);
      const words = wordCount(html);
      out.push({...e, lang, title: titleOf(e, lang), description: e[lang].description, category: e[lang].category, html, words});
    }
  }
  return out;
}

export async function buildContentPages({domain, dist = 'dist', strict = process.env.SEO_STRICT === '1'}) {
  if(!new URL(domain).hostname.endsWith('.workers.dev') && !site.servicePagesApproved) throw new Error('Valider les textes de service FR/AR puis renseigner servicePagesApproved avant la bascule hors workers.dev.');
  const {errors, warnings} = validateEntries(entries, {strict});
  warnings.forEach(w => console.warn('SEO ⚠', w));
  if (errors.length) throw new Error('Contenu SEO invalide :\n - ' + errors.join('\n - '));
  const resolved = await resolveEntries();
  const pubs = entries.filter(e => e.status === 'published');
  const bySlug = (e, lang) => resolved.find(r => r.kind === e.kind && r.slug === e.slug && r.lang === lang);
  const relatedFor = (e, lang) => (e.related || []).map(s => resolved.find(r => r.kind === 'article' && r.slug === s && r.lang === lang)).filter(Boolean).map(r => ({title: r.title, path: entryPath(r, lang)}));
  const manifest = [];
  const write = async (p, html) => { const f = path.join(dist, p, 'index.html'); await fs.mkdir(path.dirname(f), {recursive: true}); await fs.writeFile(f, html); };

  for (const e of pubs) {
    const alt = e.langs.length === 2 ? {fr: entryPath(e, 'fr'), ar: entryPath(e, 'ar')} : null;
    for (const lang of e.langs) {
      const r = bySlug(e, lang);
      await write(entryPath(e, lang), renderEntry({origin: domain, lang, e: {...r, related: relatedFor(e, lang)}, altPaths: alt}));
    }
    manifest.push({alt, paths: Object.fromEntries(e.langs.map(l => [l, entryPath(e, l)])), lastmod: e.updated});
  }
  // Pages d'index /conseils/ : seulement si au moins un article est publié dans la langue.
  const arts = pubs.filter(e => e.kind === 'article');
  const langsWithArticles = ['fr', 'ar'].filter(l => arts.some(a => a.langs.includes(l)));
  for (const lang of langsWithArticles) {
    const items = arts.filter(a => a.langs.includes(lang)).map(a => { const r = bySlug(a, lang); return {title: r.title, description: r.description, category: r.category, updated: a.updated, path: entryPath(a, lang)}; });
    const alt = langsWithArticles.length === 2 ? {fr: indexPath('fr'), ar: indexPath('ar')} : null;
    await write(indexPath(lang), renderIndex({origin: domain, lang, items, altPaths: alt}));
  }
  if (langsWithArticles.length) manifest.push({alt: langsWithArticles.length === 2 ? {fr: indexPath('fr'), ar: indexPath('ar')} : null, paths: Object.fromEntries(langsWithArticles.map(l => [l, indexPath(l)])), lastmod: arts.map(a => a.updated).filter(Boolean).sort().pop()});
  // Accueil FR/AR
  manifest.unshift({alt: {fr: homePath('fr'), ar: homePath('ar')}, paths: {fr: homePath('fr'), ar: homePath('ar')}, lastmod: site.homeUpdated});

  // Pages légales préparatoires en noindex : volontairement exclues du sitemap.
  await fs.writeFile(path.join(dist, 'seo-manifest.json'), JSON.stringify({generated: new Date().toISOString(), pages: manifest}));
  await fs.mkdir(path.join(dist, 'img'), {recursive: true});
  await fs.copyFile('src/assets/doctor.webp', path.join(dist, 'img/doctor.webp')); // image des Open Graph et du JSON-LD
  await fs.copyFile('src/assets/logo.png', path.join(dist, 'img/logo.png'));
  console.log(`SEO : ${resolved.length} pages de contenu, ${manifest.length} groupes au sitemap.`);
  return {resolved, manifest};
}
