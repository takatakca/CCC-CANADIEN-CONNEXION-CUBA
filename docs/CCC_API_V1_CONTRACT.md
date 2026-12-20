# CCC — Contrat API /api/ccc/v1 (voie A, intégration CUBARESORT)

Statut : **contrat et squelette seulement, sans activation**. Projet NON FINALISÉ,
non certifié LIVE. Décision de Matt (2026-12-09 09:37 EST) : **(A) Intégration** —
voir `docs/CCC_DECISION_A_20261209.md` et `docs/CCC_DECISION_20261209.md`.

## Principe

- Le portail statique CUBARESORT est conservé. La route `/connexion/` mène à
  l'interface CCC séparée ; l'API `/api/ccc/v1` passe par un **proxy isolé**.
- Service Node sans dépendance (`server.mjs`), base PostgreSQL Coolify
  (schéma : `db/migrations/0001_ccc_tenant.sql`).
- Auth **TAKATAK, tenant CCC** ; pas de duplication CRM.
- **Aucun profil ni message n'est servi par ce squelette** : sans service
  configuré, toute route protégée répond `503 integration_unconfigured`.

## Authentification et tenant

- Authentification : jeton **TAK Auth** (`Authorization: Bearer …`).
- En-tête obligatoire : `X-CCC-Tenant: ccc` (appliqué par le proxy ; toute
  autre valeur est rejetée).
- Le vérificateur TAK Auth fournit un identifiant utilisateur non vide et le tenant issu de l’identité vérifiée. Une identité absente ou sans identifiant reçoit `401 unauthorized`. L’identité et l’en-tête doivent tous deux indiquer `ccc`. Sinon, le service répond `403 tenant_rejected` avant de lire le corps.
- Si le navigateur transmet `Origin` sur une route protégée configurée, les deux origines
  admises sont `https://cubaresort.ca` et `https://www.cubaresort.ca`. Une requête
  sans cet en-tête reste soumise à l’identité et au tenant. Le service livré
  garde les routes privées fermées avec `503 integration_unconfigured`.
- Chaque requête est filtrée par `tenant_id = 'ccc'` côté service ET
  verrouillée par contrainte `CHECK` en base (isolation tenant).
- Aucun identifiant, aucun secret n'est commité : `CCC_SHA` et
  `DATABASE_URL` passent par variables d'environnement.

## Endpoints

Base : `/api/ccc/v1`. Santé et version (publiques) : `GET /healthz` (200 `ok`),
`GET /version` (`app`, `version`, `sha` depuis `CCC_SHA` ou `dev`).

| Méthode | Chemin | Description |
|---|---|---|
| GET | `/capabilities` | Capacités : `version 1`, profils/messagerie `requires_server_configuration`, `payments: false` |
| GET | `/openapi.json` | Contrat OpenAPI (servi par `server.mjs`) |
| GET/POST | `/profiles` | Lister / créer un profil (18+, consentement versionné) |
| GET/PATCH/DELETE | `/profiles/{id}` | Lire / modifier / supprimer mon profil |
| GET/POST | `/consents` | Consentements versionnés (accorder, révoquer) |
| GET/POST/DELETE | `/blocks` | Blocage bidirectionnel |
| POST | `/reports` | Signaler un profil ou un message (modération) |
| GET | `/matches` | Matchs mutuels |
| GET | `/conversations` | Conversations (match mutuel requis) |
| GET/POST | `/conversations/{id}/messages` | Lire / envoyer un message |
| GET | `/entitlements` | Droits Basic / VIP / Ultra (matrice serveur) |

## Codes de statut

| Code | Sens |
|---|---|
| 200 / 201 / 204 | Succès |
| 400 `invalid_json` / `invalid_fields` | Corps ou champs invalides |
| 401 `unauthorized` | Authentification absente ou invalide |
| 403 `origin_rejected` / tenant invalide | Origine ou tenant refusé |
| 404 `not_found` | Route ou ressource introuvable (ou bloquée) |
| 405 `method_not_allowed` | Méthode non autorisée |
| 413 `too_large` | Corps > 16 Ko |
| 415 `json_required` | Corps non JSON |
| 429 | Quota dépassé (valeurs à fixer en configuration ; prévu, non activé) |
| 503 `integration_unconfigured` | Service / auth non configuré |
| 500 `internal_error` | Erreur interne (sans détail divulgué) |

