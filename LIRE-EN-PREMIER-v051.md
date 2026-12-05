# Livraison fusionnée v0.5.1 — SEO + projet clinique complet

## Ce ZIP remplace les ZIP précédents pour le code
Le patch reçu dans cms_cms-main.zip était destiné à v0.4.1. Il a été fusionné sur v0.5 pour conserver les recherches CIM-10/NGAP, l’archive médicaments 2014 en lecture seule, les deux modes de PDF CNSS/CNOPS SPECIMEN, les consultations et le contrôle d’accès.

Aucun déploiement, aucune migration distante ni bascule de domaine effectués.

## Installation sur votre base existante
- Si 0005_reference_catalogs.sql est déjà entièrement importée : AUCUN nouveau SQL pour cette mise à jour SEO.
- Si seule 0004 est installée : la migration 0005 de v0.5 reste nécessaire pour les recherches référentielles, après sauvegarde et vérification. Son contenu est inchangé. Lire DÉMARRER-v05.md. L’import 0005 n’est pas confirmé dans la conversation : ne pas supposer qu’il a été réalisé.
- Ne pas rejouer 0001/0002/0003/0004. Ne pas lancer db:remote / migrations apply sur la base initialisée manuellement.
- En cas de doute, exécuter seulement la lecture non destructive :
```sql
SELECT name FROM sqlite_master WHERE type='table' AND name='clinical_reference_catalog';
```
Si la table existe, contrôler les comptes avant toute action :
```sql
SELECT kind,COUNT(*) AS nombre FROM clinical_reference_catalog GROUP BY kind;
```
Attendu : cim10 100 ; ngap 88 ; medications 5917. Une table absente ou partiellement remplie demande un diagnostic, pas une réexécution aveugle.

## Mise à jour du dépôt
Sauvegarder le code actuel et D1 dans un emplacement privé. Extraire ce ZIP, copier les fichiers à la racine du MÊME dépôt connecté, y compris .github et .gitignore. Pas de dossier supplémentaire, pas d’envoi du ZIP lui-même.
L’ancien fichier functions/articles/[[path]].js est supprimé de cette livraison. Si vous remplacez les fichiers par un simple téléversement GitHub, supprimer aussi ce fichier obsolète du dépôt : son remplaçant est functions/conseils/[[path]].js et le routage passe par worker/index.js.

Node 22.12+ :
```sh
npm ci
npm test
npm run test:integration
npm run test:clinical
python3 tests/agenda-sql.py
npm run build
npm run seo:check
npm run check:worker
```
Build Cloudflare : npm run build. Déploiement : npx wrangler deploy, ou pipeline habituel du même Worker. La CI ajoute seo:check.
Ne pas modifier vos secrets Access/Turnstile ni le binding D1. SITE_URL reste https://cms-cms.jkharchafi.workers.dev. Aucun domaine final activé par cette livraison.

## SEO intégré
- Six guides fournis x deux langues = douze pages HTML lisibles sans JavaScript, sous /conseils/<slug>/ et /ar/conseils/<slug>/.
- Index /conseils/ et /ar/conseils/, liens réels depuis les six cartes de conseils de l’accueil. Les cartes d’expertises gardent leurs fenêtres de lecture. Images, couleurs, accroche et footer existants conservés.
- Anciens /articles/<slug> et /ar/articles/<slug> redirigés en 301 vers la même adresse sous /conseils/. Les publications D1 restent accessibles avec leur slug, le contenu brut est échappé. Les liens des publications d’accueil pointent maintenant directement vers /conseils/.
- Les pages statiques ont priorité pour leurs slugs : ne pas créer un article D1 avec le même slug qu’un guide statique (liste dans content/guide-slugs.mjs), car il serait masqué par ce guide. Une future interface pourra réserver ces slugs explicitement.
- Sitemap : 22 adresses statiques (accueils, 12 guides, 2 index, 6 pages légales) + articles publiés D1 sans doublons. Hreflang FR/AR réciproque quand une paire existe. Dates lastmod uniquement si réellement renseignées.
- JSON-LD : WebSite, cabinet Physician, Person, fil d’Ariane et pages. Pas de diplôme inventé, sameAs vide, coordonnées GPS omises tant qu’elles ne sont pas vérifiées.
- Canonical/hreflang des pages légales suivent les URL sans .html du patch ; les fichiers .html restent dans dist et Cloudflare assure le traitement HTML configuré. Vérifier les liens réellement servis après déploiement.
- Worker exécuté avant les assets pour appliquer noindex sur TOUTES les pages workers.dev, y compris statiques. Cela augmente le nombre d’invocations Worker : surveiller l’usage Cloudflare. noindex n’est PAS une protection d’accès ; Access protège toujours /admin/ et ses API.
- Dates artificielles du 5 décembre retirées, sans les remplacer par une autre date inventée. Pas de datePublished/dateModified/lastmod ni date visible tant qu’une valeur réelle n’est pas fournie. Aucun changement du texte médical des guides.
- reviewedBy et lastReviewed des guides uniquement avec reviewedAt explicite dans le registre. Le timestamp de modération D1 NE prouve PAS une relecture médicale du docteur et ne déclenche donc pas reviewedBy.

## Avertissements conservés
Le build avertit que les six guides n’ont pas de relecture médicale datée ni de sources médicales renseignées. Le mode SEO_STRICT=1 doit volontairement bloquer tant que ces éléments manquent ; ne pas l’activer sur votre déploiement courant sans compléter ces éléments.
Le contrôle SEO ordinaire réussit avec quelques avertissements de longueur des métadescriptions légales. Ce n’est pas une certification SEO complète, ni une garantie d’indexation/résultat.
L’article grains-de-beaute reste en BROUILLON, absent du site et du sitemap. Les cinq entrées de pages de l’ancien site sont également des BROUILLONS : elles ne préservent pas à elles seules les anciennes URL ni leur contenu. Leurs textes et redirects réels restent à préparer. Pas de bascule vers dermatologue-tanger.com avant cette reprise et validation.
La vidéothèque de démonstration, sa rubrique Témoignages, l’accès /admin/ du menu et l’accroche ne sont pas retirés/modifiés sans décision explicite. Ne pas confondre les tâches de la feuille de route fournie avec des modifications effectivement livrées.

## Validation exécutée
48 tests unitaires réussis sous Node 22 et Node 24. Build React/FR/AR/contenu réussi. seo:check sans blocage (avertissements susmentionnés). Tests API/SQLite clinique et agenda réussis avec les références, SQL agenda réussi. Wrangler deploy --dry-run réussi sur les bindings existants. Fichiers des modules cliniques/référentiels/PDF et migration 0005 comparés octet par octet à v0.5 : identiques.
Aucune vérification en production du patch fusionné, des sessions Access réelles ou du rendu papier. Aucun certificat de conformité ni statut de formulaire officiel accepté.

## Feuille de route fournie
ROADMAP-SEO-ARTICLES-FOURNIE.md est une copie du document reçu, conservée pour référence. Elle n’est pas la preuve que ses étapes sont toutes réalisées. Cette notice prime sur ses instructions pour cette version fusionnée, notamment dates, installation D1, non-bascule du domaine et éléments restant à valider.
