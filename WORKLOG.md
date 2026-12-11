# Work log

Newest first, one line per piece of work. Rule: `AGENTS.md` › Work log rule.
Format: `YYYY-MM-DD | agent | branch → PR | status | what | next step`

- 2026-12-11 | ChatGPT | feat/ccc-api-v1-a → PR #1 | blocked: approved review + runtime integration | Re-verified GitHub Actions 48662761041 (validate and migration success); re-read handler, contract, tests, migration and Docker workflow: API remains an unactivated skeleton with no resource handlers; PR open with no APPROVED review; CUBARESORT main 4e55e5b and issue #19 still lack native VPS2 receipt/webhook proof; browser/Coolify access and fresh public probes unavailable in this session; no merge/deploy/activation | next: approved human review, explicit authorization for /connexion/ code execution, PostgreSQL + SMTP + TAK Auth + proxy, then end-to-end and LIVE evidence

- 2026-12-10 | Codex | feat/ccc-api-v1-a → PR #1 | bloqué sur revue et intégration LIVE | CI publiée, contrôle du tenant corrigé, 14/14 sous Node 22 et 24, migration PostgreSQL 16.16 rejouée et copie restaurée | consulter les résultats GitHub Actions dans la PR, obtenir la revue, puis raccorder PostgreSQL Coolify, SMTP, TAK Auth et le proxy avant la recette LIVE

- 2026-12-09 | Taktak (mail, sous-agent API) | feat/ccc-api-v1-a → PR #1 | open, CI bloquée | contrat + squelette /api/ccc/v1, 8 fichiers, validate local 11/11 (agent, non re-vérifié ici), workflow CI non poussé (403 permission workflows) | déposer workflow par voie autorisée, CI verte avant fusion; page /connexion/ bloquée (contrôle sécurité exécution, plan prêt, feu vert Matt attendu)

- 2026-12-09 | Taktak (mail) | main | active | Décision A de Matt (09:37 EST): intégration CUBARESORT, /connexion/ + /api/ccc/v1; dossier docs/CCC_DECISION_A_20261209.md; Coolify/live vérifié actuel 09:39 EST: apex/www/Pages = main 4e55e5b7, 34/34 assets, healthz ok; cause run 47666432738 = SHA dcbed81a périmé (déploiement VPS2 en retard, pas une erreur build) | implémentation en branches PR (page /connexion/ + contrat API + schéma PostgreSQL + tests); reçu natif déploiement toujours manquant; pas de paiement, média adulte, localisation live, faux profils ni collecte avant validations

- 2026-12-09 | ChatGPT | main | done (lot documentaire) | dossier docs/CCC_DECISION_20261209.md commit 082e18e0; Jalf public, inventaire ciblé, scénarios A/B et recette; Coolify portail CI failure | choix A/B Matt; autres portes techniques et légales non levées; CCC non finalisé

- 2026-12-09 | ChatGPT | main | blocked: cible CCC distincte non confirmée | sept spécifications Drive Jalf relues; CUBARESORT.CA identifié mais README limite le lancement au tourisme éditorial sans comptes ni paiements; aucun PR/ticket CCC trouvé | confirmer dépôt/runtime CCC distinct ou extension explicitement autorisée; préserver portail existant; arbitrer Basic 9.99 et gratuité résidents; consentement localisation et sécurité avant activation

- 2026-12-07 | ChatGPT | main | active | Reprise documentaire CCC, inventaire et recherche de cible réelle | confirmer périmètre sans inventer d'application

- 2026-10-08 | claude (owner setup) | default branch | done | Added the work log rule, this log and the stop reminder | every agent follows AGENTS.md › Work log rule
