# CCC — décision A : intégration — 2026-12-09

Statut : DÉCISION PRISE, IMPLÉMENTATION EN COURS (branches PR). Projet NON FINALISÉ, non certifié LIVE.

## Décision de Matt

- 2026-12-09 09:37 EST, en réponse à la question A/B du lot de préparation : **(A) Intégration**.
- Voie A : conserver le portail statique CUBARESORT et son manifeste ; route `/connexion/` vers
  l'interface CCC séparée ; API `/api/ccc/v1` via proxy isolé ; service Node et PostgreSQL
  Coolify existant autorisé ; auth TAKATAK, tenant CCC ; pas de duplication CRM.
- Rollback : retirer la route et revenir au SHA précédent ; migrations compatibles,
  sauvegarde restaurée vérifiée.

## Notes relues (font foi, lettre par lettre)

- GitHub : `docs/CCC_DECISION_20261209.md` (commit 082e18e0), `WORKLOG.md`, `AGENTS.md`,
  `README.md` (titre seul, pas de code applicatif, pas de package.json) — dépôt CCC.
- GitHub : `README.md`, `docs/AGENT_HANDOFF.md`, `docs/PRODUCTION_CHECKLIST.md`, PR #18
  (neuf pages itinéraires FR/EN/ES), PR #20 (diagnostic SHA observé), issue #19 (P0 LIVE) —
  dépôt CUBARESORT.CA, main `4e55e5b783846add0e85e389787d6c9e799576da`.
- Drive, dossier `1rQYMF1RTtywoR8EpSI4EyFfigOGv_tpt`, 7 fichiers relus en entier le 2026-12-09 :
  1. Membership Plans ; 2. Feature Breakdown by Membership Tier ; 3. CCC Platform Navigation ;
  4. SnapchatStyle Location & Cuban Airport Integration ; 5. Visual Enhancements & Features ;
  6. Monetization Strategy ; 7. Final Summary.
  Tiers : Basic 9,99 $, VIP 29,99 $, Ultra (Gold) 49,99 $ mensuels — **aucun tarif activé**,
  à valider en configuration. Règle de gratuité (résidents et touristes en consultation,
  guide chatbot historique) : exigence à réconcilier dans la décision produit, pas un tarif activé.
- Jalf (public, dossier de décision) : recherche détaillée, Clic-Match, disponibilité,
  événements, assistant, messagerie, appels, fil, forums, favoris, blocage, certification,
  mode incognito. Certification déclarée par Jalf, pas une garantie d'identité ou d'antécédents.

## Cause de l'échec Coolify/live — INSPECTÉE le 2026-12-09 09:39 EST

- Run `47666432738` (Coolify/live) : le job Docker production (image, santé, intégrité,
  chemins privés) a PASSÉ ; le job LIVE obligatoire a ÉCHOUÉ après 60 vérifications parce que
  `cubaresort.ca` et `www.cubaresort.ca` servaient un `release.json` avec un SHA différent
  du main courant. Run Pages `47666432802` : succès.
- SHA servi à l'époque : `dcbed81a5de02c90d76ffe8f34473f06567afbd4` (release précédente vérifiée).
  Hôte sslip.io généré : HTTP 418. Ce n'était **pas une erreur de build**.
- Cause : déploiement VPS2 Coolify en retard / livraison webhook GitHub App non prouvée
  (ressource existante `ci7ltew4v50e4fwq63tfvtg6`, hôte `31.220.96.134`, port interne `8080`).
  Dernier état consigné avant cette vérification : issue #19, commentaire du 2026-12-07 02:02 EST
  (incident ouvert, preuve `dcbed81a`).

## État LIVE vérifié le 2026-12-09 09:39 EST (par Taktak, lecture seule)

- `https://cubaresort.ca/release.json` : HTTP 200, SHA `4e55e5b783846add0e85e389787d6c9e799576da`
  (= main courant), `builtAt` 2026-12-06T15:41:40Z.
- `https://www.cubaresort.ca/release.json` : HTTP 200, même SHA, même `builtAt`, md5 identique
  à l'apex (`fc5893a795bc3f9a5b86dbaed54284f4`).
- `https://takatakca.github.io/CUBARESORT.CA/release.json` : HTTP 200, même SHA
  (`builtAt` 2026-12-06T15:21:43Z, build Pages antérieur).
- Manifeste : 34/34 entrées d'assets identiques apex == www == Pages.
- Vérification octets : 5/5 fichiers contrôlés par SHA-256 correspondent au manifeste sur apex
  et www (`index.html`, `assets/app.js`, `assets/catalog.js`, `assets/hotels.js`, `assets/config.js`).
