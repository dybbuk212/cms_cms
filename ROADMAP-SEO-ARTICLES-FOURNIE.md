# Feuille de route SEO + articles — dermatologue-tanger.com (CMS v0.4.1)

Date : 5 décembre 2026. Base : les deux rapports, le guide du cabinet et le code du zip `cms_cms-main`.
Le patch qui accompagne ce document a été appliqué sur une copie du dépôt : `npm test` (46 tests), `npm run build` et `npm run seo:check` passent.

---

## 0. Ce que le patch change déjà

| Problème relevé dans l'audit | Correction dans le patch | Fichier |
|---|---|---|
| Les 12 guides sont dans une fenêtre modale, sans URL | Une page pré-rendue par guide : `/conseils/<slug>/` et `/ar/conseils/<slug>/`, texte dans le HTML | `scripts/build-content.mjs`, `shared/seo-layout.js` |
| Cartes de guides = boutons | Cartes = vrais liens + lien « Tous les conseils » | `src/main.jsx`, `src/main-ar.jsx` |
| Aucun noindex sur workers.dev | `X-Robots-Tag: noindex, nofollow` si le nom d'hôte finit par `.workers.dev` | `worker/index.js` |
| Deux bases d'URL (build vs Worker) | Le build lit `SITE_URL` dans l'environnement, sinon dans `wrangler.jsonc` : une seule valeur à changer le jour J | `scripts/build.mjs` |
| Sitemap : 2 pages, sans hreflang ni lastmod | Sitemap avec `hreflang` fr-MA / ar-MA / x-default et `lastmod`, alimenté par le build + la table D1 | `functions/sitemap.xml.js` |
| `/articles/` ≠ `/conseils/` | 301 `/articles/…` → `/conseils/…` (jamais vers l'accueil) | `worker/index.js` |
| Articles D1 : gabarit minimal, `no-store` | Même gabarit que les pages statiques, cache de périphérie, hreflang seulement si la paire existe | `functions/conseils/[[path]].js` |
| JSON-LD sans geo, image, Person | Graphe unique : WebSite, WebPage, Physician (geo, image, horaires), Person ; `sameAs` ajouté dès qu'il est renseigné | `shared/site-config.js` |
| Canoniques légales en `.html` | Canonical et hreflang sans `.html`, qui suivent `SITE_URL` | `public/*.html`, `scripts/build.mjs` |
| Aucun test SEO | `tests/seo.test.mjs` (9 tests) + 2 tests Worker + `npm run seo:check` sur `dist/` | `tests/`, `scripts/seo-check.mjs` |

Ce que le patch ne fait pas, et qui reste à votre charge : les 5 pages de l'ancien site (section 4), le H1 visible (section 5.3), le retrait du lien `/admin/`, de la rubrique « Témoignages » et de la vidéothèque de démonstration, et tout ce qui est hors code (fiche Google, Search Console, courrier à l'Ordre).

### Installer le patch

```bash
# depuis la racine du dépôt cms
unzip -o cms-seo-articles-patch.zip          # ajoute/remplace 27 fichiers
rm -r "functions/articles"                    # ancien gabarit, remplacé par functions/conseils/
npm ci
npm test                                      # 46 tests
npm run build                                 # SITE_URL lu dans wrangler.jsonc
npm run seo:check                             # doit afficher « ✓ Aucun problème bloquant »
git add -A && git commit -m "SEO: pages /conseils/, sitemap hreflang, noindex workers.dev, JSON-LD"
```

Alternative : `git apply seo-articles.patch`.

Aucune migration D1 : ne rien rejouer.

---

## 1. Calendrier (reprend les 5 phases et 2 portes du rapport)