Réponses : JSON seulement, `Cache-Control: no-store`,
`X-Content-Type-Options: nosniff`. Corps limité à **16 Ko**.
Les requêtes POST et PATCH attendent un objet JSON en UTF-8. La suppression
du profil peut se faire sans corps. Une méthode refusée renvoie l’en-tête `Allow`.

## Proxy de référence et contrôle public

Le fragment nginx [ccc-proxy.conf](../deploy/ccc-proxy.conf) s’insère dans un bloc
`server` avec un groupe amont privé `ccc_api` défini par l’opérateur.
La CI utilise [un serveur isolé](../tests/proxy.conf). Le fragment limite le routage à
`/api/ccc/v1/`, fixe le tenant et rejette toute autre valeur explicite. Le jeton,
l’origine, le type de contenu et la clé d’idempotence sont transmis. Les témoins
du portail et les identifiants supplémentaires fournis par le client sont écartés.
Le raccordement au portail attend l’autorisation de Matt.

`CCC_EXPECTED_PORTAL_SHA=<SHA complet de main CUBARESORT> npm run verify:live`
effectue six GET anonymes par hôte. Relever le SHA complet de la ref Git `main`
CUBARESORT indépendamment du manifeste public avant d'exécuter la commande
(remplacer le paramètre indicatif par les 40 caractères hexadécimaux).
La sonde compare la santé du portail, le SHA attendu sur les deux hôtes,
les empreintes de la page `/connexion/`, les capacités et le contrat public,
et exige sur `/profiles` un refus 503 JSON `integration_unconfigured` avec
`no-store` et `nosniff`. Une valeur SHA absente/invalide ou un écart produit
le code de sortie 1. Cette recette vise exclusivement l’état désactivé :
la recette authentifiée, le SHA privé CCC et le reçu de livraison restent nécessaires.

## Idempotence prévue avant activation

OpenAPI déclare la clé des POST et le proxy la transmet. La persistance et le
rejeu des réponses restent à réaliser avec les traitements autorisés.

- Les `POST` acceptent l'en-tête `Idempotency-Key`. Rejouer la même clé
  avec le même corps ne crée pas de double effet ; la réponse d'origine
  est rejouée.
- Clés conservées côté serveur (durée à fixer en configuration, 24 h
  par défaut proposée) ; jamais côté client seul.

## Webhook (futur, non implémenté)

- Événements (abonnement, révocation, signalement) signés **HMAC-SHA256**
  (secret par variable d'environnement, jamais commité), horodatés,
  idempotents (clé d'événement unique, déduplication côté récepteur).
- Aucun webhook n'est actif dans ce lot ; le prestataire de paiement et
  l'éligibilité Canada/Cuba doivent être vérifiés avant toute activation.

## Quotas et abus

- Quotas par profil et par tenant (recherche, messages, signalements) —
  valeurs à fixer en configuration ; dépassement : `429`.
- Protection anti-abus : blocage bidirectionnel respecté par chaque
  lecture/écriture, signalement et modération, aucun profil fictif public.

## Localisation

- **Désactivée par défaut.** Ville/région approximative seulement,
  retrait immédiat, pas de coordonnées précises publiques, pas de suivi
  passif, pas de carte temps réel des utilisateurs.

## 18+ et droits des personnes

- **18+ seulement** : contrainte `profiles_adult_only` en base
  (naissance ≤ aujourd'hui − 18 ans) ; vérification d'âge par prestataire
  à valider avant activation.
- Consentement **versionné** avant tout tracking ou traitement ;
  révocation immédiate.
- Droits : accès, rectification, suppression (`DELETE /profiles/{id}`),
  rétention limitée — politique FR/EN/ES et responsable confidentialité
  à publier avant toute collecte.
- **Aucune collecte de données** dans ce lot ; aucun faux profil ;
  aucune donnée d'exemple.

## Abonnements

- Tiers Drive : Basic 9,99 $, VIP 29,99 $, Ultra 49,99 $ / mois —
  **aucun tarif activé**, à valider en configuration.
- Matrice serveur seulement ; aucun paiement agent ; SMTP uniquement,
  aucun Resend/MongoDB ; aucun rabais inventé.
- Règle de gratuité (résidents et touristes en consultation, guide
  chatbot historique) : exigence à réconcilier dans la décision produit.
