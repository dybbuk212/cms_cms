# CMS Dr Chaibi — Cloudflare Workers + React

Cette archive **remplace la configuration Pages de la livraison précédente** pour fonctionner dans votre projet Workers Builds `cms-cms`. Elle contient le site FR/AR pré-rendu, le CMS, les API et le routage Worker. Node 22.12+ requis (Node 24 de vos journaux convient aussi).

## Mise à jour du dépôt — À LIRE
1. Sauvegarder vos réglages réels, notamment l’identifiant D1 et la clé publique Turnstile. Ne pas les remplacer par des marqueurs d’exemple. Conserver les secrets dans Cloudflare ; ne pas les ajouter à Git.
2. Extraire le ZIP et remplacer les fichiers du dépôt avec ceux-ci, **à la racine**, sans dossier intermédiaire. Inclure `.github`, `.gitignore` et `.dev.vars.example`.
3. Sur le Worker `cms-cms` : Build command = `npm run build` ; Deploy command = `npx wrangler deploy` ; branche = `main` ; root = racine du projet.
4. Le nom `cms-cms` dans `wrangler.jsonc` correspond à votre dernier journal. Si le nom du Worker cible est différent, aligner ce champ sur le nom exact du Worker voulu. Le nom du dépôt GitHub peut être différent.
5. Laisser les fonctions de collecte et d’envoi désactivées au premier déploiement. Le site public fonctionne sans base D1 ; le CMS reste fermé tant qu’il n’est pas configuré.

**Ne pas utiliser `wrangler pages deploy` avec cette version.** Le fichier `worker/index.js` est le point d’entrée réel : il gère les API, les articles publics, le sitemap et l’accès admin, puis sert les fichiers statiques avec le binding `ASSETS`.

## Commandes
```sh
npm ci
npm test
npm run build
npm run check:worker
npm run preview
```
`npm run dev` démarre Vite pour travailler sur le site public, pas les API. `npm run preview` démarre le Worker local après le build.

Pour déployer depuis un poste connecté à Cloudflare :
```sh
npx wrangler login
npm run deploy:full
```
Dans Workers Builds, le build est déjà exécuté : utiliser `npx wrangler deploy` comme commande de déploiement, sans reconstruire deux fois.

## Ce qui est disponible
- `/` : français ; `/ar/` : arabe RTL, même design.
- `/admin/` : espace professionnel sécurisé par JWT Cloudflare Access, refusé sans configuration valide.
- API `/api/*` exécutées par le Worker ; ce ne sont pas de simples fichiers statiques.
- `/articles/slug` et `/ar/articles/slug` : articles publiés rendus côté serveur.
- `/sitemap.xml` : sitemap dynamique, avec articles après validation.
- Pages légales FR/AR préparatoires en noindex, à compléter avant activation.

## D1 — ajout indispensable pour le CMS
Le `wrangler.jsonc` principal ne contient **aucun faux database_id**, afin de permettre le premier déploiement public. Aucune base n’est créée automatiquement. Sans DB, les demandes et API métier ne fonctionnent pas.

Créer une base ou reprendre votre base existante :
```sh
npx wrangler d1 create cabinet
```
Copier la propriété `d1_databases` de `wrangler.d1.example.jsonc` dans `wrangler.jsonc`, en remplaçant le marqueur par le **vrai** ID renvoyé par Cloudflare. Le binding doit s’appeler exactement `DB`. Si vous aviez déjà une base et des données, réutiliser son vrai nom et son ID ; ne pas créer une autre base par erreur.

Puis :
```sh
npm run db:remote
```
La migration crée les tables. Utiliser des bases séparées en staging et en production. Ne jamais importer de données réelles de patients dans GitHub. Le fichier d’exemple D1 n’est pas une configuration de déploiement autonome.

## Access et permissions
Créer une application Cloudflare Access couvrant `/admin`, `/admin/*` et `/api/admin/*` sur le domaine réellement utilisé, sans protéger tout le site patient. Les chemins doivent être couverts par l’audience attendue dans `CF_ACCESS_AUD`. Si plusieurs applications/audiences sont utilisées, adapter explicitement la validation côté serveur.

Configurer :
- `CF_ACCESS_ISSUER` : issuer HTTPS de l’équipe, `https://VOTRE-EQUIPE.cloudflareaccess.com`.
- `CF_ACCESS_AUD` : audience réelle de cette application Access.
- `CMS_ROLES_JSON` : JSON e-mail en minuscules → `doctor`, `secretary` ou `moderator`.

Un rôle par compte. Le backend vérifie la signature RS256 du JWT, l’issuer, l’audience et le rôle ; il ne se fie pas au seul en-tête d’e-mail. Les accès restent fermés sans JWT valable, même si un chemin a été oublié dans Access. Protéger les noms de domaine de prévisualisation aussi, et mettre en place une authentification renforcée appropriée. Aucun compte de test ni contournement d’authentification n’est livré.