| Phase | Quand | Actions | Qui | Porte |
|---|---|---|---|---|
| **Préparer** | Semaine 1 | Installer le patch + déployer sur workers.dev (noindex actif) ; Search Console + Bing Webmaster ; courrier à l'Ordre ; relevé de départ (Maps, 4 questions IA) | Développeur, agence, docteur | |
| **Construire** | Semaines 2–3 | Renseigner `sameAs` (fiche Google, Facebook, Instagram) ; 5 pages de l'ancien site (section 4) ; retrait témoignages / démo vidéo / lien admin ; relecture des 6 guides par le docteur ; H1 | Développeur, docteur | **Porte 1** : 19 URL en 200, pages légales validées, formulaire testé |
| **Basculer** | Semaine 4 | Section 7 (jour J) | Développeur + agence | |
| **Publier** | Mois 2 | 2 articles/mois (section 3) ; fiche Google et annuaires ; relevé mensuel | Agence + docteur | **Porte 2** : avis écrit de l'Ordre reçu, site stable 4 à 6 semaines |
| **Décider** | Mois 3 | Bilan ; changement de domaine seulement si l'Ordre l'exige | Agence + docteur | |

---

## 2. Principe du système d'articles

```
content/registry.mjs              ← liste des entrées (articles + pages), statut, dates, sources
content/articles/<slug>.fr.html   ← texte FR (sans <h1>)
content/articles/<slug>.ar.html   ← texte AR
        │  npm run build
        ▼
dist/conseils/<slug>/index.html           (FR)
dist/ar/conseils/<slug>/index.html        (AR)
dist/conseils/index.html + ar            (listes)
dist/seo-manifest.json                    → lu par /sitemap.xml
```

Les 6 guides existants viennent toujours de `src/patient-articles.js` (liens `#conseils` convertis en vrais liens, `<h3>` remontés en `<h2>`). Les nouveaux articles vivent dans `content/articles/`. Les articles saisis dans l'administration (D1) sont servis par le Worker sous la même URL et le même gabarit.

**Garde-fous au build (`validateEntries`)**

- Erreur bloquante : slug invalide ou en double ; titre absent ; description hors 70–160 caractères ; version FR sans AR (ou l'inverse) pour un article bilingue.
- Avertissement (erreur avec `SEO_STRICT=1`) : titre > 70 caractères ; aucune date de relecture du docteur ; aucune source médicale ; lien « related » vers un article non publié.
- `reviewedBy` / `lastReviewed` n'apparaissent dans le JSON-LD que si `reviewedAt` est renseigné. Rien n'affirme une relecture qui n'a pas eu lieu (c'est la réserve du rapport sur « aucune validation médicale revendiquée »).

**Le jour de la bascule, lancez `SEO_STRICT=1 npm run build`** : il refuse de publier un article sans relecture ni source.

---

## 3. Ajouter un article, pas à pas

### 3.1 Écrire le texte

Copier le modèle :

```bash
cp content/articles/_template.fr.html content/articles/eczema-nourrisson.fr.html
cp content/articles/_template.fr.html content/articles/eczema-nourrisson.ar.html   # puis traduire
```

Structure imposée par le guide : question de patient en titre, réponse courte au début (`<p class="lead">`), signes qui doivent faire consulter, déroulement de la consultation, encadré « À retenir ». Pas de `<h1>` (le titre vient du registre), des `<h2>` pour les sections.

Règles de déontologie à appliquer à chaque texte (arts. 21, 26, 28 et 57 du rapport) : information générale, aucune promesse de résultat, pas de « meilleur dermatologue », pas d'avant/après, pas de tarif ni d'offre, aucun témoignage.

### 3.2 Déclarer l'article

Dans `content/registry.mjs`, ajouter à la liste `entries` :

```js
{kind: 'article', slug: 'eczema-nourrisson', status: 'draft',
 published: '2027-01-12', updated: '2027-01-12', reviewedAt: null, sources: [],
 langs: ['fr', 'ar'], related: ['preparer-rendez-vous-dermatologue', 'acne-adulte'],
 fr: {title: 'Eczéma du nourrisson : quand consulter ?', category: 'Enfants',
      description: 'Signes de l’eczéma chez le nourrisson, situations qui doivent faire consulter et déroulement de la consultation chez le dermatologue à Tanger.'},
 ar: {title: 'إكزيما الرضيع: متى تجب الاستشارة؟', category: 'الأطفال',
      description: '…entre 70 et 160 caractères…'}},
```

