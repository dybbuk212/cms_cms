# Paramètres Cloudflare

Ne pas transmettre leurs valeurs réelles ici. Les configurer dans l’environnement Production et, séparément, Preview si nécessaire.

| Nom | Type conseillé | Usage |
|---|---|---|
| DB | Binding D1 | Base créée avec la migration fournie |
| SITE_URL | Texte | Conserver `https://cms-cms.jkharchafi.workers.dev` pour cette livraison fonctionnelle |
| CF_ACCESS_ISSUER | Secret ou texte | Issuer exact de votre équipe Access |
| CF_ACCESS_AUD | Secret ou texte | Audience de l’application Access protégeant les routes admin |
| CMS_ROLES_JSON | Secret | JSON e-mail → `doctor`, `secretary` ou `moderator` |
| RATE_LIMIT_SALT | Secret | Longue chaîne aléatoire privée pour le hachage IP anti-abus |
| TURNSTILE_SITE_KEY | Texte | Clé publique du widget autorisé sur le vrai domaine |
| TURNSTILE_SECRET_KEY | Secret | Clé privée de vérification serveur |
| RDV_FROM | Texte ou secret | Expéditeur réellement vérifié dans Resend |
| RDV_TO | Secret | E-mail du secrétariat |
| DOCTOR_EMAIL | Secret | E-mail du médecin |
| RESEND_API_KEY | Secret | Clé privée d’envoi Resend |
| WHATSAPP_TOKEN | Secret | Jeton privé WhatsApp Business Platform |
| WHATSAPP_PHONE_NUMBER_ID | Secret ou texte | Identifiant Meta du numéro, pas le numéro lui-même |
| WHATSAPP_GRAPH_VERSION | Texte | Version Graph API supportée, format `vN.N` |
| WHATSAPP_TEMPLATE_FR | Texte | Nom exact du modèle FR approuvé, un paramètre de corps |
| WHATSAPP_TEMPLATE_AR | Texte | Nom exact du modèle AR approuvé, un paramètre de corps |
| WHATSAPP_LANGUAGE_FR | Texte | Code exact de langue du modèle (par défaut `fr`) |
| WHATSAPP_LANGUAGE_AR | Texte | Code exact de langue du modèle (par défaut `ar`) |
| LEGAL_READY | Texte | `false` jusqu’aux validations réelles |
| AGENDA_ENABLED | Texte | `true` uniquement après application de `0002_agenda.sql` et saisie des rendez-vous/absences du cabinet |
| BOOKING_ENABLED | Texte | `false` jusqu’à l’ouverture approuvée |
| NOTIFICATIONS_ENABLED | Texte | `false` jusqu’aux tests d’envoi approuvés |

Aucune durée de conservation n’est imposée par défaut et aucune purge des demandes n’est automatisée. Définir une politique approuvée et une procédure de suppression avant ouverture. `CMS_EDITOR_EMAILS` n’est pas lu par cette version ; utilisez `CMS_ROLES_JSON`.

Les secrets de votre capture ne sont pas accessibles dans cette conversation : leurs valeurs ne sont ni copiées ni devinées dans le projet. Aucun secret n’est intégré au client React. La clé publique Turnstile est transmise par /api/config.


## État de cette mise à jour v0.3
Worker cms-cms et base dermatologue-tanger-cms existants. Le binding DB et son ID réel sont déjà inscrits dans wrangler.jsonc. BOOKING_ENABLED et LEGAL_READY restent true comme dans votre configuration communiquée ; NOTIFICATIONS_ENABLED reste false. SITE_URL reste https://cms-cms.jkharchafi.workers.dev pour ne pas casser les envois actuels. Conserver les secrets et le widget public actuels dans Cloudflare. keep_vars=true préserve les variables de tableau de bord non redéfinies, notamment TURNSTILE_SITE_KEY. Aucun secret n’est ajouté dans le code. Ne pas recréer la base ni rejouer sa migration initiale pour cette mise à jour.

## Migration agenda obligatoire
Lire UPDATE-REPO.txt : sauvegarder et exécuter seulement migrations/0002_agenda.sql une fois dans la console de la base existante AVANT déploiement. Ne pas utiliser migrations apply contre cette base initialisée manuellement et ne jamais rejouer 0001_initial.sql. Les anciens rendez-vous/demandes sont conservés.

## v0.3.1 — détails de la demande
Sur votre base où v0.3 est déjà appliquée, exécuter seulement 0003_appointment_details.sql, une seule fois, après sauvegarde et contrôle des colonnes. Ne pas rejouer 0002. Cette étape ne modifie aucun secret ni indicateur Cloudflare. Motif et message restent dans l’espace patient sécurisé du médecin et du secrétariat, jamais dans les notifications génériques.
