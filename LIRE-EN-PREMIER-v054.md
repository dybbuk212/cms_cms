# v0.5.4 — Projet complet, découverte des contenus publics

Cette notice complète et prévaut sur v053 pour les changements ci-dessous. Le ZIP contient tout le projet, pas seulement un patch.

## Changements effectivement intégrés
- worker/index.js : en-têtes Link vers sitemap.xml et robots.txt sur réponses HTML publiques 200 GET/HEAD. En-têtes existants conservés. Aucun lien vers API privée ou service inexistant. La syntaxe suit le modèle RFC 8288 ; sitemap/robots sont ici des conventions de découverte, pas une promesse de compatibilité avec tous les scanners.
- scripts/build.mjs et public/robots.txt : Content-Signal: search=yes, ai-input=yes, ai-train=no. La politique proposée dans la réponse précédente est appliquée suite à la demande d'export avec améliorations. Elle permet recherche et utilisation à l'inférence, refuse l'entraînement. Pour changer votre préférence, modifier les DEUX fichiers puis reconstruire.
- Disallow: /admin et /api couvre également les chemins sans slash final. Ceci n'est pas un contrôle d'accès.
- 4 nouveaux tests de non-régression, 52 tests au total.

## Non activé par ce ZIP : Markdown Cloudflare
Ce ZIP n'ajoute pas un convertisseur Markdown. Sur votre domaine de production Cloudflare et si l'offre le permet : Agent Readiness > Markdown for Agents > Serve Markdown to AI agents. Restreindre par règle aux routes publiques éditoriales ; exclure /admin, /admin/*, /api, /api/*. Vérifier que la fonctionnalité traite bien les réponses du Worker après activation. Ne pas présumer qu'elle fonctionne sur workers.dev.
Documentation : https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/
Vérifier Accept: text/markdown => Content-Type: text/markdown et Vary: Accept, et Accept: text/html => HTML. Comparer le contenu FR/AR, liens, avertissements médicaux et Content-Signal HTTP éventuel à la politique robots. Ne jamais exposer de données privées pour activer cette fonction. Si la fonctionnalité n'est pas disponible, la négociation Markdown reste non implémentée.

## Non applicables / différés
Aucun faux catalogue API, OAuth, Auth.md, MCP, A2A, skills, ARD, Poppy ou DNS-AID ajouté. Pas de WebMCP. Aucun changement DNS. L'application actuelle n'offre pas ces services publics aux agents. Les contrôles correspondants ne sont donc pas corrigés artificiellement et leurs scores peuvent rester à zéro. Pas de garantie de score, classement ou citation.

## Sécurité et données conservées
workers.dev reste noindex. Access, permissions applicatives, agenda, dossiers, référentiels et PDF inchangés. SITE_URL et wrangler.jsonc inchangés. Aucun déploiement, aucune écriture D1 et aucune migration nécessaire. Ne pas rejouer les migrations 0001–0004 ; 0005 reste à contrôler séparément si son import n'est pas confirmé.
Le garde-fou servicePagesApproved:false de v053 reste actif : validation médicale et arabe obligatoire avant build vers domaine de production. Les avertissements éditoriaux précédents ne disparaissent pas.

## Installation
Node 22.12+ recommandé.
```
npm ci
npm test
npm run build
npm run seo:check
npm run check:worker
```
Faire une sauvegarde du dépôt et appliquer les suppressions de fichiers obsolètes lors d'un upload GitHub manuel (notamment functions/articles/ si encore présent dans votre dépôt). Ne pas remplacer vos secrets Cloudflare.

## Tests exécutés sur cette livraison
- 52 tests unitaires : réussis.
- Build : réussi ; 26 URL statiques au sitemap et 32 pages contrôlées.
- seo:check : réussi, 4 descriptions légales courtes encore signalées.
- Intégration clinique et agenda Node 22 : réussies.
- Wrangler deploy --dry-run : réussi, sans déploiement.
- Pas de test live du domaine, DNS, nouvelle recette navigateur ou mesure Lighthouse.

## Vérifications APRÈS votre déploiement
```
BASE=https://cms-cms.jkharchafi.workers.dev
curl -sSI "$BASE/"
curl -sSI "$BASE/ar/"
curl -fsS "$BASE/robots.txt"
curl -fsS "$BASE/sitemap.xml"
```
Attendu : Link contenant sitemap/robots sur les pages HTML ; politique Content-Signal dans robots ; noindex HTTP sur workers.dev ; aucune URL légale noindex au sitemap. L'en-tête Link peut être fusionné en une seule ligne HTTP.
Après activation Markdown sur votre domaine de production uniquement :
```
curl -sS -D - -H 'Accept: text/markdown' https://dermatologue-tanger.com/conseils/acne-adulte/
curl -sSI -H 'Accept: text/html' https://dermatologue-tanger.com/conseils/acne-adulte/
```
Vérifier aussi qu'une requête non authentifiée ne donne accès ni au back-office ni aux données patient et qu'un chemin de service non implémenté ne prétend pas servir un manifeste valide.
