MISE À JOUR v0.5 : lire DÉMARRER-v05.md EN PREMIER. Les instructions ci-dessous concernent le socle v0.4. Votre 0004 est déjà appliquée : ne pas la rejouer. Seule 0005 est nouvelle pour cette installation.

# Validation locale v0.4.0

## Exécuté
- 36 tests Node sous Node 22 et Node 24 : règles API et rôles existants, routage Worker, Turnstile, fuseau Casablanca (correctif CI conservé), horaires, validation patient/date/CIN/téléphone, montants entiers et prescription complète à la validation.
- Intégration agenda + SQLite réel en mémoire : demande, heure souhaitée, idempotence, rejet Turnstile simulé, disponibilité, conflit et annulation.
- Intégration clinique + SQLite réel en mémoire : droits médecin/secrétaire/modérateur, création des patients, dates impossibles, CIN unique, rattachement explicite sans réassignation silencieuse, arrivée avant démarrage, refus de consultation au secrétariat, concurrence de versions, validation, snapshots figés, exclusion des notes/diagnostic des données PDF, affiliations, historique des révisions, journal.
- Test SQL des migrations agenda et anciens champs : préservation des dossiers existants, conflits de créneaux en insertion et mise à jour, annulation et absences.
- Build React et pré-rendu FR/AR + six pages légales avec menu partagé.
- Wrangler deploy --dry-run, binding D1 existant et variables attendues, aucune migration/déploiement distant.
- Chromium sur serveur de TEST local et SQLite en mémoire : création d’un patient fictif, rattachement à un rendez-vous confirmé, arrivée, démarrage, notes, actes et frais, prescription, validation et téléchargement d’un véritable PDF. Extraction du PDF : identité et médicament fictif présents, note clinique absente. Affiliation créée via UI, réglages praticien et absence de débordement mobile vérifiés. Aucune erreur JavaScript dans ce parcours.
- Code-barres du PDF téléchargé rendu en image puis décodé avec un lecteur logiciel : Code 128, valeur 145256302. Cela ne remplace pas un essai sur papier ni la validation administrative de l’INPE.

Le serveur de test local fournit une identité fictive hors du Worker ; il n’est PAS inclus dans l’archive. Aucun compte de démonstration ni endpoint de bypass d’authentification livré.

## Ce qui n’a pas été vérifié en production
- Sessions Access réelles médecin/secrétaire/modérateur sur le nouveau module.
- Migration distante, sauvegarde/restauration réelle, reprise et limites de volume de D1.
- Parcours intégral Turnstile réel → demande → confirmation → consultation → PDF sur votre compte.
- Impression papier, lecteur de code-barres physique, rendu de tous les noms multilingues et configurations navigateur/imprimante.
- Audit de sécurité indépendant et conformité du traitement de données de santé.

## Non livré comme fonctionnalité active
- Export officiel sur fond CNSS/CNOPS/MGPAP : préparation administrative NON OFFICIELLE seulement.
- Catalogue CIM-10, NGAP ou médicaments : champs manuels, aucun code/cotation/traitement suggéré automatiquement.
- Interaction/allergie/contre-indication/dose : vérification du médecin, pas d’aide automatique à la décision.
- Signature électronique, preuve de paiement, télétransmission aux organismes, contrôle d’éligibilité, import automatique des patients, réassignation d’un lien erroné, archivage PDF R2.
- Purge automatique, sauvegardes programmées, notifications réelles e-mail/WhatsApp.

## Recette avant usage réel
Suivre UPDATE-REPO.txt sur copie puis sur production après sauvegarde. Confirmer l’heure locale, l’identité du bénéficiaire (distincte du demandeur), l’isolation des droits et la restitution des anciennes données. Définir et approuver les procédures d’accès, conservation, correction, suppression, sauvegarde/restauration et incident. Un build vert ne constitue pas une certification production.
