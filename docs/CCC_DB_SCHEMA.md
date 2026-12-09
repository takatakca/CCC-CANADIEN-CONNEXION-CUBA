# CCC — Schéma PostgreSQL (voie A)

Statut : **schéma seulement, sans activation**. Projet NON FINALISÉ,
non certifié LIVE. Voir `docs/CCC_DECISION_A_20261209.md`.

## Appliquer la migration

Base PostgreSQL **à provisionner** sur Coolify (non provisionnée dans ce lot).
Une fois la base créée, avec `DATABASE_URL` en variable d'environnement
(jamais commité, jamais écrit dans un fichier du dépôt) :

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/0001_ccc_tenant.sql
```

La migration est transactionnelle (`BEGIN` / `COMMIT`) et idempotente
(`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`) : on peut
la relancer sans effet de bord.

## Tables (9)

| Table | Rôle |
|---|---|
| `profiles` | Profils adultes (18+), ville/région approximative, localisation désactivée par défaut |
| `consents` | Consentements versionnés (profil, finalité, version) |
| `blocks` | Blocage bidirectionnel (jamais soi-même) |
| `reports` | Signalements pour modération (`open`, `reviewing`, `actioned`, `dismissed`) |
| `matches` | Matchs mutuels, ordre canonique anti-doublon |
| `conversations` | Une conversation par match |
| `messages` | Messages (1 à 5 000 caractères) |
| `entitlements` | Droits Basic / VIP / Ultra (matrice serveur) |
| `audit_events` | Journal d'audit (acteur, action, cible, métadonnées JSONB) |

## Contraintes clés

- `tenant_id` : `CHECK (tenant_id = 'ccc')` sur chaque table + index
  par tenant — isolation tenant verrouillée en base, en plus du filtre
  applicatif (`X-CCC-Tenant: ccc`).
- `profiles_adult_only` : naissance ≤ aujourd'hui − 18 ans.
- `blocks_not_self` : pas d'auto-blocage.
- `matches_ordered` : `profile_a_id < profile_b_id` (un seul sens par paire).
- `consents` : unique `(tenant_id, profile_id, purpose, version)`.
- Aucune donnée d'exemple : la migration ne contient **aucun INSERT**.

## Vérifier après application

```sql
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_name LIKE '%'
ORDER BY table_name;
-- Attendu : les 9 tables ci-dessus, et rien d'autre ajouté par ce lot.

SELECT count(*) FROM profiles; -- Attendu : 0 (aucune donnée d'exemple)
```

## Retour en arrière

La migration est additive. Sur une base **vide / non production** seulement,
on peut revenir en arrière ainsi (ordre inverse des dépendances) :

```sql
BEGIN;
DROP TABLE IF EXISTS audit_events, entitlements, messages, conversations,
  matches, reports, blocks, consents, profiles;
COMMIT;
```

Ne jamais exécuter ce retour sur une base contenant des données réelles
sans sauvegarde restaurée et vérifiée.