`status: 'draft'` : l'article est ignoré par le build, le sitemap et les listes. Le brouillon `grains-de-beaute` (FR + AR) est déjà dans le dépôt comme exemple complet.

### 3.3 Publier après la relecture du docteur

```js
status: 'published',
reviewedAt: '2027-01-20',                 // date réelle de validation par le docteur
updated: '2027-01-20',
sources: [
  {name: 'Intitulé exact de la source médicale', url: 'https://…'}   // pages précises, fournies ou validées par le docteur
],
```

### 3.4 Contrôler et déployer

```bash
npm test && npm run build && npm run seo:check
SEO_STRICT=1 npm run build        # avant la bascule et pour les articles « définitifs »
npx wrangler deploy
```

`seo:check` contrôle sur `dist/` : title, description, canonical absolu, un seul `h1`, `lang`, JSON-LD valide, `alt` des images, liens internes, hreflang réciproque, adresses du sitemap, `robots.txt`.

### 3.5 Après la mise en ligne (10 minutes)

1. Search Console : « Inspection de l'URL » → « Demander une indexation » (une URL à la fois, usage modéré).
2. Bing Webmaster : soumettre le sitemap (une fois), l'URL ensuite si besoin.
3. Facebook / Instagram : une publication éducative avec lien et UTM : `?utm_source=facebook&utm_medium=social&utm_campaign=conseils-<slug>`.
4. Ajouter l'article dans `related` de 2 articles proches (maillage), puis redéployer.

### 3.6 Calendrier éditorial (guide, 3 mois) + sujets déjà prêts

| Quand | Slug | Titre FR | Statut | Remarque |
|---|---|---|---|---|
| Semaines 2–3 | `acne-adulte`, `chute-de-cheveux`, `taches-pigmentaires`, `protection-solaire`, `cicatrices-acne`, `preparer-rendez-vous-dermatologue` | 6 guides existants | Texte prêt, relecture du docteur à faire | Mêmes slugs que l'ancien site pour les 5 premiers |
| Mois 1 | `grains-de-beaute` | Grains de beauté : quels changements surveiller ? | Brouillon FR + AR fourni | Traduction arabe à faire relire par un locuteur natif |
| Mois 1 | `eczema-nourrisson` | Eczéma du nourrisson : quand consulter ? | À écrire | Signes d'alerte : fièvre, suintement, zones infectées |
| Mois 2 | `psoriasis-poussees` | Psoriasis : comprendre les poussées | À écrire | |
| Mois 2 | `mycose-des-ongles` | Mycose des ongles : pourquoi un diagnostic ? | À écrire | Expliquer pourquoi un prélèvement précède le traitement |
| Mois 3 | `urticaire` | Urticaire : aiguë ou chronique ? | À écrire | |
| Mois 3 | `melasma-soleil` | Mélasma et soleil : prévenir les récidives | À écrire | Différencier de `taches-pigmentaires` (déjà sur le mélasma) et lier les deux, sinon les deux pages se concurrencent |

Les textes médicaux doivent être écrits ou validés par le docteur. Le brouillon `grains-de-beaute` ne contient que des repères généraux (règle ABCDE) et n'est pas validé.

---

## 4. Les 5 pages de l'ancien site à reprendre (19 URL)

Le même mécanisme gère les pages : entrées `kind: 'page'` déjà présentes dans `content/registry.mjs`, en `status: 'draft'` :

