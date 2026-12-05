IMPORTANT v0.5.1 : lire LIRE-EN-PREMIER-v051.md en premier. Aucune nouvelle migration SEO.

MISE À JOUR v0.5 : lire DÉMARRER-v05.md EN PREMIER. Les instructions ci-dessous concernent le socle v0.4. Votre 0004 est déjà appliquée : ne pas la rejouer. Seule 0005 est nouvelle pour cette installation.

# Dr Chaibi — v0.4.0, back-office clinique intégré

Projet complet React + Cloudflare Workers. Même Worker `cms-cms`, même D1 `dermatologue-tanger-cms`, même accès `/admin/`, site public français et arabe conservé. Le correctif CI des fuseaux horaires est inclus.

## À lire avant installation
**`UPDATE-REPO.txt` contient l’ordre de sauvegarde, migration, déploiement et recette.** Sur votre base actuelle v0.3.1, appliquer seulement `migrations/0004_clinical_workspace.sql`, une fois, après sauvegarde et test sur une copie. Ne pas rejouer 0001/0002/0003, ne pas créer une nouvelle D1 et ne pas lancer `db:remote` contre une base initialisée manuellement.

Cette livraison n’a pas été déployée par l’assistant. Elle est testée localement et à valider en environnement de recette avant usage avec de vraies données médicales. Elle ne constitue pas une certification légale ou de sécurité.

## Fonctionnalités intégrées
- Nouveau back-office sombre violet inspiré de la maquette validée, menus avec icônes, calendrier mensuel et affichage mobile.
- Agenda et demandes existants : confirmation humaine, créneaux de 20 minutes, absences, rendez-vous téléphoniques, conflits empêchés par la base.
- Dossiers patients persistants : identité, naissance, CIN unique si renseignée, téléphone, e-mail, adresse ; recherche limitée à 100 résultats. Aucune fusion automatique, aucun dossier créé silencieusement à partir des anciennes demandes.
- Rattachement explicite d’un RDV confirmé au bénéficiaire vérifié. L’auteur d’une demande n’est pas présumé être la personne soignée.
- Arrivée au cabinet, puis ouverture d’une consultation par le médecin. Le début réel est enregistré séparément de l’heure prévue. Aucun démarrage automatique à l’heure du RDV.
- Notes cliniques, diagnostic et champ CIM-10 ; actes, code, lettre-clé, cotation NGAP et montant ; médicaments / DCI, dosage / forme, posologie / voie et durée / quantité. Toutes les entrées sont manuelles, sans catalogue ni inférence automatique.
- Validation médecin et verrouillage de la version ; réouverture explicite avec motif, conservation de l’instantané validé et nouvelle version. Contrôles de concurrence évitant l’écrasement silencieux.
- PDF d’ordonnance et d’état des honoraires réellement générés dans le navigateur, police Unicode intégrée, pagination, en-tête, INPE et code-barres Code 128. Signature et cachet laissés vierges. Aucun diagnostic ou note clinique dans ces PDF. Les honoraires sont non acquittés, sans preuve de paiement. Les médicaments prescrits ne sont pas des achats réalisés.
- Instantané du patient, du praticien et des données de la consultation à la validation : une modification ultérieure de l’identité ne réécrit pas un document déjà validé. Une correction passe par une nouvelle révision et validation.
- Affiliations CNSS/CNOPS/MGPAP, titulaire identifié dans les patients et lien SELF/conjoint/enfant/parent/autre ; contrôles de cohérence et de dates. Un numéro d’affiliation partagé ne peut pas avoir deux titulaires différents dans le même organisme. Aucun contrôle d’éligibilité à distance.
- Historique de génération : type, version, acteur, date et données instantanées conservés dans D1. Retéléchargement d’une version à partir de son instantané, réservé au médecin. **Le fichier PDF lui-même n’est pas archivé** ; téléchargement seul, pas de R2.
- Articles, modération, notifications désactivées, journal d’accès et contrôle Access existants conservés.

## Limite importante : feuilles officielles d’assurance
**Les feuilles CNSS/CNOPS/MGPAP sur fond officiel ne sont PAS activées dans cette livraison.** Le module exporte uniquement une préparation administrative clairement marquée NON OFFICIELLE, à ne pas déposer. Les modèles fournis doivent encore être vérifiés, positionnés et testés à l’impression, en particulier le PDF hébergé chez MGPAP comportant des mentions CNOPS. Aucun logo, référence, cotation, numéro d’affiliation ou code réglementaire manquant n’est inventé.

