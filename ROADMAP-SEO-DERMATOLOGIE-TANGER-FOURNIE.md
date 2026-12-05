# SEO « dermatologue Tanger » — audit, code et feuille de route

Cabinet du Dr Yassir Chaibi · dermatologue-tanger.com · base : zip `v0.5.2 COMPLET CORRECTIF SITEMAP` · 5 décembre 2026

---

## 0. Résumé

**Objectif demandé : être premier sur « dermatologue Tanger ».** Voici l'état des lieux et ce qui est réaliste.

| Constat | Détail |
|---|---|
| Le site neuf est invisible pour Google aujourd'hui | Il est sur `cms-cms.jkharchafi.workers.dev`, avec `X-Robots-Tag: noindex` volontaire. Rien n'est indexable tant que le domaine n'est pas basculé. |
| Résultats Google relevés le 5/12/2026 | Le cabinet n'apparaît pas dans les 10 premiers résultats organiques sur « dermatologue tanger », « dermatologue à tanger » et « médecin dermatologue tanger ». |
| Qui occupe la page 1 | 7 annuaires (DabaDoc, med.tn, med.ma, doctori, e-rdv, sahha, cabdivin), le CHU de Tanger et 5 à 6 sites de cabinets concurrents. |
| Le bloc Google Maps (3 fiches) | Dr Chafi 4,9 (256 avis), Dr Ameur 4,9 (110 avis), Dr Ghaleb 5,0 (42 avis). La feuille de route précédente donnait au cabinet 4,4 (115 avis) et la 9e place sur la carte ; je n'ai pas pu le revérifier. |
| Point d'appui | **DabaDoc est 2e** sur ces requêtes et cite « Dr. Yassir Chaibi » en premier dans la liste. Soigner cette fiche rapporte vite. |
| Demande | « dermatologue tanger » : environ 4 400 recherches par mois (données OpenSEO, tout le Maroc). Les variantes en arabe et les longues traînes n'ont pas de volume mesurable. |

**Ce que je peux promettre, et ce que je ne peux pas.** Aucune agence ni aucun outil ne garantit la première place. Les objectifs suivants sont réalistes si les actions ci-dessous sont faites :

- **Semaines 4 à 8** : toutes les pages du site indexées ; première place sur le nom du docteur ; apparition sur des requêtes précises (« dermatologue tanger dermoscopie », « chirurgie dermatologique tanger »).
- **Mois 3 à 6** : entrée dans les 3 premières fiches Google Maps pour « dermatologue Tanger » si les avis et la fiche progressent. C'est le levier qui génère le plus d'appels.
- **Premier résultat organique sur le terme générique** : objectif de 9 à 12 mois, car il faut passer devant des annuaires solides et des sites concurrents. Je ne le garantis pas.

**Cadre déontologique.** La feuille de route précédente (v0.4.1) s'appuie sur les articles 21, 26, 27, 28 et 57 du code de déontologie médicale : pas de « meilleur dermatologue », pas d'avant/après, pas de tarifs ni d'offres, pas de témoignages, avis de l'Ordre avant toute sollicitation d'avis. Tout ce document respecte cette ligne. Je n'ai pas relu ces articles moi-même : à confirmer avec l'Ordre (porte 2 de la roadmap).

---

## 1. Ce qui est déjà bon dans le code v0.5.2

À ne pas toucher :

- Accueil pré-rendu côté serveur (`renderToString`) : le texte est dans le HTML, pas seulement dans le JavaScript.
- Canonical, hreflang FR/AR/x-default, JSON-LD (WebSite, WebPage, Physician, Person) générés depuis une seule source (`shared/site-config.js`).
- Sitemap dynamique avec hreflang, 301 `/articles/` vers `/conseils/`, noindex sur workers.dev, `robots.txt` correct.
- 12 guides en pages réelles (`/conseils/<slug>/`, FR et AR).
- Garde-fous : `npm run seo:check`, 48 tests, aucune relecture médicale affirmée sans date.

## 2. Les cinq écarts qui freinent le classement