| URL | Langues | Type JSON-LD |
|---|---|---|
| `/docteur/` | FR | `ProfilePage` (rattachée à la fiche Person) |
| `/contact/`, `/ar/contact/` | FR, AR | `ContactPage` |
| `/dermatologie-medicale-tanger/` + `/ar/…` | FR, AR | `MedicalWebPage` |
| `/chirurgie-dermatologique-tanger/` + `/ar/…` | FR, AR | `MedicalWebPage` |
| `/medecine-esthetique-tanger/` + `/ar/…` | FR, AR | `MedicalWebPage` |

Pour chacune :

```bash
# 1. copier le texte de l'ancien site (titres, description, images), sans <h1>
nano content/pages/docteur.fr.html
```

```js
// 2. dans content/registry.mjs, compléter l'entrée puis passer en 'published'
{kind: 'page', slug: 'docteur', langs: ['fr'], schemaType: 'ProfilePage', status: 'published',
 published: '2026-12-05', updated: '2027-01-05', reviewedAt: null, sources: [], related: [],
 fr: {title: 'Dr Yassir Chaibi, dermatologue à Tanger', description: 'Parcours, diplômes, langues parlées et spécialités du Dr Yassir Chaibi, dermatologue à Tanger. Rendez-vous au 05 39 32 04 07.'}}
```

Ne publier le diplôme, les établissements et le numéro d'ordre qu'avec les pièces du docteur (art. 28 les admet). Les renseigner aussi dans `shared/site-config.js` (`doctor.alumniOf`) pour qu'ils passent dans le JSON-LD.

Vérifier ensuite chacune des 19 adresses de l'ancien sitemap (script de la section 7). Les adresses de l'ancien site qui ne restent pas (`/videos/` si vous retirez la vidéothèque) : 301 vers la page équivalente, pas vers l'accueil :

```js
// worker/index.js, avant le routage par défaut
const GONE = {'/videos/': '/conseils/'};
if (GONE[path]) return Response.redirect(requestUrl.origin + GONE[path], 301);
```

---

## 5. SEO technique : ce qui reste, avec le code

### 5.1 Compléter l'identité (JSON-LD) — `shared/site-config.js`

```js
sameAs: [
  'https://www.google.com/maps/place/…',     // fiche Google réelle
  'https://www.facebook.com/…',
  'https://www.instagram.com/…'
],
doctor: { …, alumniOf: ['Faculté de médecine de …'] },   // uniquement ce que le docteur fournit
```

Vérifier les coordonnées `35.778792, -5.809622` sur Google Maps (le guide les donne « à vérifier »). Contrôle : https://validator.schema.org sur l'accueil et sur un article.

### 5.2 Calendrier des variables le jour de la bascule

Une seule valeur à changer dans `wrangler.jsonc`, puis rebuild : le build et le Worker lisent la même.

```jsonc
"vars": { "SITE_URL": "https://dermatologue-tanger.com", … }
```

Avant ce jour, `SITE_URL` reste sur workers.dev : les canonicals du préproduction pointent vers workers.dev et l'en-tête noindex protège.

### 5.3 H1 visible avec la spécialité et la ville — `src/main.jsx`