Les référentiels CIM-10, NGAP et médicaments seront ajoutés ultérieurement à partir de fichiers autorisés, versionnés et validés par le médecin. Le logiciel ne vérifie pas les interactions médicamenteuses, allergies, contre-indications ou doses et ne recommande aucun traitement.

## Parcours à /admin/
1. Demande publique reçue → confirmation humaine dans Demandes.
2. Bouton Dossier patient / arrivée / consultation sur la demande confirmée.
3. Rechercher/créer le bénéficiaire → choisir le bon RDV confirmé → Rattacher après vérification.
4. Patient arrivé → Ouvrir / commencer la consultation (médecin).
5. Renseigner, enregistrer le brouillon et vérifier.
6. Cocher la vérification du médecin → valider la consultation.
7. Documents / mutuelle → aperçu ou téléchargement PDF. La génération est refusée si le brouillon n’est pas validé ou si des modifications ne sont pas enregistrées.
8. Ajouter une affiliation depuis le dossier ; export de préparation NON OFFICIELLE possible après validation, pour une affiliation compatible avec le patient et la date des soins.

## Rôles
- `doctor` : accès clinique et administratif, validation, génération documentaire, journal ; rédaction d’articles.
- `secretary` : demandes, agenda, identité, affiliations, rattachement et arrivée ; **pas de notes, diagnostic, prescription, consultation ou export clinique**, restrictions vérifiées par le serveur. Le motif/message de la demande de RDV restent visibles au secrétariat comme dans la version précédente.
- `moderator` : articles uniquement, exclu des dossiers patients.

Authentification Cloudflare Access RS256/issuer/audience et contrôle d’origine pour les écritures conservés. Les autorisations ne reposent pas sur les boutons visibles. Les dossiers sont servis en `no-store` / `noindex`. Aucun endpoint de test ou bypass d’identité ajouté au Worker.

## Modèle de stockage ajouté
Six tables préfixées `clinical_` : patients, liens RDV, consultations, versions validées, affiliations et événements documentaires. Les actes et prescriptions sont des listes JSON structurées, validées dans le Worker et partiellement contraintes en SQLite, dans la consultation et ses instantanés. Ce n’est pas le schéma générique qui remplaçait vos anciennes tables ; appointments et articles restent inchangées.

Les données sont conservées jusqu’à mise en place de la politique de conservation du cabinet ; aucune purge automatique. Définir les procédures de correction, suppression, accès aux historiques, sauvegarde et restauration avant exploitation réelle. Les instantanés documentaires sont eux-mêmes des données personnelles, même sans stockage du PDF.

## Identité d’impression
Dr Yassir Chaibi · DERMATOLOGUE · Cabinet Yassir Chaibi
39, av. Prince Moulay Abdellah — Tanger · 05 39 32 04 07
INPE **145256302**, fourni par le cabinet, attribution non vérifiée par l’application.
Paramétrage de cette version : `shared/clinical-validation.js`. L’onglet Cabinet affiche les valeurs mais ne les modifie pas. Vérifier le code-barres sur imprimante ; son encodage ne prouve pas l’attribution administrative.

## Déploiement
Node 22.12+ (Node 24 convient). Fichiers du ZIP à la racine du même dépôt, y compris .github.
- Build Cloudflare : `npm run build`
- Deploy : `npx wrangler deploy`
- SITE_URL conservée : `https://cms-cms.jkharchafi.workers.dev`
- Aucun changement de domaine/SEO ; ne pas utiliser Pages.
- DB existante et keep_vars=true ; ne pas remplacer les clés Turnstile ou les secrets d’accès fonctionnels.
- `CLINICAL_ENABLED=true` dans wrangler : migration obligatoire avant déploiement. Pour désactiver, passer à false dans le dépôt et redéployer.
- Notifications toujours désactivées.

## Vérification locale
```sh
npm ci
npm test
npm run test:integration
npm run test:clinical
python3 tests/agenda-sql.py
npm run build
npm run check:worker
```
Les tests d’intégration SQLite utilisent Node 22+ et une base en mémoire ; aucun accès à votre production. L’avertissement `node:sqlite` expérimental de Node 22 concerne les tests, pas la D1 en production. Le gros module PDF est chargé à la demande ; l’avertissement de taille Vite n’est pas une erreur de build.

`npm run dev` sert le frontend seulement. `npm run preview` lance le Worker local après build ; nécessite une base locale configurée et une identité de test gérée hors production. Aucun contournement Access fourni.

## Requis avant ouverture aux données réelles
Recette médecin/secrétariat/modérateur, sauvegarde/restauration testée, revue des autorisations, test papier des documents et formalités/politique de traitement des données de santé approuvées. Ne pas assimiler un build vert à une certification production.
