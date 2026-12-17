# CCC — Intégration voie A : handoff

## Relève de production — 12 décembre 2026 à 17 h 35 HE

**CCC fusionné et validé en CI. Production CCC à certifier.** La PR nº 1 est
fusionnée sur `main` au SHA `6dccf086284dc6eba72e8513ed87d1bf32ce00bc`. Les deux jobs du run
[49016609285](https://github.com/takatakca/CCC-CANADIEN-CONNEXION-CUBA/actions/runs/49016609285) ont réussi.
Les journaux confirment 25 tests, le redémarrage de l’image, le proxy isolé
et la restauration PostgreSQL 16. Les 25 tests ont aussi été rejoués localement.

### Preuves publiques et reçus

| Vérification | Résultat |
| --- | --- |
| Portail sur apex, www et GitHub Pages | Même SHA `4e55e5b783846add0e85e389787d6c9e799576da`, identique au `main` CUBARESORT. Les 34 empreintes SHA-256 correspondent sur chacun des trois hôtes. |
| Santé du portail sur apex et www | `/healthz` et `/release.json` répondent 200. |
| Exposition CCC sur apex et www | `/connexion/`, `/api/ccc/v1/capabilities` et `/api/ccc/v1/openapi.json` répondent 404 HTML sur chacun des deux hôtes. `connexion/index.html` est absent du manifeste et du `main` CUBARESORT. |
| Déploiements GitHub pour le dépôt CCC | Liste vide. La CI du dépôt exécute les tests et la construction, sans étape de livraison. |
| Déploiements GitHub pour le SHA du portail | L’entrée `8328097639` correspond à GitHub Pages. L’entrée `8328096735`, libellée Production, a été créée par Vercel. |
| Reçus Coolify VPS2 et recette authentifiée | Le [ticket CUBARESORT nº 19](https://github.com/takatakca/CUBARESORT.CA/issues/19) reste ouvert pour le reçu natif et l’événement GitHub App. Aucun reçu authentifié CCC n’a été observé. |

### Chemin de validation restant

1. Identifier dans une session opérateur autorisée une application Coolify
   **existante** reliée au dépôt CCC et à `main`. Relever son identifiant,
   l’hôte, le réseau privé et la source. Le service identifié dans le ticket
   nº 19 est celui du portail CUBARESORT. Tant que la cible CCC n’est pas
   confirmée et accessible sans saisie de secret, aucune mise en production
   de CCC n’est possible dans ce périmètre.
2. Sur la cible CCC autorisée, confirmer `Dockerfile.coolify`, le port
   interne `8080`, la santé `/healthz` et le SHA exposé par `/version`.
   Documenter le SHA courant et l’image de repli. Relever le reçu natif
   avec l’identifiant du déploiement, la cible, le SHA, l’heure et l’état.
   Pour le portail VPS2, relever en plus l’événement GitHub App main-push
   ordinaire et le reçu correspondant à la même application.
3. Après le feu vert par élément pour le portail, publier la page
   `/connexion/` au manifeste et raccorder le préfixe `/api/ccc/v1/`
   au service privé. Exécuter `npm run verify:live` et relever un code 0
   sur la recette publique en état désactivé. Contrôler à nouveau après
   redémarrage. Le SHA du portail et le SHA du service CCC sont des preuves
   distinctes.
4. Confirmer la base PostgreSQL 16 privée et la restauration avant
   l’application des migrations. SMTP et TAK Auth demeurent réservés au
   propriétaire. La branche fusionnée garde les traitements privés fermés
   avec `503 integration_unconfigured`. Les parcours authentifiés et leurs
   reçus dépendent des traitements activés, du tenant et des validations de
   confidentialité, d’âge et de prestataire. Les exemples et les seuls
   contrôles CI ne constituent pas des reçus LIVE.

Cette reprise n’a modifié ni l’application de production ni son routage.

## 11 décembre 2026 au soir — vérifications indépendantes

La PR nº 1 est ouverte. Les connecteurs GitHub et Drive ont permis de reprendre le suivi.
Le dernier résultat de CI par révision est consigné dans la PR.

**Exposition publique.** Le 11 décembre à 23 h 47 HE, les deux hôtes du portail ont répondu
200 sur `/healthz` et `/release.json`, avec la même révision `4e55e5b783846add0e85e389787d6c9e799576da`.
Sur chaque hôte, `/connexion/`, `/api/ccc/v1/capabilities` et `/api/ccc/v1/openapi.json`
ont répondu 404 en HTML. Le manifeste omet `connexion/index.html`.
La commande `npm run verify:live` permet de reproduire ce contrôle public.

**Vérifications isolées.** Les 25 tests Node passent sous 22 et 24. Le proxy de référence
a été vérifié localement avec nginx 1.26.3 et Node 22, y compris après redémarrage.
La seconde migration a été rejouée sur PostgreSQL 16.16. Un essai concurrent avec trois
connexions a confirmé le refus d’un envoi après blocage sous READ COMMITTED et une erreur
de sérialisation sous REPEATABLE READ et SERIALIZABLE. Cet essai concurrent est distinct
de la suite SQL transactionnelle intégrée à la CI.

**Approbations et dépendances.** La note Drive nº 9 réserve à Matt la revue humaine,
le feu vert de la page du portail, la fusion et le déploiement. L’opérateur doit confirmer
PostgreSQL Coolify, SMTP, le tenant TAK Auth CCC, le proxy privé et le reçu VPS2.
Le [projet de politique FR/EN/ES](CCC_PRIVACY_DRAFT.md) reste à valider avec les
coordonnées du responsable, les durées, les procédures et les prestataires.
L’âge, les consentements, la modération et les conditions juridiques restent à approuver.
Les traitements des ressources privées, le rejeu des requêtes, les quotas, le webhook et la
recette de bout en bout suivront ces validations. L’API déployable conserve le refus 503.
La production CCC reste à certifier.

## 2026-12-11 09:18 EST — follow-up continuation audit

### Current GitHub state

- CCC PR [#1](https://github.com/takatakca/CCC-CANADIEN-CONNEXION-CUBA/pull/1) remains **open, unmerged and awaiting an approved review**. Current head: `51262029252328216e9a6d46741e216542ca3857` (12 commits; base `main` `43e3f5de30dcd9361e8ba4d0cf60f651f0b65650`). The latest `validate` and `migration` jobs succeeded in Actions runs [48733155969](https://github.com/takatakca/CCC-CANADIEN-CONNEXION-CUBA/actions/runs/48733155969) and [48733151381](https://github.com/takatakca/CCC-CANADIEN-CONNEXION-CUBA/actions/runs/48733151381); the Cursor approval-agent check is neutral, not an approval.
- The API remains an intentionally unactivated skeleton. `server.mjs` exposes health/version/capabilities/OpenAPI; no profile, consent, block, report, match, conversation, message or entitlement handlers are implemented. Protected resource routes return `503 integration_unconfigured` until a real service and authentication adapter exist. No merge or production action is justified by CI success alone.
- CUBARESORT `main` remains `4e55e5b783846add0e85e389787d6c9e799576da`. Its only open documentation PR relevant to the latest LIVE audit is [#21](https://github.com/takatakca/CUBARESORT.CA/pull/21), still draft. [Issue #19](https://github.com/takatakca/CUBARESORT.CA/issues/19) remains open; the native VPS2 Coolify receipt and proof of normal GitHub App main-push webhook delivery are still required. The current branch listing contains no `feat/ccc-connexion-a` branch.
- Do not treat the direct `/connexion/` URL as a confirmed 404: the web retrieval path could not retrieve that route. The public homepage snapshot retrieved 2026-12-11 (search index marks its crawl as six days old) shows no `/connexion/` navigation entry and states that the site is editorial, has no real-time availability, and performs no online reservations or transactions. Its planning interaction is a local draft; internal orders, dispatch and payments are not active. Re-probe using an authorized browser/operator path before claiming current route HTTP status.
- The same public homepage snapshot displays Canada's “avoid non-essential travel” advisory. The current Government of Canada Cuba page continues to show that risk level, citing shortages of fuel, electricity and basic necessities; its indexed detailed page lists a last update of 2026-09-09. Keep the official link visible and revalidate it before future publication: https://travel.gc.ca/destinations/cuba.
- Competitor benchmark refreshed against JALF's public pages: detailed search, Clic-Match, same-day availability, events, assistant, private messaging, webcams, feed, forums, photo galleries and stories; public membership page lists Free, VIP and VIP GOLD tiers. Do not claim feature parity for CCC; no exact competitor price comparison was verified in this pass. Sources: https://jalf.com/fr/fonctionnalites and https://m.jalf.com/fr/abonnements.
- Google Drive was checked through plugin discovery: Google Drive is `DISABLED_BY_ADMIN` with installation unavailable. No connected Drive write action is exposed, so no Drive document could be updated in this session. This is an administrative availability blocker, not a missing Drive file. No email was sent or drafted.

### Remaining blockers — unchanged

1. Approved human review of CCC PR #1.
2. Explicit owner authorization for the `/connexion/` implementation in CUBARESORT; this continuation did not override the earlier execution gate.
3. Authorized operator provisioning/configuration of dedicated PostgreSQL, SMTP-only delivery, TAK Auth tenant CCC and isolated proxy.
4. Resource handlers and their security controls, following privacy, age, consent, moderation and legal/provider approval.
5. CUBARESORT VPS2 native deployment receipt and routine webhook-delivery proof; authenticated end-to-end tests, final SHA checks and LIVE certification.
6. Google Drive integration must be enabled by the workspace administrator before the seven CCC source notes or the project handoff can be updated in Drive.

No code, secrets, data, DNS/MX, Coolify resources, accounts, purchases, bookings, payments, merge, deployment or activation were changed. CCC remains **NOT FINALIZED / NOT CERTIFIED LIVE**.


## 2026-12-11 — Fresh continuation audit (read-only)

### Verified GitHub state

- Existing branch: `feat/ccc-api-v1-a`; existing PR [#1](https://github.com/takatakca/CCC-CANADIEN-CONNEXION-CUBA/pull/1) remains open and unmerged. API code commit `91cf18def442c3aca6bdf0617ee6228d07d08ccb` is unchanged; this session added documentation-only audit updates to the same branch. Consult the live PR metadata for the current branch head.
- GitHub Actions run [48662761041](https://github.com/takatakca/CCC-CANADIEN-CONNEXION-CUBA/actions/runs/48662761041) is completed successfully: both `validate` and `migration` checks succeeded. The migration job exercised PostgreSQL 16 in CI, applied the migration twice, restored to a second CI database, and verified nine tables with zero profiles.
- No approved review is recorded. The two Claude review attempts are `COMMENTED`, explicitly skipped because the organization had no extra usage available; they are not approvals.
- Re-read `server.mjs`, `tests/api.test.mjs`, `CCC_API_V1_CONTRACT.md`, `CCC_DB_SCHEMA.md`, the migration, Dockerfile and workflow. This remains a deliberately unactivated skeleton: public health/version/capabilities/OpenAPI only; protected resources return 503 while service/auth are absent; resource handlers and production adapters are not implemented. No profile or message is served.

### CUBARESORT dependency

- Portal repository: [takatakca/CUBARESORT.CA](https://github.com/takatakca/CUBARESORT.CA), current `main` remains `4e55e5b783846add0e85e389787d6c9e799576da`.
- Existing documentation PR [#21](https://github.com/takatakca/CUBARESORT.CA/pull/21) remains a draft on branch `docs/rotation-live-audit-2026-12-10`; its PR validation run `48666456939` succeeded. No merge was made.
- CUBARESORT issue [#19](https://github.com/takatakca/CUBARESORT.CA/issues/19) remains open. The latest owner-recorded public audit (2026-12-09 09:39 EST) reports exact main SHA on apex/www/Pages, 34/34 manifest entries, 5/5 sampled file digests and `/healthz` HTTP 200. The native VPS2 Coolify deployment receipt and routine GitHub App webhook-delivery proof are still absent.
- Fresh public release/health/connexion probes were inaccessible through the web retrieval tool in this session; that is a tool limitation, not evidence of outage. The connected Browser tool also reported that the originating browser context is required. No authorized Coolify session was available, so no operational inspection or deployment was attempted.
- The `/connexion/` portal page is still not built. The prior owner gate requires explicit authorization to execute its implementation in the CUBARESORT repository; this session did not treat the general continuation request as a substitute for that specific approval.

### Remaining blockers and safe next steps

1. Obtain an approved human review of PR #1; do not merge it on CI success alone.
2. Obtain explicit owner authorization for the `/connexion/` implementation in CUBARESORT.
3. Provision and configure the dedicated PostgreSQL service, SMTP-only mail, TAK Auth tenant CCC and isolated proxy through authorized operator access.
4. Implement resource handlers only after the service/auth adapters and privacy, age, consent, moderation and legal/provider requirements are approved; then run authenticated end-to-end tests and capture native deployment plus full LIVE receipts.

No code, production configuration, secrets, DNS/MX, Coolify resources, accounts, payments, bookings or user data were changed. No merge, deployment, activation or email was performed. CCC remains **NOT FINALIZED / NOT CERTIFIED LIVE**.

Statut : **contrat et squelette construits en branche PR, sans activation**.
Projet NON FINALISÉ, non certifié LIVE. Décision de Matt (2026-12-09 09:37 EST) :
**(A) Intégration** — voir `docs/CCC_DECISION_A_20261209.md`.

## Ce qui est construit (branche `feat/ccc-api-v1-a`)

- `package.json` : `ccc-connexion`, privé, `type: module`, Node ≥ 20,
  scripts `start` / `test` / `check` / `validate`.
- `server.mjs` : Node http, **zéro dépendance**, handler composable
  `createCccApiHandler({ authenticate, service })` (patron CUBARESORT
  `server/api.mjs`) : `GET /healthz` (200 ok), `GET /version` (sha depuis
  `CCC_SHA` ou `dev`, aucun secret), `GET /api/ccc/v1/openapi.json`,
  `GET /api/ccc/v1/capabilities` (version 1, profils/messagerie
  `requires_server_configuration`, `payments: false`) ; toute autre route
  `/api/ccc/v1/*` → `503 integration_unconfigured` sans service,
  `401 unauthorized` si auth requise et absente, `404 not_found`, JSON
  seulement, limite corps 16 Ko, en-têtes `no-store` + `nosniff`.
  **Aucun endpoint ne retourne de profils ou de messages.**
- `docs/CCC_API_V1_CONTRACT.md` : contrat complet (auth TAK Auth tenant CCC,
  en-tête `X-CCC-Tenant: ccc`, endpoints, codes, idempotence, webhook signé
  futur, quotas, localisation désactivée par défaut, 18+, droits des personnes).
- `db/migrations/0001_ccc_tenant.sql` : migration transactionnelle,
  9 tables (`profiles`, `consents`, `blocks`, `reports`, `matches`,
  `conversations`, `messages`, `entitlements`, `audit_events`), contraintes
  (isolation tenant, adulte seulement, consentement versionné, blocage
  bidirectionnel), index, **aucun INSERT**, aucune donnée d'exemple.
- `docs/CCC_DB_SCHEMA.md` : application avec `psql "$DATABASE_URL"`,
  jamais de `DATABASE_URL` commité.
- `tests/api.test.mjs` : `node:test`, handler direct + HTTP réel sur port
  éphémère (healthz, version, capabilities, 401, 503, 404, 400, 413, 415,
  openapi.json, SQL 9 tables sans INSERT).
- `.github/workflows/ccc-ci.yml` est publié sur la branche depuis le 10 décembre. Les jobs `validate` et `migration` couvrent Node 22, l’image Coolify, son redémarrage, la migration PostgreSQL 16 appliquée deux fois et la restauration dans une seconde base CI. Le résultat de chaque exécution figure dans la PR.
- `Dockerfile.coolify` utilise Node 22, un utilisateur non privilégié et un contrôle de santé HTTP.
- Le contrôle d’accès compare le tenant issu de l’identité vérifiée au tenant transmis par le proxy. Les deux doivent valoir `ccc`. Le contrat OpenAPI décrit les paramètres et les routes publiques. Les 14 tests passent localement sous Node 22.23.2 et 24.22.3.
- En vérification locale, PostgreSQL 16.16 a accepté la migration deux fois. Une copie physique à froid a été rouverte séparément avec les neuf tables, zéro profil et la même empreinte des contraintes. Cette vérification concerne uniquement une base isolée.

## Ce qui n'est PAS construit (blocages explicites)

- **Base PostgreSQL non provisionnée** (Coolify, accès opérateur requis).
- **SMTP non configuré** (SMTP uniquement, aucun Resend/MongoDB).
- **Tenant TAK Auth CCC non créé** ; proxy isolé `/api/ccc/v1` non branché.
- **Aucun paiement / abonnement activé** (matrice serveur seulement ;
  tarifs Basic 9,99 $ / VIP 29,99 $ / Ultra 49,99 $ non activés).
- **Aucun contenu adulte / média** (PPV, webcam, live streaming) :
  validation juridique, consentement, âge et prestataire nécessaires.
- **Aucune localisation live** (carte temps réel hors activation).
- **Aucune réservation** sans fournisseur autorisé.
- Politique de confidentialité FR/EN/ES + responsable confidentialité :
  à publier avant toute collecte.
- Validation juridique et prestataire (âge, consentement, paiements
  Canada/Cuba) : à faire.

## Cause de l'échec Coolify/live CUBARESORT — déjà inspectée

Run `47666432738` (Coolify/live), inspecté le 2026-12-09 09:39 EST
(`docs/CCC_DECISION_A_20261209.md`) : le job Docker a passé ; le job LIVE
a échoué après 60 vérifications parce que `cubaresort.ca` et `www`
servaient l'ancien SHA `dcbed81a` (déploiement VPS2 en retard, **pas une
erreur de build** ; sslip.io 418). Pages (`47666432802`) : succès.
État LIVE vérifié le même jour : apex et www servent le main courant
`4e55e5b7`, 34/34 assets identiques, `/healthz` 200 ok — **le LIVE est
à jour**. Rien à corriger depuis ce dépôt CCC : aucun push main, aucun
déploiement dans ce lot. **Reçu natif de déploiement toujours manquant**
(issue CUBARESORT #19 reste ouverte).

## Lancer en local

```sh
npm run validate   # check + tests, tout doit être vert
npm start          # port 8080 (PORT pour changer)
curl http://127.0.0.1:8080/healthz
curl http://127.0.0.1:8080/api/ccc/v1/capabilities
```

## Prochaines étapes

1. CI verte sur la PR, revue, puis fusion seulement après revue et gate LIVE.
2. Provisionner PostgreSQL + SMTP + tenant TAK Auth CCC.
3. Brancher le proxy isolé `/api/ccc/v1` (CUBARESORT, branche
   `feat/ccc-connexion-a`, page `/connexion/`).
4. Implémenter les routes ressources derrière le handler (service +
   authentification réels), puis recette du socle commun
   (isolation tenant, 401, blocage, consentement, suppression, webhook,
   migrations, mobile, trois langues, accessibilité).
5. Validation juridique / prestataire, puis certification LIVE complète.
