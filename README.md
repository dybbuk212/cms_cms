# CMS Dr Chaibi v0.2 — menu interactif, Cloudflare Workers + React

Cette archive met à jour votre Worker existant `cms-cms`, sans recréer de base ni modifier les règles d’authentification du CMS. Elle contient le site FR/AR pré-rendu, le CMS, les API et le routage Worker. Node 22.12+ requis (Node 24 de vos journaux convient aussi).

## Mise à jour du dépôt — À LIRE
1. Sauvegarder vos réglages réels, notamment l’identifiant D1 et la clé publique Turnstile. Ne pas les remplacer par des marqueurs d’exemple. Conserver les secrets dans Cloudflare ; ne pas les ajouter à Git.
2. Extraire le ZIP et remplacer les fichiers du dépôt avec ceux-ci, **à la racine**, sans dossier intermédiaire. Inclure `.github`, `.gitignore` et `.dev.vars.example`.
3. Sur le Worker `cms-cms` : Build command = `npm run build` ; Deploy command = `npx wrangler deploy` ; branche = `main` ; root = racine du projet.
4. Le nom `cms-cms` dans `wrangler.jsonc` correspond à votre dernier journal. Si le nom du Worker cible est différent, aligner ce champ sur le nom exact du Worker voulu. Le nom du dépôt GitHub peut être différent.
5. Les valeurs confirmées dans la conversation sont conservées : BOOKING_ENABLED=true, LEGAL_READY=true, NOTIFICATIONS_ENABLED=false. Ces valeurs ne constituent pas une nouvelle certification juridique ; vérifier les conditions réelles d’ouverture. Les secrets Access et Turnstile restent dans Cloudflare.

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

## D1 — base existante conservée
Cette mise à jour utilise le binding `DB` vers `dermatologue-tanger-cms`, ID `d75dbd55-5942-4fac-a77d-54d4e19da042`, tel que communiqué. **Ne pas créer une autre base, supprimer les tables ou relancer la migration initiale.** Vous avez initialisé les tables via la console ; le suivi de migration CLI n’a pas nécessairement été initialisé. Le build et le déploiement ne lancent aucune migration et n’exécutent aucun effacement.

Les fichiers SQL restent fournis à titre de référence et pour préparer de futurs environnements. Une future évolution de schéma devra utiliser une migration distincte après sauvegarde et revue. Cette livraison n’ajoute aucune colonne ni table.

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
Le formulaire réel, activé dans la configuration actuelle sous réserve des contrôles serveur et de Turnstile, demande le nom, le téléphone international, l’e-mail facultatif, la date/période souhaitées et l’accord WhatsApp facultatif. Aucun motif médical, diagnostic, photo ou message libre n’est demandé.

Les demandes sont visibles au médecin et au secrétariat. Ils contactent le patient puis confirment, refusent ou annulent. **Ce n’est pas un agenda** : pas de disponibilité réelle ni de contrôle des chevauchements. Un horaire doit être convenu avec le patient et vérifié humainement.

E-mails via Resend au médecin ET au secrétariat, sans détails personnels : ils renvoient vers l’espace sécurisé. WhatsApp via Meta au PATIENT uniquement sur accord explicite ; aucun envoi automatique WhatsApp aux professionnels dans cette version. Les modèles sont génériques et ne doivent jamais annoncer une confirmation d’horaire.

Les envois sont tentés automatiquement après l’événement via `waitUntil`. En cas d’échec, reprise manuelle depuis le tableau, dans la limite de trois tentatives. Pas de cron de reprise, webhook de livraison ni preuve de lecture. `sent` signifie accepté par le fournisseur. Un envoi interrompu en état `processing` nécessite une investigation ; une reprise aveugle peut créer un doublon. Le retrait de l’accord WhatsApp est accessible au médecin et au secrétariat ; un envoi déjà en cours peut ne plus pouvoir être arrêté.

## Variables, Turnstile et activation
Voir `CONFIGURATION.md` pour tous les noms. Les valeurs de `vars` dans `wrangler.jsonc` sont à mettre à jour dans le dépôt ; ne pas supposer qu’une valeur contradictoire du tableau de bord sera conservée au déploiement. Les secrets sont à configurer dans Cloudflare, pas dans ce fichier.

`SITE_URL` doit correspondre à l’origine exacte utilisée pour les tests d’envoi, sans slash final. Le serveur refuse les envois d’une autre origine. Fournir aussi cette valeur au build pour les canonical/hreflang. Pour le domaine final : `https://dermatologue-tanger.com`. Ne pas basculer le domaine avant le plan de migration SEO.

Créer un widget Turnstile autorisé sur le vrai nom d’hôte. Sa clé publique est une clé, pas la chaîne `false`. Configurer les trois secrets de sécurité nécessaires (clé privée Turnstile, salt privé, secrets Access) avant les tests réels.

État conservé : `LEGAL_READY=true`, `BOOKING_ENABLED=true`, `NOTIFICATIONS_ENABLED=false`. Vos confirmations précédentes sont reprises sans vérification juridique indépendante. Les notifications restent arrêtées. La clé publique Turnstile n’est pas écrasée par une chaîne vide : elle n’est pas redéfinie dans vars et keep_vars=true conserve les variables de tableau de bord non redéfinies. Les secrets restent gérés côté Cloudflare.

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
Build React/pré-rendu FR/AR, dix-huit tests ciblés et packaging Worker en mode `--dry-run` réussis. Aucun déploiement distant, aucune connexion Access réelle et aucun envoi e-mail ou WhatsApp réalisés. Voir `VALIDATION.md`.

## Nouveautés de l’interface
- Menu flottant, trois groupes, icônes SVG embarquées et rubrique active au défilement.
- Recherche locale dans les rubriques, fenêtre accessible avec fermeture Échap.
- Cloche d’informations publiques du cabinet (pas de données privées ni notifications patient exposées).
- Avatar vers le même `/admin/`, sans changement du contrôle Access.
- Sélecteur FR/AR et menu mobile, correction du débordement RTL lié au champ antispam invisible.
- Turnstile : chargeur partagé pour éviter les doubles chargements et retraits de script lors des remontages React, état visible, code d’erreur et bouton de reprise. Aucun contournement du contrôle serveur.

**Le succès du vrai challenge sur votre navigateur n’a pas été confirmé.** Les restrictions de domaine, la paire de clés, le navigateur/réseau et les ressources locales peuvent encore nécessiter une correction. Transmettre uniquement le code de diagnostic affiché après mise à jour, jamais un jeton ou une clé privée.

## Aperçu HTML facultatif
`npm run preview:html` écrit `preview/site-preview.html`, sans appel réel de rendez-vous ni challenge. Cet aperçu est distinct de la production. Les builds Vite/SSR de déploiement forcent explicitement le mode aperçu à false : ne pas déployer le fichier d’aperçu à la place du site.