| # | Écart | Pourquoi ça pèse | Correctif |
|---|---|---|---|
| 1 | Le mot-clé « Dermatologue à Tanger » n'est pas dans le H1 visible (il était dans un `span` pour lecteurs d'écran) | Google lit le H1 comme signal principal de la page | Patch §3.2 |
| 2 | Cinq pages de l'ancien site restent en brouillon : docteur, contact, dermatologie médicale, chirurgie dermatologique, médecine esthétique | Sans page dédiée, impossible de se positionner sur « chirurgie dermatologique tanger » ou « médecine esthétique tanger » | Patch §3.3 (10 textes FR + AR fournis) |
| 3 | La navigation et la recherche interne utilisent des ancres `#dermatologie`, `#esthetique` | Une ancre ne crée pas de page ; aucun lien interne vers des pages de service | Patch §3.4 |
| 4 | Pas d'image de partage sur l'accueil (`og:image`), `twitter:card` = summary | Aperçus pauvres sur WhatsApp, Facebook, Instagram | Patch §3.2 |
| 5 | JSON-LD sans zone desservie, sans services, sans `sameAs` (liste vide) | Moins de signaux d'entité pour Google et pour les assistants IA | Patch §3.5 + §4.1 |

Autres points relevés, non corrigés par le patch :

- **Incohérence formulaire.** Le zip a `BOOKING_ENABLED=true` ; le site en ligne affiche encore « le formulaire est une démonstration ». À aligner avant la bascule (texte de la FAQ et `wrangler.jsonc`).
- **Vidéothèque et « Témoignages ».** La vidéothèque est une démo sans fichiers vidéo et la catégorie « Témoignages » apparaît dans le code (`categories` de `main.jsx`). À retirer avant la bascule (art. 26 selon la roadmap précédente).
- **Lien `/admin/`** visible dans l'en-tête (`doctor-access`) : à retirer de la version publique.
- **LCP mobile** mesuré à 3,1 s par la roadmap précédente : voir son §5.6 (photo en `srcset`).

---

## 3. Patch v0.5.3 (testé)

Fichier fourni : `cms-seo-v053-patch.zip` (18 fichiers). Il a été appliqué sur une copie du zip v0.5.2 : `npm test` 48/48, `npm run build` OK, `npm run seo:check` « ✓ Aucun problème bloquant », JSON-LD valide sur l'accueil et les nouvelles pages. Le sitemap passe de 16 à 26 adresses.

### 3.1 Installation

```bash
# à la racine du dépôt cms (même niveau que package.json)
unzip -o cms-seo-v053-patch.zip
npm ci
npm test
npm run build
npm run seo:check          # attendu : ✓ Aucun problème bloquant
git add -A && git commit -m "SEO v0.5.3: H1, pages de service, JSON-LD enrichi, og:image"
npx wrangler deploy
```

Attention : le zip remplace `src/main.jsx`, `src/main-ar.jsx`, `shared/seo-layout.js`, `shared/site-config.js` et `content/registry.mjs` en entier. Si ces fichiers ont changé dans votre dépôt depuis la v0.5.2, comparez avant d'écraser. Supprimez aussi `functions/articles/[[path]].js` s'il existe encore (voir CORRECTIF-v052.md).

### 3.2 Accueil : H1, title, description, image de partage

`src/main.jsx` — le mot-clé passe dans le H1 visible, le slogan devient sous-titre :

```jsx
<h1>Dermatologue à Tanger,<br/><em>Dr Yassir Chaibi.</em></h1>
<p className="hero-subtitle">Votre peau. Notre attention.</p>
```

`src/main-ar.jsx` :

```jsx
<h1>طبيب الأمراض الجلدية بطنجة،<br/><em>الدكتور ياسر الشعيبي.</em></h1>
<p className="hero-subtitle">بشرتك تستحقّ اهتمامنا.</p>
```

`seo/head-fr.html` (title 51 caractères, description 158) :

