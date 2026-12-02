# Vérification supplémentaire v0.3.1

- 27 tests Node, build FR/AR et simulation Wrangler réussis.
- API + SQLite en mémoire : stockage motif/message, normalisation du numéro local, rejet d’e-mail absent, motif inconnu ou message trop long ; contrôles d’agenda existants conservés.
- Migration 0003 additive : anciens dossiers conservés avec valeurs vides.
- Chromium avec API et Turnstile simulés : blocage de l’étape 1 si e-mail/motif absents, envoi des champs restaurés et numéro +212, versions FR/AR, menu légal et retour en haut. Aucune erreur JavaScript dans le parcours testé.
- Aucun déploiement ni modification distante. Recette réelle requise après application unique de 0003 et déploiement.

# Vérification v0.3

Réalisé localement, sans modification distante :
- Build React et pré-rendu FR/AR, six pages légales avec menu partagé.
- 25 tests Node de v0.3 : accès, rôles, routage, Turnstile, horaires, dimanche fermé, samedi, fuseau Casablanca/Ramadan, exclusion des créneaux occupés, aucune donnée patient dans les disponibilités publiques.
- Intégration API + SQLite réel en mémoire : demande enregistrée avec heure souhaitée, coexistence des demandes en attente, idempotence, rejet Turnstile, exclusion après confirmation, conflit HTTP 409, libération après annulation.
- Test SQL en mémoire : migration additive conserve les demandes existantes ; triggers insert/update, chevauchement partiel, fuseaux équivalents, rendez-vous adjacent, absence, annulation et déblocage.
- Chromium avec API et Turnstile simulés : formulaire 3 étapes et envoi de l’heure, conservation du nom/téléphone, retour en haut, menus/recherche sur les six pages légales, arabe RTL mobile sans débordement, onglet agenda du CMS. Aucune erreur JavaScript sur ce parcours. Ces simulations ne constituent pas un test de Turnstile distant ni d’une vraie session Access.
- Wrangler deploy --dry-run réussi avec le binding D1 existant et AGENDA_ENABLED=true. Aucun déploiement distant effectué.

À faire avant/après installation :
1. Sauvegarde puis mise à jour D1 unique avec 0002_agenda.sql, sans réinitialisation.
2. Déployer sur le même Worker, vérifier les demandes et articles existants.
3. Tester les identités réelles médecin et secrétaire ; le modérateur doit rester exclu de l’agenda.
4. Importer manuellement les rendez-vous déjà pris ailleurs et saisir les absences avant d’annoncer les disponibilités.
5. En production avec données fictives : créer une demande, confirmer dans l’agenda, constater la disparition publique du créneau, annuler et constater sa réapparition, tester un blocage et sa suppression.
6. Vérifier les six pages légales FR/AR et Retour en haut après Ctrl+F5.

Notifications restent désactivées. Pas d’audit SEO ou de changement de domaine dans cette version. Pas de nouvelle certification légale ni de validation médicale revendiquée.