- `/healthz` : HTTP 200 `ok` sur apex et www.
- Conclusion : **le LIVE est à jour sur le main courant**. La récupération a eu lieu entre le
  2026-12-07 02:02 EST et le 2026-12-09 09:39 EST. **Reçu natif de déploiement toujours manquant**
  (aucun reçu consigné dans l'issue #19) : l'issue #19 reste ouverte jusqu'à ce que le reçu
  natif et le comportement normal du webhook sur un prochain push main soient prouvés.
- Conséquence : le gate « pas de changement du site avant choix et résolution CI » est levé
  pour travailler en **branches PR** (aucun push main, aucune fusion sans revue et CI verte).
  PR #18 et #20 restent ouvertes, non fusionnées.

## Implémentation voie A — tranche en cours (branches PR seulement)

1. CUBARESORT.CA, branche `feat/ccc-connexion-a` : page statique `/connexion/` FR/EN/ES
   (même patron que les pages guides : `scripts/connexion-pages.mjs`, build, sitemap,
   manifeste, serveur de prévisualisation, tests), lien depuis l'accueil, sans formulaire
   ni collecte de données. Contenu : présentation CCC, tiers à valider (non activés),
   règles de sécurité (18+, consentement, blocage, signalement, localisation désactivée
   par défaut, aucune coordonnée précise publique, aucun faux profil).
2. CCC-CANADIEN-CONNEXION-CUBA, branche `feat/ccc-api-v1-a` : contrat `/api/ccc/v1`
   (OpenAPI/contrat documenté), service Node sans dépendance (patron `server/api.mjs` de
   CUBARESORT : capacités, 503 tant que non configuré, 401 accès anonyme refusé),
   schéma PostgreSQL `db/migrations/0001_ccc_tenant.sql` (tables `profiles`, `consents`,
   `blocks`, `reports`, `matches`, `conversations`, `messages`, `entitlements`,
   `audit_events` ; migrations transactionnelles, contraintes tenant ; aucune donnée
   d'exemple, aucun faux profil), tests `node --test`, workflow CI.
3. Recette (socle commun du dossier de décision) : isolation tenant, accès anonymes refusés,
   blocage et révocation, consentement avant tracking, suppression, replay webhook,
   migrations et restauration, redémarrage, mobile 320/375/768, trois langues,
   accessibilité, santé et version SHA — preuves production sans transaction réelle agent.

## Hors activation dans ce lot (blocages explicites)

- Contenus adultes / monétisation média des notes Drive (PPV OnlyFans, webcam, live streaming,
  vidéo privée) : **hors activation** ; validation juridique, consentement, âge et prestataire
  nécessaires avant toute activation.
- Localisation live / carte Snapchat des utilisateurs en temps réel : **non activée** ;
  localisation désactivée par défaut, ville/région approximative seulement, retrait immédiat,
  pas de suivi passif.
- Abonnements et paiements : matrice serveur seulement ; **aucun paiement agent** ; vérifier
  éligibilité prestataire et règles Canada/Cuba avant activation ; SMTP uniquement, aucun
  Resend/MongoDB ; aucun rabais inventé.
- Réservation : pas de réservation sans fournisseur autorisé ; le portail reste éditorial
  (pas de moteur de réservation, pas d'inventaire, pas de prix).
- Dépendances non levées : provisionnement PostgreSQL Coolify, configuration SMTP, tenant
  TAK Auth CCC, politique de confidentialité FR/EN/ES + responsable confidentialité,
  validation juridique (Loi 25 / droits d'accès, rectification, suppression, rétention),
  reçu natif de déploiement VPS2 (issue #19), revues et fusions des PR.

## Reste à faire

- PR `feat/ccc-connexion-a` (CUBARESORT) et PR `feat/ccc-api-v1-a` (CCC) : tests locaux verts,
  CI verte, revue, puis fusion seulement après revue et gate LIVE vérifié sur le nouveau SHA.
- Provisionner PostgreSQL + SMTP + tenant TAK Auth CCC (accès opérateur Coolify requis).
- Validation juridique et prestataire (adultes, consentement, âge, paiements Canada/Cuba).
- Fermer l'issue #19 quand le reçu natif et le webhook main-push seront prouvés.
- Certification LIVE complète de l'intégration (recette §5 du dossier de décision).

— Taktak, 2026-12-09

## Suivi 2026-12-09 10:01 EST (lot A, suite)

- PR #1 ouverte (branche `feat/ccc-api-v1-a`, tête `2a943ecb392ac6fb69b2f8600b94db48a2d4cd74`,
  base main `f234a496`) : contrat + squelette `/api/ccc/v1`, 8 fichiers (`package.json`,
  `server.mjs`, docs contrat / schéma / handoff, `db/migrations/0001_ccc_tenant.sql`,
  `tests/api.test.mjs`, `Dockerfile.coolify`). Vérifié par relecture sur la branche :
  SQL 9 tables, aucun INSERT, contraintes tenant / adulte / consentement / blocage ;
  `server.mjs` zéro dépendance, aucun endpoint ne retourne de profils ou messages,
  aucun secret. Tests locaux 11/11 verts + smoke test port 18099 selon l'agent
  (non re-vérifiés ici — CI absente).
- CI BLOQUÉE : `.github/workflows/ccc-ci.yml` absent de la branche —
  `403 Resource not accessible by integration` sur POST /git/trees (permission
  `workflows` manquante sur le jeton d'intégration, vérifié en poussée isolée).
  Aucune CI ne tourne sur la PR #1. Ne pas fusionner sur la seule foi du local.
- Page `/connexion/` (CUBARESORT, branche `feat/ccc-connexion-a`) : NON construite.
  Le clone frais a échoué à un contrôle de sécurité d'exécution ; plan
  d'implémentation complet livré
  (`~/workspace/ccc-decision-a/IMPLEMENTATION-PLAN-CONNEXION-A.md`, lecture seule).
  Exécution interdite sans feu vert explicite de Matt (ou reprise par la session
  PC Windows A).
- Projet toujours NON FINALISÉ, non certifié LIVE.
