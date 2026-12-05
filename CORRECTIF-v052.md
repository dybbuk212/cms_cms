# Correctif v0.5.2 — à lire en premier

Les six pages légales restent accessibles, mais sont retirées du sitemap tant qu’elles portent noindex. Le sitemap statique contient maintenant 16 URL : deux accueils, deux index de conseils et douze guides. Les publications D1 s’ajoutent comme auparavant.

seo:check refuse désormais une page marquée noindex dans le manifeste du sitemap. La protection globale noindex de workers.dev est intentionnelle et distincte des exclusions page par page de la production.

L’ancien dossier functions/articles/ est absent de cette archive. Si vous remplacez les fichiers par téléversement GitHub, un fichier ancien déjà présent n’est pas supprimé automatiquement : supprimer functions/articles/[[path]].js du dépôt s’il existe encore. Conserver functions/conseils/[[path]].js.

Aucune nouvelle migration D1. Ne rejouer ni 0004 ni 0005. Si 0005 n’a jamais été installée entièrement, les indications précédentes restent applicables pour les référentiels ; ce correctif SEO n’en dépend pas.

Design, contenus des pages légales, dates non confirmées omises, GPS omis, droits Access, agenda, dossiers, référentiels et PDF inchangés. Les avertissements de descriptions légales courtes et de relecture médicale restent assumés ; ne pas les confondre avec une certification de conformité. Les modèles d’assurance restent SPECIMEN/TEST.

Mettre les fichiers à la racine du même dépôt, inclure .github, conserver bindings/secrets, puis déploiement habituel. Aucune action distante effectuée par l’assistant. La notice LIRE-EN-PREMIER-v051.md explique la fusion initiale ; son ancien compte de 22 adresses est remplacé par 16 dans cette version.
