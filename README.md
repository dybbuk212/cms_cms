# CMS Dr Chaibi v0.3.1 — agenda réel du cabinet

React + Cloudflare Workers, français `/`, arabe RTL `/ar/`, espace sécurisé `/admin/`. Mise à jour du même Worker `cms-cms` et de la même base D1. Node 22.12+ requis.

## Nouveautés v0.3.1
Formulaire rétabli selon la référence : titre Faisons connaissance, nom, téléphone et e-mail côte à côte, e-mail obligatoire, liste de huit motifs, message facultatif limité à 1 000 caractères, bouton Choisir un créneau. Numéros marocains 05/06/07 acceptés et normalisés en +212 ; numéros internationaux acceptés. Version arabe correspondante et affichage mobile adapté.

Motif et message sont enregistrés dans D1 et affichés uniquement dans les routes d’administration patients protégées par les rôles médecin/secrétariat. Ils sont exclus des disponibilités publiques et des notifications. Le motif peut être une donnée de santé ; les modalités légales, habilitations et conservation restent à valider par le cabinet. La politique de confidentialité préparatoire est complétée sans certification de conformité.

## Installation sur la base existante : lire UPDATE-REPO.txt
**Sur votre base où v0.3 a déjà été appliquée : sauvegarder D1 puis exécuter UNIQUEMENT `migrations/0003_appointment_details.sql`, une seule fois. Ne pas rejouer `0002_agenda.sql`. Sur une base qui n’a jamais reçu v0.3, appliquer d’abord 0002 après vérification du schéma.**

La migration agenda v0.3 est `migrations/0002_agenda.sql`. Ne pas rejouer la migration initiale, ni lancer `db:remote` sur la base initialisée manuellement. La migration 0002 ajoute `preferred_time`, la table des absences et les contrôles de conflit. Elle ne supprime pas les données existantes. Le déploiement ne lance aucune migration.

Remplacer les fichiers à la racine du même dépôt, y compris `.github`. Cloudflare Builds : `npm run build`, puis `npx wrangler deploy`. Ne pas utiliser Cloudflare Pages. Conserver tous les secrets dans Cloudflare et les protections Access existantes ; ne pas les copier dans Git.

## Changements v0.3
- Formulaire FR/AR en 3 étapes : informations, date/heure, consentement et vérification Turnstile.
- Disponibilités lues depuis D1, sans faux créneaux : horaires d’ouverture moins rendez-vous confirmés et absences enregistrées.
- `/admin/` > **Agenda**, disponible au médecin et au secrétariat : vue quotidienne, saisie des rendez-vous pris par téléphone, annulation, blocage d’un créneau ou d’une journée et suppression d’un blocage.
- Confirmation d’une demande par sélection d’un créneau disponible, sans saisie ISO manuelle.
- Créneaux fixes de 20 minutes, fuseau `Africa/Casablanca`. Les demandes en attente ne bloquent pas. La base refuse les chevauchements lors d’une confirmation, y compris deux confirmations concurrentes.
- Annuler un rendez-vous confirmé libère sa place. Un blocage ne peut pas recouvrir un rendez-vous confirmé.
- Bouton Retour en haut corrigé : cible hors du header sticky + défilement explicite.
- Même menu interactif sur les trois pages légales, en français et en arabe. Les liens renvoient aux bonnes sections de l’accueil ; recherche, informations, accès professionnel, langue et menu mobile sont conservés.
- Aucun changement de domaine/SEO dans cette livraison.

## Important : fiabilité de l’agenda
Le CMS n’est pas synchronisé avec un outil externe. Avant d’ouvrir les demandes, saisir tous les rendez-vous déjà convenus ailleurs et les absences. Les confirmations déjà enregistrées dans D1 sont prises en compte avec une durée de 20 minutes. Les anciennes demandes gardent leur période sans heure ; le personnel choisit une heure lors de la confirmation.

Une heure disponible n’est pas une réservation : les demandes en attente ne bloquent pas, conformément au fonctionnement choisi. Le cabinet doit contacter le patient puis confirmer. Aucun rendez-vous n’est confirmé par un simple accusé d’enregistrement.

Horaires : lundi–vendredi 09h–12h / 13h–17h ; samedi 10h–13h30 ; dimanche fermé. Dernier créneau complet du samedi : 13h00–13h20. Horizon 90 jours, heures passées exclues. Pas de durées variables, de multi-praticien, de récurrences d’absences ni d’intégration agenda externe dans cette version. Absences par journée ou créneau.

## Connexions conservées
Worker `cms-cms`, binding `DB` vers `dermatologue-tanger-cms`, identifiant D1 déjà configuré. `SITE_URL=https://cms-cms.jkharchafi.workers.dev`. `BOOKING_ENABLED=true`, `AGENDA_ENABLED=true`, `LEGAL_READY=true`, `NOTIFICATIONS_ENABLED=false`. Les indicateurs de validation reprennent vos réglages et ne constituent pas une certification juridique.

`keep_vars=true` préserve les variables non redéfinies, notamment la clé publique Turnstile. La clé privée et les secrets Access/rôles restent dans Cloudflare. Ne pas toucher au widget maintenant fonctionnel. Le build désactive explicitement le mode aperçu ; aucune validation Turnstile n’est contournée en production.

## Commandes locales
```sh
npm ci
npm test
npm run test:integration
python3 tests/agenda-sql.py
npm run build
npm run check:worker
npm run preview
```
`test:integration` utilise le SQLite en mémoire de Node 22+, sans accès distant. `npm run dev` sert uniquement le frontend Vite ; `npm run preview` lance le Worker local après build. Pour une base locale neuve seulement, appliquer les migrations locales. Ne jamais confondre base locale de test et production.

L’export HTML hors ligne reste un aperçu d’interface, pas un agenda : il ne propose pas de fausses disponibilités. Tester l’agenda sur le Worker local configuré ou sur le site déployé.

## Accès et rôles
Protéger `/admin`, `/admin/*` et `/api/admin/*` dans Cloudflare Access, sans protéger le site public. Le serveur valide JWT signé RS256, issuer, audience et rôle `doctor`, `secretary` ou `moderator`. Le modérateur n’accède pas aux données patients ni à l’agenda. Le médecin crée les articles puis le modérateur les publie après revue. Aucun contournement d’identité n’est livré.

## Limites et validation
Notifications toujours désactivées ; les envois prestataires et les sessions Access réelles ne sont pas testés par le build. Pas de purge automatique ni de sauvegarde programmée : prévoir les procédures du cabinet. Les contenus légaux préparatoires restent à finaliser avec le responsable, en particulier le traitement du motif et du message. Les tests locaux ne prouvent pas l’état de la configuration distante : suivre la recette dans `UPDATE-REPO.txt` après déploiement.
