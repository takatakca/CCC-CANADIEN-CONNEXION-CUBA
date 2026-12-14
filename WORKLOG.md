# Work log

Newest first, one line per piece of work. Rule: `AGENTS.md` › Work log rule.
Format: `YYYY-MM-DD | agent | branch → PR | status | what | next step`

- 2026-12-13 | ChatGPT 21 h 35 HNE | fix/ccc-disabled-live-proof-20261213 → PR #3 | PR brouillon, bloqué: reçu opérateur / LIVE | Renforcement du vérificateur public : SHA main CUBARESORT attendu indépendamment, six GET anonymes par hôte incluant refus protégé 503 JSON, tests de non-régression. Aucun changement de runtime, collecte ou paiement | CI exacte et résultats dans PR #3, garder brouillon et portes opérateur de #19, aucun merge/déploiement

- 2026-12-12 | Codex 14 h 29 HE | feat/ccc-api-v1-a → PR #1 | PR #1, déploiement bloqué | passage superviseur, fusion autorisée et CI à vérifier sur la tête finale, six routes CCC à 404 avant fusion | cible privée CCC et accès sans secret à établir, preuves finales dans la PR et Drive

- 2026-12-12 | Codex | feat/ccc-api-v1-a → PR #1 | blocked: autorisations Matt et raccordement opérateur | Tête applicative 9a7e103b ouverte sans conflit, 4 jobs réussis, 25/25 tests, six 404 CCC confirmés, portail sain à 4e55e5b7 | recette LIVE et preuves dans la PR et la note Drive nº 9

- 2026-12-11 | Codex 23 h 43 HE | feat/ccc-api-v1-a → PR #1 | blocked: revue humaine et autorisations de Matt | 25 tests Node 22/24, proxy nginx isolé, migration 0002 rejouée sous PostgreSQL 16.16 et concurrence testée, projet de confidentialité FR/EN/ES, six 404 CCC | voir la PR pour la CI, confirmer les validations et les raccordements avant les traitements privés et la recette LIVE

- 2026-12-11 | ChatGPT 09:18 EST | feat/ccc-api-v1-a → PR #1 | blocked: approved review + authorized runtime gates | Rechecked PR #1 open/unmerged (12 commits, head `51262029252328216e9a6d46741e216542ca3857`); latest `validate` and `migration` checks both succeeded in runs `48733155969` and `48733151381` (Cursor approval check neutral). API remains an unactivated skeleton; protected resources have no handlers and return 503 until real service/auth are configured. CUBARESORT main remains `4e55e5b7`; PR #21 is draft documentation-only, issue #19 remains open, and no `feat/ccc-connexion-a` branch exists. Public portal snapshot remains editorial/no online reservations or transactions and has no `/connexion/` navigation link; direct route status not confirmed. JALF public feature benchmark refreshed. Google Drive connector is disabled by admin, so Drive notes could not be edited | next: obtain human PR approval and explicit `/connexion/` execution authorization; authorized PostgreSQL/SMTP/TAK Auth/proxy setup; privacy, age, consent and provider/legal approvals; implement and test handlers; capture native deployment receipt and full LIVE end-to-end evidence. Re-enable Drive connector through admin before Drive note update

- 2026-12-11 | ChatGPT | feat/ccc-api-v1-a → PR #1 | blocked: approved review + runtime integration | Re-verified GitHub Actions 48662761041 (validate and migration success); re-read handler, contract, tests, migration and Docker workflow: API remains an unactivated skeleton with no resource handlers; PR open with no APPROVED review; CUBARESORT main 4e55e5b and issue #19 still lack native VPS2 receipt/webhook proof; browser/Coolify access and fresh public probes unavailable in this session; no merge/deploy/activation | next: approved human review, explicit authorization for /connexion/ code execution, PostgreSQL + SMTP + TAK Auth + proxy, then end-to-end and LIVE evidence

- 2026-12-10 | Codex | feat/ccc-api-v1-a → PR #1 | bloqué sur revue et intégration LIVE | CI publiée, contrôle du tenant corrigé, 14/14 sous Node 22 et 24, migration PostgreSQL 16.16 rejouée et copie restaurée | consulter les résultats GitHub Actions dans la PR, obtenir la revue, puis raccorder PostgreSQL Coolify, SMTP, TAK Auth et le proxy avant la recette LIVE

- 2026-12-09 | Taktak (mail, sous-agent API) | feat/ccc-api-v1-a → PR #1 | open, CI bloquée | contrat + squelette /api/ccc/v1, 8 fichiers, validate local 11/11 (agent, non re-vérifié ici), workflow CI non poussé (403 permission workflows) | déposer workflow par voie autorisée, CI verte avant fusion; page /connexion/ bloquée (contrôle sécurité exécution, plan prêt, feu vert Matt attendu)

- 2026-12-09 | Taktak (mail) | main | active | Décision A de Matt (09:37 EST): intégration CUBARESORT, /connexion/ + /api/ccc/v1; dossier docs/CCC_DECISION_A_20261209.md; Coolify/live vérifié actuel 09:39 EST: apex/www/Pages = main 4e55e5b7, 34/34 assets, healthz ok; cause run 47666432738 = SHA dcbed81a périmé (déploiement VPS2 en retard, pas une erreur build) | implémentation en branches PR (page /connexion/ + contrat API + schéma PostgreSQL + tests); reçu natif déploiement toujours manquant; pas de paiement, média adulte, localisation live, faux profils ni collecte avant validations

- 2026-12-09 | ChatGPT | main | done (lot documentaire) | dossier docs/CCC_DECISION_20261209.md commit 082e18e0; Jalf public, inventaire ciblé, scénarios A/B et recette; Coolify portail CI failure | choix A/B Matt; autres portes techniques et légales non levées; CCC non finalisé

- 2026-12-09 | ChatGPT | main | blocked: cible CCC distincte non confirmée | sept spécifications Drive Jalf relues; CUBARESORT.CA identifié mais README limite le lancement au tourisme éditorial sans comptes ni paiements; aucun PR/ticket CCC trouvé | confirmer dépôt/runtime CCC distinct ou extension explicitement autorisée; préserver portail existant; arbitrer Basic 9.99 et gratuité résidents; consentement localisation et sécurité avant activation

- 2026-12-07 | ChatGPT | main | active | Reprise documentaire CCC, inventaire et recherche de cible réelle | confirmer périmètre sans inventer d'application

- 2026-10-08 | claude (owner setup) | default branch | done | Added the work log rule, this log and the stop reminder | every agent follows AGENTS.md › Work log rule
