# Vérification v0.2

- 18 tests automatisés réussis : contrôles API et accès, routage Worker, partage du chargeur Turnstile et diagnostics traduits.
- Build React et pré-rendu FR/AR réussis ; le mode aperçu est désactivé explicitement dans les builds de production.
- Packaging Worker avec `wrangler deploy --dry-run` réussi et binding DB attendu identifié. Aucun déploiement distant effectué par l’assistant.
- Aperçu HTML testé avec Chromium : recherche, fermeture Échap, informations, bascule FR/AR, menu mobile RTL, liens légaux et formulaire simulé. Aucune erreur JavaScript détectée dans ce parcours d’aperçu.
- Aucune migration ajoutée, aucun changement de schéma, aucune suppression de données ou modification distante de secrets.

À tester après déploiement : session Access réelle existante, récupération des demandes/articles existants, contrôle Turnstile réel sur le domaine autorisé et enregistrement d’une demande fictive. La réussite de Turnstile ne peut pas être garantie par le build ni par un aperçu HTML local.

E-mails/WhatsApp restent désactivés. Aucune nouvelle validation médicale, légale ou de performance SEO n’est prétendue. Les pages légales préparatoires et contenus démonstratifs restent à finaliser selon les pratiques réelles du cabinet.
