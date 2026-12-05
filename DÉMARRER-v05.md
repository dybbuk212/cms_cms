IMPORTANT v0.5.1 : lire LIRE-EN-PREMIER-v051.md en premier. Aucune nouvelle migration SEO.

# Projet complet v0.5 — à lire en premier

## État de livraison
Site public FR/AR et articles v0.4.1 + back-office clinique + référentiels + export CNSS/CNOPS de TEST intégrés dans le même projet. Aucun déploiement distant, aucun changement de votre D1 effectué par l’assistant.

Ce ZIP est un projet source complet, pas un patch isolé. Remplacer les fichiers à la racine du même dépôt. Inclure .github. Ne pas charger le ZIP comme fichier dans Git ni imbriquer le projet dans un sous-dossier. Les dépendances et fichiers de build sont reconstruits.

## Votre base actuelle : une seule nouvelle migration
Vous avez déjà appliqué 0004 et montré les six tables/six triggers. Ne pas rejouer 0001/0002/0003/0004 et ne pas lancer migrations apply ou db:remote.

1. Sauvegarder la base D1 et le code actuellement fonctionnel, dans un espace privé hors Git. Tester d’abord sur une copie isolée.
2. Dans la console D1, vérifier :
```sql
SELECT name FROM sqlite_master WHERE name='clinical_reference_catalog';
```
Avant première installation v0.5 : aucune ligne. Si la table existe déjà, ARRÊTER et vérifier les comptes ; ne pas relancer le SQL.
3. Appliquer UNE SEULE FOIS `migrations/0005_reference_catalogs.sql`.
   Méthode recommandée pour ce fichier de 3,2 Mo : terminal à la racine du projet, Node 22.12+ :
```sh
npm ci
npx wrangler login
npx wrangler d1 export dermatologue-tanger-cms --remote --output=./sauvegarde-privee-avant-v05.sql
npx wrangler d1 execute dermatologue-tanger-cms --remote --file=./migrations/0005_reference_catalogs.sql
```
Déplacer immédiatement la sauvegarde dans un emplacement privé hors dépôt ; NE PAS la committer. Le .gitignore exclut aussi ce nom précis dans cette livraison.

Le SQL de 0005 crée une nouvelle table/index et insère 6105 références. Il ne supprime ni ne modifie les tables patient/agenda/articles. Le fichier peut être trop volumineux pour un collage dans la console du navigateur ; ne pas le tronquer ou retirer arbitrairement des lignes. En cas d’erreur, arrêter et conserver le message, ne pas supprimer les tables.

4. Vérifier :
```sql
SELECT kind,COUNT(*) AS nombre
FROM clinical_reference_catalog
GROUP BY kind ORDER BY kind;
```
Attendu : cim10=100 ; medications=5917 ; ngap=88.
5. Déployer le code seulement après réussite : commit dans le dépôt connecté, attendre CI et Workers Builds. Ou déploiement manuel `npm run build` puis `npx wrangler deploy`. Pas les deux inutilement.
6. Binding D1 existant, SITE_URL, Access, Turnstile et secrets inchangés. Aucune création de nouvelle base, aucun R2 requis.

## Parcours intégré dans /admin/
- Patients : identité vérifiée, lien au RDV confirmé, arrivée.
- Médecin : ouvrir la consultation.
- Observation/CIM-10 : rechercher au moins 2 caractères, choisir après vérification. Le diagnostic/libellé reste modifiable au brouillon. Pas d’association automatique diagnostic-acte.
- Actes/NGAP : rechercher et ajouter un acte ; lire les détails et vérifier conditions et anomalies. Le coefficient principal est proposé quand il existe, mais la lettre-clé doit être saisie explicitement après vérification, car certaines lettres sont déduites dans la source. Montant initial 0 : champ à compléter, PAS tarif officiel. Aucun tarif MAD ni règle de cumul appliqué automatiquement. Les coefficients secondaires et conditions ne sont pas calculés automatiquement.
- Prescription : archive CNOPS 2014 consultable avec recherche nom/DCI/code, sans bouton d’insertion ni réutilisation des prix/taux. La prescription reste manuelle : la base de 2014 n’est pas un catalogue actuel validé. Aucun contrôle automatique interaction/allergie/contre-indication/posologie.
- Enregistrer puis valider explicitement par le médecin.
- Documents : ordonnance, honoraires non acquittés, préparation administrative mutuelle.
- Pour un essai du fond CNSS/CNOPS : choisir Préparation administrative, sélectionner l’affiliation du bon bénéficiaire, cocher Utiliser le fond SPECIMEN, choisir formulaire complet ou champs seuls, confirmer TEST et générer.
- Le rôle secrétaire ne peut ni lire les consultations ni accéder aux référentiels médicaux ni générer leurs documents. Il prépare patient/assurance/arrivée. Modérateur exclu du module clinique.

