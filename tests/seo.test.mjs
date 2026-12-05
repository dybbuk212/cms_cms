import test from 'node:test';
import assert from 'node:assert/strict';
import {entries} from '../content/registry.mjs';
import {validateEntries, resolveEntries} from '../scripts/build-content.mjs';
import {renderEntry, renderIndex, homeJsonLd} from '../shared/seo-layout.js';
import {onRequestGet as sitemap} from '../functions/sitemap.xml.js';
const origin = 'https://dermatologue-tanger.com';
const ld = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));

test('Le registre ne contient aucune erreur bloquante', () => { const r = validateEntries(entries); assert.deepEqual(r.errors, []); });
test('Un article publié sans description valide est refusé', () => {
  const bad = [{kind: 'article', slug: 'x', status: 'published', langs: ['fr'], fr: {title: 'T', description: 'trop court'}, sources: []}];
  assert.match(validateEntries(bad).errors.join(), /description/);
});
test('Mode strict : sans relecture ni sources, le build est refusé', () => {
  const r = validateEntries(entries, {strict: true}); assert.ok(r.errors.some(x => /relecture/.test(x)));
});
test('Page article : canonical, hreflang réciproque, JSON-LD valide, pas de reviewedBy sans relecture', async () => {
  const [fr, ar] = ['fr', 'ar'].map(l => resolveEntries().then(r => r.find(x => x.slug === 'acne-adulte' && x.lang === l)));
  const e = await fr, alt = {fr: '/conseils/acne-adulte/', ar: '/ar/conseils/acne-adulte/'};
  const html = renderEntry({origin, lang: 'fr', e: {...e, related: []}, altPaths: alt});
  assert.match(html, /<link rel="canonical" href="https:\/\/dermatologue-tanger.com\/conseils\/acne-adulte\/">/);
  assert.match(html, /hreflang="ar-MA" href="https:\/\/dermatologue-tanger.com\/ar\/conseils\/acne-adulte\/"/);
  assert.equal((html.match(/<h1/g) || []).length, 1);
  const [g] = ld(html), page = g['@graph'][0];
  assert.equal(page.reviewedBy, undefined); assert.ok(page.author['@id'].endsWith('#docteur'));
  assert.ok(g['@graph'].some(n => n['@type'] === 'Person') && g['@graph'].some(n => n['@type'] === 'Physician'));
  const html2 = renderEntry({origin, lang: 'ar', e: {...(await ar), related: []}, altPaths: alt});
  assert.match(html2, /<html lang="ar-MA" dir="rtl">/);
});
test('Avec une date de relecture, reviewedBy apparaît', async () => {
  const e = (await resolveEntries()).find(x => x.slug === 'acne-adulte' && x.lang === 'fr');
  const html = renderEntry({origin, lang: 'fr', e: {...e, reviewedAt: '2026-12-20', related: []}, altPaths: null});
  assert.equal(ld(html)[0]['@graph'][0].reviewedBy['@id'], origin + '/#docteur');
  assert.doesNotMatch(html, /<link rel="alternate" hreflang/);
});
test('Les liens #conseils des guides deviennent de vrais liens', async () => {
  const e = (await resolveEntries()).find(x => x.slug === 'acne-adulte' && x.lang === 'fr');
  assert.match(e.html, /href="\/conseils\/cicatrices-acne\/"/); assert.doesNotMatch(e.html, /data-guide/);
});
test('Index /conseils/ et JSON-LD d’accueil valides', () => {
  assert.equal(ld(renderIndex({origin, lang: 'fr', items: [{title: 'A', description: 'd', updated: '2026-12-05', path: '/conseils/a/'}], altPaths: null}))[0]['@graph'][0]['@type'], 'CollectionPage');
<<<<<<< Updated upstream
  assert.ok(JSON.parse(homeJsonLd(origin, 'ar', {title: 't', description: 'd'}).replace(/^<script[^>]*>|<\/script>$/gi, ''))['@graph'].length >= 4);
=======
  assert.ok(JSON.parse(homeJsonLd(origin, 'ar', {title: 't', description: 'd'}).replace(/^<script[^>]*>|<\/script>$/g, ''))['@graph'].length >= 4);
>>>>>>> Stashed changes
});
test('Sitemap : hreflang et lastmod, repli sans manifeste', async () => {
  const manifest = {pages: [{alt: {fr: '/conseils/a/', ar: '/ar/conseils/a/'}, paths: {fr: '/conseils/a/', ar: '/ar/conseils/a/'}, lastmod: '2026-12-05'}]};
  const env = {SITE_URL: origin, ASSETS: {fetch: async () => Response.json(manifest)}};
  const xml = await (await sitemap({request: new Request(origin + '/sitemap.xml'), env})).text();
  assert.match(xml, /<lastmod>2026-12-05<\/lastmod>/); assert.match(xml, /hreflang="x-default" href="https:\/\/dermatologue-tanger.com\/conseils\/a\/"/);
  const fallback = await (await sitemap({request: new Request(origin + '/sitemap.xml'), env: {SITE_URL: origin, ASSETS: {fetch: async () => new Response('x')}}})).text();
  assert.match(fallback, /\/ar\//);
});

import {site} from '../shared/site-config.js';
import {onRequestGet as dynamicArticle} from '../functions/conseils/[[path]].js';
test('No unsupported medical review, GPS or editorial dates from imported draft patch',()=>{
 assert.equal(site.geo,null);assert.equal(site.homeUpdated,undefined);
 for(const e of entries){assert.equal(e.published,undefined);assert.equal(e.updated,undefined);assert.equal(e.reviewedAt,null);}
});
test('D1 moderator timestamp is not asserted as physician medical review',async()=>{
 const db={prepare(){return {bind(){return this},async first(){return {title:'Test',excerpt:'Description',body:'<script>alert(1)</script>',reviewed_at:'2026-01-01',updated_at:'2026-01-02',created_at:'2026-01-01'};}}}};
 const response=await dynamicArticle({request:new Request(origin+'/conseils/test/'),env:{SITE_URL:origin,LEGAL_READY:'true',DB:db}});const html=await response.text();assert.equal(response.status,200);assert(!html.includes('reviewedBy'));assert(html.includes('&lt;script&gt;'));assert(!html.includes('<script>alert(1)</script>'));
});
