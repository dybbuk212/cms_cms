# Vérifications de la version Workers

- npm ci exécuté depuis le lockfile : installation réussie ; zéro vulnérabilité signalée par npm à la vérification.
- Quinze tests ciblés réussis : configuration fermée, origine, identité non signée, rôles, échappement HTML, taille de requête et JSON invalide.
- Build React et pré-rendu français/arabe réussis.
- `wrangler deploy --dry-run` avec Node 22 : bundle Worker et assets valides, pas d’erreur de point d’entrée. Ce contrôle ne contacte pas le compte cible et ne prouve pas ses autorisations.
- Aucun déploiement distant ni envoi réel effectué. La base D1 et les identifiants réels doivent être fournis par le propriétaire.
- Recette complète Access, rôles réels, D1 distant, Turnstile sur le vrai domaine, modèles WhatsApp et réceptions e-mail/WhatsApp : à réaliser avant activation.

Cette version ne prétend pas être un logiciel médical certifié ni une solution juridiquement approuvée.
