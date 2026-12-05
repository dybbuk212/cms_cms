import {escapeHTML as esc} from './_lib/security.js';
const alt = (origin, a) => a ? ['fr-MA', 'ar-MA', 'x-default'].map(h => `<xhtml:link rel="alternate" hreflang="${h}" href="${esc(origin + (h === 'ar-MA' ? a.ar : a.fr))}"/>`).join('') : '';
const url = (origin, loc, lastmod, a) => `<url><loc>${esc(origin + loc)}</loc>${lastmod ? `<lastmod>${esc(String(lastmod).slice(0, 10))}</lastmod>` : ''}${alt(origin, a)}</url>`;

/** Pages statiques : dist/seo-manifest.json (écrit au build). Articles publiés depuis l'administration : table D1. */
export async function onRequestGet({request, env}) {
  const origin = new URL(env.SITE_URL).origin;
  let pages = [];
  try {
    const r = await env.ASSETS.fetch(new Request(new URL('/seo-manifest.json', request.url)));
    const j = r.ok ? await r.json() : null;
    pages = Array.isArray(j?.pages) ? j.pages : [];
  } catch {}
  if (!pages.length) pages = [{alt: {fr: '/', ar: '/ar/'}, paths: {fr: '/', ar: '/ar/'}}];
  const known = new Set(pages.flatMap(p => Object.values(p.paths)));
  const out = [];
  for (const p of pages) for (const [lang, loc] of Object.entries(p.paths)) out.push(url(origin, loc, p.lastmod, p.alt));
  if (env.DB && env.LEGAL_READY === 'true') {
    const {results} = await env.DB.prepare("SELECT language,slug,updated_at FROM articles WHERE status='published'").all();
    const have = new Set(results.map(a => a.language + ':' + a.slug));
    for (const a of results) {
      const loc = (a.language === 'ar' ? '/ar' : '') + '/conseils/' + a.slug + '/';
      if (known.has(loc)) continue;
      const other = have.has((a.language === 'ar' ? 'fr' : 'ar') + ':' + a.slug);
      const paths = {fr: '/conseils/' + a.slug + '/', ar: '/ar/conseils/' + a.slug + '/'};
      out.push(url(origin, loc, a.updated_at, other ? paths : null));
    }
  }
  const xml = '<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' + out.join('') + '</urlset>';
  return new Response(xml, {headers: {'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=3600'}});
}
