# CCC — Intégration voie A : handoff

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
- `.github/workflows/ccc-ci.yml` : **préparé en local, NON POUSSÉ — blocage**
  (voir « Blocage » ci-dessous) : push/PR, Node 22, `npm run validate`.
  Le fichier existe en local ; sans lui, **aucune CI ne tourne sur la PR**.
- `Dockerfile.coolify` : `node:22-slim`, utilisateur non root, port 8080,
  `HEALTHCHECK /healthz`, aucun secret.
- `WORKLOG.md` : **non touché** — le travail est déjà revendiqué sur main
  (ligne active « Décision A de Matt », 2026-12-09).

## Blocage : workflow CI non poussé (2026-12-09)

- Le fichier `.github/workflows/ccc-ci.yml` (Node 22, `npm run validate`)
  est prêt en local mais **n'a pas pu être poussé** : l'intégration GitHub
  utilisée retourne `403 Resource not accessible by integration` sur
  `POST /git/trees` dès qu'un fichier `.github/workflows/*` fait partie
  de l'arbre (vérifié : poussée seule du workflow → même 403 ; les 8
  autres fichiers ont poussé sans problème). Cause probable : le jeton
  d'intégration n'a pas la permission `workflows`.
- Conséquence : **aucune CI ne tourne sur la PR** tant que le workflow
  n'est pas déposé par une voie disposant de la permission `workflows`
  (poussée git avec un jeton adéquat, ou dépôt direct par le propriétaire).
- La validation locale reste verte (`npm run validate`, 11/11 tests) ;
  elle ne remplace pas la CI.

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
