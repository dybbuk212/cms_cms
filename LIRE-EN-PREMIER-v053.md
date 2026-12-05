# v0.5.3 — projet complet fusionné

Cette archive contient le projet v0.5.2 complet et le patch SEO v053 fourni. Cette notice prévaut sur les notices antérieures pour cette livraison.

## Intégré
- Cinq pages déclinées en FR et AR : docteur, contact, dermatologie médicale, chirurgie dermatologique, médecine esthétique.
- H1 visibles FR/AR, métadonnées, image de partage et liens internes fournis. Structure publique, couleurs, vidéos et accès existants conservés ; aucune suppression de section de la roadmap.
- Compléments JSON-LD. Correction du logo (vrai logo et non portrait), retrait de medicalSpecialty sur Person, zone desservie limitée à Tanger plutôt que des villes non confirmées.
- Protection du long H1 sur petits écrans. Correction de la phrase FAQ disant que le formulaire ne réserve pas : une demande nécessite une confirmation humaine.
- Script IndexNow manuel durci : confirmation explicite, vérification clé/origine/noindex, refus workers.dev. Jamais exécuté pour soumettre des URL ; aucune clé créée.
- Correctif v052 conservé : pages légales noindex accessibles mais absentes du sitemap. Ancien functions/articles/ absent.

## Validation éditoriale obligatoire
Les dix nouveaux textes sont intégrés et visibles en préproduction, pas certifiés médicalement ni linguistiquement. Faire confirmer les actes réellement pratiqués, âges reçus, langues, coordonnées et WhatsApp ; obtenir une relecture arabe native et médicale. Aucun diplôme, numéro d'Ordre, GPS, date de relecture ou source médicale n'a été inventé.
`shared/site-config.js` contient `servicePagesApproved: false`. Le build est volontairement bloqué pour une origine hors workers.dev tant que les textes ne sont pas approuvés. Après validation réelle, passer ce champ à true. Cela ne remplace pas la vérification déontologique et juridique.
Les guides hérités conservent leurs avertissements de sources/relecture absentes ; SEO_STRICT reste exigeant.

## Installation sans toucher à D1
Utiliser Node 22.12+ ; `npm ci`, `npm test`, `npm run build`, `npm run seo:check`.
Conserver SITE_URL et les liaisons Cloudflare existantes. SITE_URL reste https://cms-cms.jkharchafi.workers.dev ; le noindex HTTP workers.dev est conservé. Aucun déploiement ni changement de domaine n'a été effectué.
Aucune migration SQL nécessaire pour cette mise à jour. Ne rejouer ni 0001–0004 ni l'ensemble des migrations. Statut de 0005 inconnu : contrôler séparément avant toute importation.
Le code clinique, les PDF CNSS/CNOPS deux modes, catalogues et sources ont été comparés à v052 et sont inchangés. Les PDF restent des spécimens, le référentiel médicaments de 2014 reste historique.
Avec un dépôt Git existant, appliquer aussi les suppressions : un téléversement manuel GitHub ne supprime pas un ancien functions/articles/. Ne pas remplacer les secrets ni importer une base neuve.

## Contrôles exécutés
- 48 tests unitaires réussis.
- Build et seo:check réussis : 26 URL statiques (hors articles D1), 32 pages HTML contrôlées.
- 4 avertissements de descriptions légales courtes ; avertissements éditoriaux hérités conservés.
- Intégrations clinique et agenda sous Node 22 réussies.
- Wrangler deploy --dry-run réussi : aucun déploiement réel.
- Garde-fou de bascule éditoriale testé (refus attendu), refus IndexNow sans confirmation testé sans envoi réseau.
- Pas de nouvelle recette visuelle navigateur ni de nouvelle mesure Lighthouse revendiquée. Taille de chunk JS >500 ko signalée par Vite.

## Documents fournis : limites
La roadmap originale est conservée sous ROADMAP-SEO-DERMATOLOGIE-TANGER-FOURNIE.md. Le PDF fourni audite surtout une ancienne v0.4.1 : ses constats ne décrivent pas tous cette version. Les deux documents portent des relevés du 5 décembre 2026, date future par rapport au 2 décembre 2026 de cette session. Positions, volumes, avis et délais annoncés ne sont pas vérifiés et ne sont pas des garanties.
26 URL ne prouve pas la reprise de chacune des 19 anciennes adresses : établir un inventaire exact et un plan de redirection avant la bascule.
Retrait vidéos/témoignages/lien admin, nouveaux diplômes, suppression de sections, activation du domaine, annuaires, avis et IndexNow ne sont pas réalisés par cette livraison. La protection Access doit rester configurée et vérifiée séparément.