```html
<title>Dermatologue à Tanger | Cabinet du Dr Yassir Chaibi</title>
<meta name="description" content="Cabinet du Dr Yassir Chaibi, dermatologue à Tanger : peau, cheveux, ongles, grains de beauté (dermoscopie), chirurgie et médecine esthétique. Sur rendez-vous."/>
<meta property="og:site_name" content="Dr Yassir Chaibi"/>
<meta property="og:image" content="https://dermatologue-tanger.com/img/doctor.webp"/>
<meta property="og:image:width" content="1200"/><meta property="og:image:height" content="900"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:image" content="https://dermatologue-tanger.com/img/doctor.webp"/>
```

`seo/head-ar.html` (title 36, description 135) :

```html
<title>طبيب جلد طنجة | الدكتور ياسر الشعيبي</title>
<meta name="description" content="عيادة الدكتور ياسر الشعيبي، طبيب الأمراض الجلدية بطنجة: الجلد والشعر والأظافر وفحص الشامات والجراحة الجلدية والطب التجميلي. بموعد مسبق."/>
```

Choix des mots : « طبيب جلد طنجة » est la formulation exacte de la requête arabe mesurée ; « طبيب الأمراض الجلدية » reste dans le H1 et la description pour la variante formelle.

### 3.3 Les cinq pages de service (FR + AR)

Chaque page a un titre qui contient le mot-clé et la ville, un texte court, des liens vers les guides existants, un bloc d'urgence ou d'avertissement, et le JSON-LD du gabarit (`MedicalWebPage`, `ProfilePage`, `ContactPage`). Les 10 fichiers sont dans `content/pages/` (zip). Extrait de `dermatologie-medicale-tanger.fr.html` :

```html
<p class="lead">La dermatologie médicale prend en charge les maladies de la peau, des cheveux, des ongles et des muqueuses, chez l’enfant comme chez l’adulte. Au cabinet du Dr Yassir Chaibi à Tanger, tout commence par une consultation.</p>
<h2>Motifs de consultation fréquents</h2>
<ul>
<li>Acné, rosacée et cicatrices d’acné — <a href="/conseils/acne-adulte/">en savoir plus</a>.</li>
<li>Eczéma, psoriasis, démangeaisons.</li>
<li>Chute de cheveux, pellicules, plaques sur le cuir chevelu — <a href="/conseils/chute-de-cheveux/">en savoir plus</a>.</li>
<li>Taches brunes, mélasma, vitiligo — <a href="/conseils/taches-pigmentaires/">en savoir plus</a>.</li>
<li>Grains de beauté à surveiller : examen par dermoscopie.</li>
<li>Verrues, mycoses, zona, herpès et autres infections de la peau et des ongles.</li>
</ul>
```

Déclaration dans `content/registry.mjs` (titres ≤ 60 caractères une fois le suffixe « | Dr Yassir Chaibi, Tanger » ajouté par le gabarit ; descriptions entre 70 et 160) :

```js
...[
  ['docteur', 'ProfilePage',
    {title: 'Votre dermatologue à Tanger', description: 'Présentation du Dr Yassir Chaibi, dermatologue à Tanger : domaines de consultation, langues parlées, adresse et horaires du cabinet.'},
    {title: 'طبيب الجلد بطنجة', description: 'تعريف بالدكتور ياسر الشعيبي، طبيب الأمراض الجلدية بطنجة: مجالات الاستشارة واللغات وعنوان العيادة وأوقات العمل.'}],
  ['contact', 'ContactPage', /* … */],
  ['dermatologie-medicale-tanger', 'MedicalWebPage', /* … */],
  ['chirurgie-dermatologique-tanger', 'MedicalWebPage', /* … */],
  ['medecine-esthetique-tanger', 'MedicalWebPage', /* … */]
].map(([slug, schemaType, fr, ar]) => ({kind: 'page', slug, langs: ['fr', 'ar'], schemaType,
  status: 'published', published: undefined, updated: undefined, reviewedAt: null, sources: [], related: [], fr, ar}))
```

Dates volontairement vides : le test du projet (`seo.test.mjs`) refuse toute date éditoriale non validée. Remplissez `published`, `updated` et `reviewedAt` avec les vraies dates le jour où le docteur valide chaque page.

