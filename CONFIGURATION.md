MISE À JOUR v0.5 : lire DÉMARRER-v05.md EN PREMIER. Les instructions ci-dessous concernent le socle v0.4. Votre 0004 est déjà appliquée : ne pas la rejouer. Seule 0005 est nouvelle pour cette installation.

# Configuration v0.4

Conserver le Worker, la D1 et les secrets existants. Lire UPDATE-REPO.txt avant déploiement.

| Paramètre | Valeur / fonction |
|---|---|
| Worker | cms-cms |
| DB | D1 dermatologue-tanger-cms, ID existant dans wrangler.jsonc |
| SITE_URL | https://cms-cms.jkharchafi.workers.dev, sans slash final |
| BOOKING_ENABLED | true, réglage actuel conservé |
| AGENDA_ENABLED | true, migrations précédentes déjà appliquées |
| CLINICAL_ENABLED | true après migration 0004 et recette ; false pour désactiver le module |
| LEGAL_READY | true reprend votre réglage, pas une nouvelle validation juridique |
| NOTIFICATIONS_ENABLED | false |
| TURNSTILE_SITE_KEY | clé publique existante, non redéfinie dans wrangler |
| TURNSTILE_SECRET_KEY | Secret existant, ne pas remplacer |
| RATE_LIMIT_SALT | Secret existant anti-abus |
| CF_ACCESS_ISSUER | Issuer existant de l’équipe Cloudflare Access |
| CF_ACCESS_AUD | Audience existante de l’application protégeant l’administration |
| CMS_ROLES_JSON | Mapping existant e-mail en minuscules vers doctor, secretary ou moderator |

keep_vars=true conserve les variables du tableau de bord non redéfinies. Les variables explicitement présentes dans wrangler reprennent leur valeur du dépôt à chaque déploiement. Tous les secrets restent dans Cloudflare, aucun dans Git.

L’application Access doit protéger /admin, /admin/* et /api/admin/* sur chaque domaine réellement utilisé. Ne pas protéger tout le site patient. Le Worker refuse lui-même les API administratives sans JWT signé valide et rôle autorisé. Le modérateur reste exclu du module clinique. Le secrétariat ne peut pas lire les consultations ni générer leurs documents.

## Installation D1
Sauvegarde et test sur copie avant toute opération. Pour la base v0.3.1 existante : appliquer UNIQUEMENT migrations/0004_clinical_workspace.sql, une seule fois. Ne pas exécuter db:remote ou migrations apply si le suivi CLI initial n’a pas été établi. Ne pas modifier les tables appointments/articles existantes.

## PDF
Génération locale dans le navigateur : pdf-lib, fontkit et JsBarcode installés dans le package-lock ; police DejaVu servie par le Worker avec sa licence. Aucun CDN ni service PDF externe. Pas de R2 ni de fichier archivé. D1 conserve les données des versions validées et de chaque génération.

Identité dans shared/clinical-validation.js : Dr Yassir Chaibi, DERMATOLOGUE, INPE 145256302, adresse et téléphone fournis. Code 128 imprimé avec le numéro lisible, cachet/signature vierges. Les prescriptions sont en français ; la lisibilité des noms multilingues et des mises en page longues doit être vérifiée dans les PDF et sur papier avant usage.

## Dépendances futures
Aucun abonnement médical externe, référentiel officiel, connexion mutuelle ou envoi automatique supplémentaire activé. Les identifiants d’envoi Resend/WhatsApp existants restent inutilisés tant que NOTIFICATIONS_ENABLED=false. Les modèles CNSS/CNOPS/MGPAP sur fond officiel et leurs plans de champs ne sont pas livrés comme exports réglementaires : seule une préparation NON OFFICIELLE est proposée.

Définir les durées de conservation des dossiers, versions, événements et sauvegardes, puis implémenter une procédure approuvée de suppression et de restauration. Aucun effacement automatique dans cette version.