## CNSS / CNOPS : limites impératives
Les fonds téléchargés depuis les liens fournis sont des scans avec filigranes SPECIMEN, hébergés chez un tiers dans un chemin 2020. Leur acceptation actuelle n’a pas été confirmée. Ils sont conservés sans retirer les mentions ou reconstruire les textes bilingues. Aucun statut « officiel accepté » n’est attribué.

Les deux modes sont des essais NON VALIDÉS. Ne pas déposer, ne pas remettre comme feuille réglementaire finale. Le bandeau rouge TEST reste présent même sur l’export champs seuls.

- Sortie : deux pages A4 paysage, proportions de chaque scan conservées, transformation identique entre fond et champs.
- Imprimer à taille réelle / 100 %, pas Ajuster à la page. D’abord sur feuille blanche ; superposer au papier réel avant toute impression sur original.
- Décalage global horizontal/vertical de -30 à +30 mm, positif vers la droite / le bas. Valeurs mémorisées dans l’instantané de la génération, pas comme configuration permanente de l’imprimante. Pas de réglage d’échelle, pas de correction séparée recto/verso : prévoir un calibrage supplémentaire si nécessaire.
- Mapping préliminaire des noms, CIN, dates de naissance, numéro d’affiliation, adresse, relation conjoint/enfant, sexe connu, total, INPE et lignes d’actes. Le numéro unique actuellement stocké est placé dans affiliation CNOPS / immatriculation CNSS ; ces informations doivent être distinguées avant un usage réel si le patient a les deux numéros. Le formulaire ne fabrique pas le numéro manquant.
- CNSS : code-barres INPE dans la zone médecin et les lignes d’actes utilisées. CNOPS : numéro dans la zone INP du fond fourni, pas d’ajout de code-barres dans une zone non prévue.
- Maximum 2 actes CNSS ou 9 actes CNOPS ; au-delà, erreur plutôt que suppression silencieuse. Le format des codes et nombres est compact, pas lettre par case. Un champ trop long est refusé plutôt que tronqué ou débordant.
- Diagnostic/CIM-10 volontairement NON imprimé dans cette version des fonds : pas de transfert implicite d’informations sensibles. Le champ CIM-10 du fond reste vierge, à traiter dans une future version validée par le cabinet.
- Type de soins, informations maternité/hospitalisation/accident, pli confidentiel, nombre de pièces, lieu/date de déclaration et numéros de dossier restent vierges, pas déduits. Ces champs peuvent être indispensables : le PDF n’est PAS un dossier complet prêt à déposer.
- Signature/cachet du médecin et de l’assuré vierges. Pas de signature électronique. Zones agence/mutuelle/pharmacien/biologie/radiologie/paramédical non remplies. Médicaments prescrits ≠ médicaments achetés : aucune exécution de pharmacie inventée.
- Pas de fond MGPAP distinct : préparation administrative simple uniquement.
- La consultation doit être validée avant génération, avec affiliation compatible et dates contrôlées. Snapshot D1 conserve le mode, décalage, version et SHA-256 du modèle. Retéléchargement depuis historique réservé au médecin ; le rendu est régénéré, pas une archive binaire immuable du PDF.

## Sources
Référentiels et Excel originaux conservés dans reference-sources/ pour traçabilité, pas servis publiquement par le Worker. Les SQL contenus dans les archives source ne doivent PAS être exécutés sur votre base : ils ont leur propre numérotation et l’archive mutuelle contient un schéma appointments incompatible. Seule la nouvelle migration du projet est à utiliser.
- NGAP : 88 actes, chapitre C100-C187 ; pas toute la NGAP. Les 12 anomalies et références sont consultables dans l’archive source ; la validation réglementaire indépendante n’est pas faite.
- CIM-10 : sélection de 100 codes, version 2008 annoncée dans le fichier fourni ; pas toute la CIM-10.
- Médicaments : 5917 codes distincts du classeur CNOPS nommé 2014, lecture seule. Statut commercial et validité des prix/taux non contrôlés. Ne pas les présenter comme actuels.

## Vérifications et recette
Tests locaux : 36 tests unitaires ; intégrations API/SQLite agenda et clinique avec nouvelle migration, contrôle des droits de recherche, échappement du joker %, comptes référentiels, contrôle ack TEST/décalages et historique. Build FR/AR, génération réelle de PDF dans Chromium depuis consultation validée, recherche CIM-10/NGAP/médicaments, médicaments sans insertion, CNSS et CNOPS deux modes, contrôle 2 pages, JS et mobile.
Pas de déploiement/migration distant ni recette Access réelle. Avant usage réel : sauvegarde/restauration testées, sessions médecin/secrétariat/modérateur, ancien contenu, RDV public, validation des textes et procédures de confidentialité, impression papier. Un build vert ne constitue ni audit de sécurité ni certification médicale/juridique.

Les limites et instructions du socle v0.4 restent dans README.md/UPDATE-REPO.txt ; cette page prime pour l’installation v0.5. Aucun changement de domaine/SEO ni envoi de notification activé.