Aujourd'hui : `Votre peau. Notre attention.` avec le mot-clé dans un `span` pour lecteurs d'écran. Proposition (le slogan passe en sous-titre, à valider avec le docteur car cela change l'accroche) :

```jsx
<h1>Dermatologue à Tanger,<br/><em>Dr Yassir Chaibi.</em></h1>
<p className="hero-tagline">Votre peau. Notre attention.</p>
```

Version arabe (`src/main-ar.jsx`) : `<h1>طبيب الأمراض الجلدية بطنجة،<br/><em>الدكتور ياسر الشعيبي.</em></h1>`.

### 5.4 Retraits de conformité

```bash
grep -n "doctor-access" src/SiteHeader.jsx        # lien public /admin/ : le retirer de l'en-tête
grep -n "Témoignages\|Vidéothèque de démonstration" src/*.jsx
```

Protéger ensuite l'administration dans Cloudflare Access : applications `/admin`, `/admin/*`, `/api/admin/*` (le Worker vérifie déjà le jeton).

### 5.5 En-têtes de sécurité — `public/_headers`

HSTS : à activer dans Cloudflare (SSL/TLS → Edge Certificates), une fois le HTTPS vérifié sur le domaine. CSP : commencer en rapport seul, puis resserrer :

```
/*
  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'
```

Si une carte Google intégrée existe sur l'accueil, ajouter son domaine à `frame-src`. Le patch ne modifie pas la CSP : elle est à tester sur votre déploiement.

### 5.6 Performance (LCP mobile 3,1 s → ≤ 2,5 s)

La photo principale est importée avec `?inline` (donc embarquée dans le JavaScript). Pour la servir en `srcset` :

```bash
cd src/assets
npx @squoosh/cli --webp '{"quality":72}' --resize '{"width":600}'  doctor.webp -d ../../public/img --suffix -600
npx @squoosh/cli --webp '{"quality":72}' --resize '{"width":1200}' doctor.webp -d ../../public/img --suffix -1200
```

```jsx
<img src="/img/doctor-1200.webp"
     srcSet="/img/doctor-600.webp 600w, /img/doctor-1200.webp 1200w"
     sizes="(max-width: 700px) 100vw, 600px" width="1200" height="900"
     fetchPriority="high" alt="Dr Yassir Chaibi, dermatologue à Tanger"/>
```

À mesurer avant/après sur PageSpeed Insights (mobile, accueil FR) : les scores de laboratoire varient d'un passage à l'autre.

---

## 6. SEO local et GEO (hors code, mais à planifier)

**Fiche Google** (9e sur la carte) : catégorie principale « Dermatologue » ; aucun mot-clé dans le nom ; services réels, horaires, jours fériés ; photos du cabinet sans patients ; lien vers l'accueil avec `?utm_source=google&utm_medium=organic&utm_campaign=fiche` ; réponse type du guide aux avis. Demander l'avis de l'Ordre avant toute invitation à déposer un avis.

**Annuaires** (DabaDoc, med.ma, Doctori, Docly, Sahha, Med.tn, Cabdivin) : même nom, même adresse, même fixe `05 39 32 04 07` ; WhatsApp `06 39 32 04 07` indiqué comme tel.

**GEO** : les pages sont maintenant indexables avec le texte dans le HTML, c'est la condition de base. Vérifier que les robots ne sont pas bloqués :

```bash
for ua in "OAI-SearchBot" "Googlebot" "bingbot" "GPTBot"; do
  printf "%-14s " "$ua"; curl -s -o /dev/null -w "%{http_code}\n" -A "$ua" https://dermatologue-tanger.com/conseils/acne-adulte/
done
curl -s https://dermatologue-tanger.com/robots.txt
```

Tout doit répondre 200 ; sinon vérifier les règles de pare-feu Cloudflare et « bloquer les robots IA ». Ne pas ajouter de balisage FAQ (plus d'affichage depuis mai 2026) ni `llms.txt` (sans effet sur Google).

**Relevé mensuel des réponses IA** : le patch ne l'automatise pas. Tenir un tableau avec ces colonnes : `date, moteur, question, cabinet cité (oui/non), lien cité, informations exactes (oui/non)`, pour les 4 questions du rapport (dont « طبيب الجلد في طنجة »).

---

## 7. Jour de la bascule (procédure et tests)

```bash
# Avant : copie de l'ancien sitemap et de la liste de ses URL
curl -s https://dermatologue-tanger.com/sitemap.xml -o old-sitemap.xml
grep -o '<loc>[^<]*' old-sitemap.xml | sed 's/<loc>//' > old-urls.txt

# 1. wrangler.jsonc : SITE_URL = https://dermatologue-tanger.com (+ Turnstile + Access, voir rapport)
# 2. Build strict, tests, déploiement
SEO_STRICT=1 npm run build && npm run seo:check && npm test && npx wrangler deploy

# 3. Après ajout du Custom Domain : chaque ancienne URL doit répondre 200, ou 301 vers son équivalent
while read u; do printf "%s %s\n" "$(curl -s -o /dev/null -w '%{http_code}' "$u")" "$u"; done < old-urls.txt

# 4. Contrôles ciblés
curl -sI https://dermatologue-tanger.com/ | grep -i x-robots-tag        # ne doit rien afficher
curl -sI https://cms-cms.jkharchafi.workers.dev/ | grep -i x-robots-tag  # noindex, nofollow (avant désactivation)
curl -s https://dermatologue-tanger.com/sitemap.xml | grep -c "<loc>"    # ≥ 16
curl -sI https://dermatologue-tanger.com/articles/ | grep -iE "^HTTP|^location"   # 301 → /conseils/
```

Puis : envoyer le sitemap dans Search Console et Bing, désactiver `workers_dev` (`"workers_dev": false`), tester formulaire, téléphone, WhatsApp, et noter la date dans l'historique des changements.

Ne changer qu'un élément à la fois : le domaine ne change pas pendant cette opération (le changement de domaine est l'étape séparée du mois 3, si l'Ordre l'exige).

---

## 8. Suivi

| Mesure | Départ | Objectif proposé | Où |
|---|---|---|---|
| Pages indexées | ≥ 10 sur l'ancien site | toutes les adresses du sitemap (≈ 16 + nouveaux articles) | Search Console → Pages |
| Position Maps « dermatologue » | 9e | top 5 | relevé mensuel au même endroit |
| Avis Google | 4,4 sur 115 | ≥ 4,4, réponse à tous | fiche Google |
| Clics / impressions | à relever | courbe de référence après 4 semaines | Search Console |
| Requêtes « conseils » | — | surveiller `/conseils/*` dans Performance → Pages | Search Console |
| LCP mobile accueil | 3,1 s | ≤ 2,5 s | PageSpeed Insights |
| Citations IA | à relever mois 1 | cité sur ≥ 1 des 4 questions | relevé mensuel |
| Appels / clics WhatsApp | à mettre en place | actif dès la bascule | liens UTM + événements |

Rythme : revue des articles publiés à 4 semaines (impressions, requêtes), mise à jour de `updated` seulement quand le contenu change réellement (la date apparaît à l'écran et dans `lastmod`).

---

## 9. Réserves et points à vérifier

- **Dates de publication.** `published` et `updated` valent `2026-12-05` pour les 12 guides : c'est la date de ce travail, pas celle d'une validation médicale. À remplacer par les vraies dates. `homeUpdated` dans `shared/site-config.js` est dans le même cas.
- **Aucune relecture n'est affirmée.** Tant que `reviewedAt` est vide, le champ `reviewedBy` n'est pas publié. Les 6 guides n'ont pas de sources : le build l'indique en avertissement.
- **Brouillon `grains-de-beaute`.** Texte général, non validé ; la version arabe est une traduction à faire relire.
- **`sameAs`, diplômes, coordonnées GPS** : vides ou à vérifier ; rien n'a été inventé.
- **Pied de page et CTA des articles.** Chaque article se termine par un bloc « Prendre rendez-vous ». Si l'Ordre juge ce bloc trop commercial au regard de l'article 26, il se retire dans `shared/seo-layout.js` (classe `.cta`).
- **Version déployée.** Je n'ai pas vu votre déploiement : le formulaire (`BOOKING_ENABLED=true` dans le zip, « non activé » en ligne), le robots.txt et le sitemap actuels de workers.dev restent à contrôler après déploiement.
- **Nom de domaine.** Le patch ne règle pas la question de l'article 27 : elle dépend de l'avis écrit de l'Ordre (porte 2).
- **Pages légales.** Les descriptions de 61 à 66 caractères sont signalées en avertissement par `seo:check` ; à allonger à 70 caractères au minimum.