**À faire valider par le docteur avant la bascule**, car ce sont des textes médicaux publiés sous son nom :

1. Les 10 textes (je n'ai rien inventé : ils reprennent les services déjà affichés sur le site actuel).
2. Pour `/docteur/` : diplômes, faculté, années, numéro d'inscription à l'Ordre. Le fichier contient un commentaire HTML qui indique où les ajouter ; renseignez aussi `doctor.alumniOf` dans `shared/site-config.js`.
3. Les versions arabes : je les ai rédigées en arabe standard simple ; un locuteur natif doit les relire.
4. `/medecine-esthetique-tanger/` : si le cabinet pratique des gestes précis (injections, laser), le docteur les nomme, sans promesse de résultat, sans photos avant/après, sans tarif.

### 3.4 Liens internes depuis l'accueil

Après la section « Une attention particulière » (FR, dans `src/main.jsx`) :

```jsx
<p className="all-guides">
  <a className="underlink" href="/dermatologie-medicale-tanger/">Dermatologie médicale</a> ·
  <a className="underlink" href="/chirurgie-dermatologique-tanger/">Chirurgie dermatologique</a> ·
  <a className="underlink" href="/medecine-esthetique-tanger/">Médecine esthétique</a> ·
  <a className="underlink" href="/docteur/">Le docteur</a> ·
  <a className="underlink" href="/contact/">Contact</a>
</p>
```

Même bloc en arabe dans `src/main-ar.jsx` avec le préfixe `/ar/`. `seo:check` signale tout lien cassé : il s'en sert pour vérifier que les pages existent.

Restent à faire à la main (design de l'en-tête, non touché) : remplacer les ancres de `SiteHeader.jsx` (`#dermatologie`, `#esthetique`) par ces vraies pages dans `links` et `searchItems`, et retirer `doctor-access`.

### 3.5 JSON-LD enrichi (`shared/seo-layout.js`, fonction `entityNodes`)

Ajouts au nœud `Physician` : logo, zone desservie, langues, services. Au nœud `Person` : spécialité et domaines de connaissance.

```js
logo: origin + '/img/doctor.webp',
areaServed: site.areaServed.map(name => ({'@type': 'City', name})),
knowsLanguage: ['fr', 'ar'],
availableService: [
  {'@type': 'MedicalProcedure', name: L === 'ar' ? 'فحص الشامات بالمنظار الجلدي' : 'Dermoscopie des grains de beauté'},
  {'@type': 'MedicalTherapy',   name: L === 'ar' ? 'استشارة في طب الجلد' : 'Consultation de dermatologie médicale'},
  {'@type': 'MedicalProcedure', name: L === 'ar' ? 'الجراحة الجلدية' : 'Chirurgie dermatologique'}
]
// nœud Person :
knowsAbout: ['Dermatology', 'Dermoscopy', 'Dermatologic surgery'],
medicalSpecialty: 'https://schema.org/Dermatology',
```

`shared/site-config.js` : j'ai ajouté `areaServed: ['Tanger', 'Tétouan', 'Asilah']`. **Retirez Tétouan et Asilah si le cabinet ne les dessert pas réellement** : ne déclarez que ce qui est vrai.

Je n'ai pas ajouté de balisage FAQPage (la roadmap précédente indique que Google ne l'affiche plus), de `priceRange` (art. 26), ni de `aggregateRating` (note d'avis publiée par le cabinet : risque de pénalité Google et problème déontologique).

---

## 4. Code et actions supplémentaires

### 4.1 `sameAs` : relier le site à ses profils réels

Dans `shared/site-config.js`, uniquement avec les URL qui existent :

```js
sameAs: [
  'https://www.google.com/maps/place/…',          // fiche Google réelle du cabinet
  'https://www.dabadoc.com/…',                    // profil DabaDoc du Dr Chaibi
  'https://www.facebook.com/…',
  'https://www.instagram.com/…'
],
```

C'est le lien qui permet à Google et aux assistants IA de reconnaître que le site, la fiche Maps et DabaDoc désignent le même cabinet.

### 4.2 IndexNow (Bing et moteurs compatibles)

Fichier fourni : `scripts/indexnow.mjs` (syntaxe vérifiée, non exécuté : il envoie des URL à un service externe). Google n'utilise pas IndexNow ; pour Google, voir §4.3.

```bash
# 1. clé : 8 à 128 caractères a-z0-9-  ; créer public/<clé>.txt contenant uniquement la clé ; déployer
# 2. après chaque ajout de page ou d'article :
INDEXNOW_KEY=<clé> SITE_URL=https://dermatologue-tanger.com node scripts/indexnow.mjs
```

### 4.3 Google Search Console (le jour de la bascule)

1. Ajouter la propriété « Domaine » `dermatologue-tanger.com` (validation DNS dans Cloudflare).
2. Soumettre `https://dermatologue-tanger.com/sitemap.xml`.
3. Inspection d'URL puis « Demander une indexation » pour : `/`, `/ar/`, `/docteur/`, `/contact/` et les 3 pages de service. Quelques URL par jour, pas toutes d'un coup.
4. Surveiller : Pages (indexées / exclues) et Performance (requêtes contenant « tanger »).

### 4.4 Fiche Google Business Profile : le levier le plus rapide

Le bloc Maps domine les résultats « dermatologue tanger ». Actions, par ordre de priorité :

| Action | Détail |
|---|---|
| Catégorie principale | « Dermatologue ». Catégories secondaires uniquement si elles correspondent à la pratique réelle. |
| Nom | Nom exact du cabinet, sans mot-clé ajouté (« Dermatologue Tanger Pas Cher » est refusé par Google et contraire à la déontologie). |
| Site web | `https://dermatologue-tanger.com/` avec `?utm_source=google&utm_medium=organic&utm_campaign=fiche`. |
| Services | Lister les services réels : consultation de dermatologie, dermoscopie, chirurgie dermatologique, etc. Sans prix. |
| Horaires | Lun–ven 9h–12h et 13h–17h ; samedi 10h–13h30 ; dimanche fermé. Mettre à jour les jours fériés. |
| Photos | Façade, accès, salle d'attente, cabinet. Sans patients. Une photo du docteur validée par lui. |
| Numéros | Fixe `05 39 32 04 07` en principal. Le WhatsApp `06 39 32 04 07` est un numéro distinct : ne pas le mélanger. |
| Questions-réponses | Y publier les réponses de la FAQ (langues, enfants, première consultation). |
| Réponses aux avis | Répondre à tous, de façon neutre, sans divulguer d'information médicale. |
| Avis | Voir §4.5. |

### 4.5 Avis Google

Les trois fiches devant le cabinet ont 42 à 256 avis. L'écart d'avis est la principale raison de leur avance sur la carte, mais la sollicitation d'avis est sensible en déontologie médicale. Marche à suivre :

1. Obtenir d'abord l'avis écrit de l'Ordre sur la sollicitation d'avis (porte 2).
2. Si c'est autorisé, un message neutre à la remise du compte rendu, jamais d'incitation ni de contrepartie, jamais de demande de bonne note :

> « Si vous le souhaitez, vous pouvez partager votre expérience du cabinet sur Google. Votre avis est libre. Merci. »

3. Ne jamais supprimer ni contester un avis négatif sans motif réel (diffamation, hors sujet).

### 4.6 Annuaires : cohérence NAP

DabaDoc est déjà 2e sur la requête principale ; med.ma, doctori, med.tn, sahha, cabdivin, e-rdv listent aussi des dermatologues de Tanger. Pour chaque fiche du Dr Chaibi : même nom, même adresse (`39, avenue Prince Moulay Abdellah, 90000 Tanger`), même fixe, horaires identiques, lien vers `https://dermatologue-tanger.com/`, texte de présentation reprenant les services réels. Sur DabaDoc, vérifier que le titre de la fiche mentionne « dermatologue » et « Tanger ». Toute différence d'adresse ou de numéro entre fiches nuit au classement local.

### 4.7 Mesure des appels et rendez-vous

Sans mesure, impossible de savoir si le SEO apporte des patients.

- Liens téléphone et WhatsApp : conserver `tel:` et `wa.me/` ; ajouter des UTM sur les liens de la fiche Google et des réseaux sociaux.
- Cloudflare Web Analytics (sans cookie, pas de bandeau à ajouter) pour les visites ; Search Console pour les requêtes.
- Dans la fiche Google : consulter chaque mois « Appels » et « Itinéraires », ce sont les mesures les plus fiables pour un cabinet.

### 4.8 Vérifications après déploiement

```bash
D=https://dermatologue-tanger.com
curl -sI $D/ | grep -iE "^HTTP|x-robots-tag"                       # 200, aucun X-Robots-Tag
curl -s $D/robots.txt
curl -s $D/sitemap.xml | grep -c "<loc>"                           # attendu : 26 ou plus
for p in "" docteur/ contact/ dermatologie-medicale-tanger/ chirurgie-dermatologique-tanger/ medecine-esthetique-tanger/ ar/ ar/docteur/ ar/contact/; do
  printf "%s %s\n" "$(curl -s -o /dev/null -w '%{http_code}' $D/$p)" "$D/$p"; done
curl -s $D/ | grep -o '<h1[^>]*>.*</h1>' | head -1                  # doit contenir « Dermatologue à Tanger »
curl -s $D/ | grep -o '<title>[^<]*'                               # Dermatologue à Tanger | Cabinet du Dr Yassir Chaibi
curl -s $D/ | grep -c 'application/ld+json'                        # 1
```

Validation JSON-LD : https://validator.schema.org sur l'accueil et sur `/docteur/`. Test d'aperçu de partage : coller l'URL dans WhatsApp et vérifier l'image.

---

## 5. Contenu : requêtes à cibler

Le volume de recherche mesurable est concentré sur « dermatologue tanger » (≈ 4 400/mois). Le reste se joue sur des requêtes précises et locales, souvent sous le seuil de mesure des outils, mais qui amènent des patients qualifiés. Chaque page ou article cible **une** requête principale :

| Page | Requête principale | Statut |
|---|---|---|
| `/` | dermatologue tanger | Patch §3.2 |
| `/ar/` | طبيب جلد طنجة | Patch §3.2 |
| `/dermatologie-medicale-tanger/` | dermatologie tanger | Patch §3.3 |
| `/chirurgie-dermatologique-tanger/` | chirurgie dermatologique tanger | Patch §3.3 |
| `/medecine-esthetique-tanger/` | médecine esthétique tanger | Patch §3.3 |
| `/docteur/` | Dr Yassir Chaibi dermatologue | Patch §3.3 |
| `/conseils/grains-de-beaute/` | grain de beauté dermatologue tanger | Brouillon FR + AR présent, à faire relire |
| Nouveaux guides | eczéma du nourrisson, psoriasis, mycose des ongles, urticaire, mélasma | Calendrier de la roadmap v0.4.1 §3.6 |

Règles pour chaque texte : question de patient en titre, réponse courte au début, signes qui doivent faire consulter, déroulement de la consultation, sources médicales citées, validation du docteur datée. Un article par mois est préférable à quatre articles non relus.

**Évitez** : des pages « dermatologue + quartier » en doublon (Google les traite comme du contenu dupliqué), du texte copié des annuaires, des promesses de résultat.

---

## 6. Feuille de route sur 90 jours

| Semaine | Actions | Qui | Résultat attendu |
|---|---|---|---|
| **S1** (7–13 déc.) | Appliquer le patch ; build et tests ; déployer sur workers.dev (noindex reste actif). Demander l'avis écrit de l'Ordre sur nom de domaine, avis en ligne et pages de service. Compléter la fiche DabaDoc (§4.6). | Développeur, docteur | Site v0.5.3 en préproduction ; courrier à l'Ordre parti |
| **S2** | Le docteur relit et valide les 10 textes (§3.3), fournit diplômes et numéro d'Ordre. Remplir `sameAs`, `areaServed`. Retirer vidéothèque démo, « Témoignages » et lien `/admin/`. Remplacer les ancres de `SiteHeader.jsx`. Corriger le texte « démonstration » de la FAQ. | Docteur, développeur | **Porte 1** : pages validées, formulaire testé |
| **S3** | Fiche Google Business Profile : catégories, services, horaires, photos, Q&R (§4.4). Ouvrir Search Console et Bing Webmaster. Performances : photo en `srcset` (roadmap v0.4.1 §5.6). | Agence, développeur | Fiche complète ; LCP mobile ≤ 2,5 s |
| **S4** | **Bascule du domaine** (procédure : roadmap v0.4.1 §7). `SEO_STRICT=1 npm run build` avant. Vérifications §4.8. Sitemap dans Search Console, inspection d'URL des pages clés, IndexNow. | Développeur + agence | Site indexable ; relevé de départ |
| **S5–S6** | Surveiller l'indexation (Search Console → Pages). Corriger toute page exclue. Relevé de position Maps et Google, noter dans le tableau §7. | Agence | Pages principales indexées |
| **S7–S8** | Publier le guide « grains de beauté » validé, puis un guide par mois. Premier bilan : requêtes, impressions, appels de la fiche. | Docteur + agence | 1 à 2 nouveaux guides |
| **S9–S10** | Selon l'avis de l'Ordre : démarche d'avis Google (§4.5) et décision sur le nom de domaine. Mise à jour des annuaires secondaires. | Docteur | **Porte 2** : avis de l'Ordre reçu |
| **S11–S13** | Bilan à 90 jours : positions, clics, appels, itinéraires. Décider des priorités du trimestre suivant. | Agence + docteur | Rapport de 90 jours |

---

## 7. Suivi mensuel

Relevé à faire le même jour chaque mois, depuis le même appareil, en navigation privée, localisation Tanger.

| Mesure | Départ (5/12/2026) | Objectif 90 jours | Où |
|---|---|---|---|
| Pages indexées | site neuf non indexé | toutes les adresses du sitemap (26+) | Search Console → Pages |
| « dermatologue tanger » : position organique | hors top 10 | top 20 | Search Console / relevé manuel |
| Recherche du nom « Dr Yassir Chaibi » | à relever | 1re position | Search Console |
| Position dans le bloc Maps | 9e (donnée précédente, à revérifier) | top 5 | relevé manuel |
| Avis Google | 4,4 / 115 (donnée précédente, à revérifier) | selon avis de l'Ordre | fiche Google |
| Appels et itinéraires de la fiche | à relever | courbe de référence puis hausse | fiche Google → Performances |
| Clics et impressions | 0 | courbe de référence | Search Console → Performance |
| LCP mobile accueil | 3,1 s | ≤ 2,5 s | PageSpeed Insights |

Colonnes du tableau de relevé : `date, requête, appareil, position Maps, position organique, URL du cabinet affichée, remarque`.

---

## 8. Limites et points à vérifier

- **Données de position** : relevées via OpenSEO le 5/12/2026, sans localisation précise à Tanger ; la carte Google varie selon l'endroit et l'appareil. À confirmer par un relevé manuel sur place.
- **Volumes** : l'outil indique « dermatologue tanger » à 4 400 recherches mensuelles au niveau national et un score de difficulté de 0, ce qui est peu plausible tel quel. Lisez ce score avec prudence : la concurrence réelle sur la page de résultats est forte (annuaires et fiches Maps).
- **Aucune action distante** : je n'ai rien déployé, publié ni envoyé. Le patch est testé en local sur une copie.
- **Textes médicaux** : rédigés à partir des services déjà publiés sur le site ; à valider par le docteur avant publication. Les versions arabes demandent une relecture native.
- **Pages publiées sans date** : choix volontaire (règle du projet) ; renseigner les vraies dates après validation.
- **Domaine** : la question du nom `dermatologue-tanger.com` au regard de l'article 27 dépend de l'avis de l'Ordre, comme dans la roadmap v0.4.1. Je ne l'ai pas tranchée.
- **Résultats** : aucune garantie de première place ; les objectifs du §0 sont des estimations conditionnées à l'exécution du plan.