## Articles
Le médecin crée un brouillon FR ou AR et le soumet. Le modérateur approuve, demande des corrections ou retire un article publié. Le médecin corrige puis soumet de nouveau. Le modérateur ne voit pas les demandes des patients et ne réécrit pas directement les articles.

Les deux langues d’un article sont indépendantes : pas de traduction automatique ni de fausses équivalences hreflang. Le texte est du texte simple échappé, sans HTML utilisateur exécuté.

## Rendez-vous et notifications
Le formulaire réel, désactivé par défaut, demande le nom, le téléphone international, l’e-mail facultatif, la date/période souhaitées et l’accord WhatsApp facultatif. Aucun motif médical, diagnostic, photo ou message libre n’est demandé.

Les demandes sont visibles au médecin et au secrétariat. Ils contactent le patient puis confirment, refusent ou annulent. **Ce n’est pas un agenda** : pas de disponibilité réelle ni de contrôle des chevauchements. Un horaire doit être convenu avec le patient et vérifié humainement.

E-mails via Resend au médecin ET au secrétariat, sans détails personnels : ils renvoient vers l’espace sécurisé. WhatsApp via Meta au PATIENT uniquement sur accord explicite ; aucun envoi automatique WhatsApp aux professionnels dans cette version. Les modèles sont génériques et ne doivent jamais annoncer une confirmation d’horaire.

Les envois sont tentés automatiquement après l’événement via `waitUntil`. En cas d’échec, reprise manuelle depuis le tableau, dans la limite de trois tentatives. Pas de cron de reprise, webhook de livraison ni preuve de lecture. `sent` signifie accepté par le fournisseur. Un envoi interrompu en état `processing` nécessite une investigation ; une reprise aveugle peut créer un doublon. Le retrait de l’accord WhatsApp est accessible au médecin et au secrétariat ; un envoi déjà en cours peut ne plus pouvoir être arrêté.

## Variables, Turnstile et activation
Voir `CONFIGURATION.md` pour tous les noms. Les valeurs de `vars` dans `wrangler.jsonc` sont à mettre à jour dans le dépôt ; ne pas supposer qu’une valeur contradictoire du tableau de bord sera conservée au déploiement. Les secrets sont à configurer dans Cloudflare, pas dans ce fichier.

`SITE_URL` doit correspondre à l’origine exacte utilisée pour les tests d’envoi, sans slash final. Le serveur refuse les envois d’une autre origine. Fournir aussi cette valeur au build pour les canonical/hreflang. Pour le domaine final : `https://dermatologue-tanger.com`. Ne pas basculer le domaine avant le plan de migration SEO.

Créer un widget Turnstile autorisé sur le vrai nom d’hôte. Sa clé publique est une clé, pas la chaîne `false`. Configurer les trois secrets de sécurité nécessaires (clé privée Turnstile, salt privé, secrets Access) avant les tests réels.

Interrupteurs : `LEGAL_READY=false`, `BOOKING_ENABLED=false`, `NOTIFICATIONS_ENABLED=false` au départ. Ne passer à true que lorsque les conditions et tests réels sont satisfaits. Le flag logiciel ne constitue jamais une validation juridique.

## Limites et recette obligatoire
- Administration en français ; parcours public FR/AR.
- Interface limitée aux 200 demandes/articles et 100 notifications/événements récents ; pas de recherche ou pagination avancée.
- Pas de données de santé détaillées, dossier médical, téléconsultation ou prise en charge des urgences.
- Pas de purge automatique des demandes, ni sauvegardes configurées. Faire approuver une politique de conservation, un nettoyage régulier, une procédure de suppression et des tests de restauration. `scripts/retention.sql` est une aide, pas une politique approuvée.
- Compléter l’identité juridique, l’e-mail de confidentialité, les références professionnelles, les prestataires, les lieux de traitement/transferts et les formalités applicables au Maroc, notamment CNDP. Faire relire les deux langues et confirmer le nom arabe.
- Test staging : refus utilisateur non habilité ; séparation médecin/secrétariat/modérateur ; tout le circuit article ; demande sans et avec accord WhatsApp ; modifications concurrentes ; anti-spam ; reprise d’erreur ; retrait d’accord ; confirmation d’un horaire Casablanca.
- Vérifier réellement les réceptions d’e-mails/WhatsApp avec vos comptes avant ouverture. Aucun compte externe ni modèle approuvé n’est inclus.
- Inventorier les 19 URL des anciens sitemaps du rapport fourni avant remplacement de l’ancien site, puis préparer les redirections individuelles pertinentes. Aucun score SEO 100 ni classement n’est garanti.

## Contrôles effectués sur cette archive
Build React/pré-rendu FR/AR, quinze tests ciblés et packaging Worker en mode `--dry-run` réussis. Aucun déploiement distant, aucune connexion Access réelle et aucun envoi e-mail ou WhatsApp réalisés. Voir `VALIDATION.md`.
