-- CCC — Connexion Cuba : schéma tenant CCC (voie A, intégration CUBARESORT).
-- Migration transactionnelle, additive, idempotente (CREATE TABLE IF NOT EXISTS).
-- AUCUN INSERT : aucune donnée d'exemple, aucun faux profil.
-- Le service doit filtrer CHAQUE requête par tenant_id = 'ccc' (isolation tenant,
-- défense en profondeur : la contrainte CHECK ci-dessous verrouille le tenant).
-- Appliquer avec : psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/0001_ccc_tenant.sql
-- Ne JAMAIS commiter DATABASE_URL ni aucun identifiant.
BEGIN;

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'ccc' CHECK (tenant_id = 'ccc'),
  user_id TEXT NOT NULL,
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 80),
  birth_date DATE NOT NULL,
  -- Adulte seulement : 18 ans révolus à la création.
  CONSTRAINT profiles_adult_only CHECK (birth_date <= CURRENT_DATE - INTERVAL '18 years'),
  city_or_region TEXT,
  -- Localisation désactivée par défaut : ville/région approximative seulement,
  -- jamais de coordonnées précises, jamais de suivi passif.
  location_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);

CREATE TABLE IF NOT EXISTS consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'ccc' CHECK (tenant_id = 'ccc'),
  profile_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  purpose TEXT NOT NULL,
  version TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ,
  -- Consentement versionné : une ligne par (profil, finalité, version).
  UNIQUE (tenant_id, profile_id, purpose, version)
);

CREATE TABLE IF NOT EXISTS blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'ccc' CHECK (tenant_id = 'ccc'),
  blocker_profile_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  blocked_profile_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Blocage bidirectionnel : on ne se bloque pas soi-même.
  CONSTRAINT blocks_not_self CHECK (blocker_profile_id <> blocked_profile_id),
  UNIQUE (tenant_id, blocker_profile_id, blocked_profile_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'ccc' CHECK (tenant_id = 'ccc'),
  reporter_profile_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  reported_profile_id UUID REFERENCES profiles (id) ON DELETE SET NULL,
  reported_message_id UUID,
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 1000),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'actioned', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'ccc' CHECK (tenant_id = 'ccc'),
  profile_a_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  profile_b_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  -- Match mutuel : ordre canonique imposé pour empêcher les doublons (a, b) / (b, a).
  CONSTRAINT matches_ordered CHECK (profile_a_id < profile_b_id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, profile_a_id, profile_b_id)
);

CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'ccc' CHECK (tenant_id = 'ccc'),
  match_id UUID NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, match_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'ccc' CHECK (tenant_id = 'ccc'),
  conversation_id UUID NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  sender_profile_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'ccc' CHECK (tenant_id = 'ccc'),
  profile_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  plan TEXT NOT NULL CHECK (plan IN ('basic', 'vip', 'ultra')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  valid_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, profile_id, plan)
);

CREATE TABLE IF NOT EXISTS audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL DEFAULT 'ccc' CHECK (tenant_id = 'ccc'),
  actor_profile_id UUID REFERENCES profiles (id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_tenant ON profiles (tenant_id);
CREATE INDEX IF NOT EXISTS idx_consents_profile ON consents (tenant_id, profile_id);
CREATE INDEX IF NOT EXISTS idx_blocks_blocker ON blocks (tenant_id, blocker_profile_id);
CREATE INDEX IF NOT EXISTS idx_blocks_blocked ON blocks (tenant_id, blocked_profile_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports (tenant_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_matches_profile_a ON matches (tenant_id, profile_a_id);
CREATE INDEX IF NOT EXISTS idx_matches_profile_b ON matches (tenant_id, profile_b_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages (tenant_id, conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_entitlements_profile ON entitlements (tenant_id, profile_id);
CREATE INDEX IF NOT EXISTS idx_audit_events_created ON audit_events (tenant_id, created_at);

COMMIT;
