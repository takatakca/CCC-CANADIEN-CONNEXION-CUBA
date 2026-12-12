-- PostgreSQL 16. Une incohérence historique interrompt la transaction.
-- La migration ne corrige ni ne supprime de données personnelles.
BEGIN;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS block_revision bigint NOT NULL DEFAULT 0;

DO $constraints$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'public.profiles'::regclass
                 AND conname = 'profiles_finite_birth_date') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_finite_birth_date
      CHECK (isfinite(birth_date));
  END IF;
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'public.consents'::regclass
                 AND conname = 'consents_valid_record') THEN
    ALTER TABLE public.consents ADD CONSTRAINT consents_valid_record CHECK (
      purpose ~ '[^[:space:]]' AND version ~ '[^[:space:]]'
      AND isfinite(granted_at)
      AND (revoked_at IS NULL OR
           (NOT granted AND isfinite(revoked_at) AND revoked_at >= granted_at))
    );
  END IF;
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'public.reports'::regclass
                 AND conname = 'reports_message_fkey') THEN
    -- La suppression d'un profil peut aussi supprimer le message signalé.
    -- Vérifier la référence après les deux cascades de dissociation.
    ALTER TABLE public.reports ADD CONSTRAINT reports_message_fkey
      FOREIGN KEY (reported_message_id) REFERENCES public.messages (id)
      ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;
  END IF;
END
$constraints$;

-- Une conversation ne change jamais de paire, et un message conserve
-- son auteur et sa conversation, même après la modification de son texte.
CREATE OR REPLACE FUNCTION public.ccc_keep_participants()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  RAISE EXCEPTION 'Les participants sont immuables' USING ERRCODE = '23514';
END
$function$;

CREATE OR REPLACE TRIGGER ccc_keep_match_pair
  BEFORE UPDATE ON public.matches FOR EACH ROW
  WHEN (OLD.profile_a_id IS DISTINCT FROM NEW.profile_a_id
     OR OLD.profile_b_id IS DISTINCT FROM NEW.profile_b_id)
  EXECUTE FUNCTION public.ccc_keep_participants();

CREATE OR REPLACE TRIGGER ccc_keep_conversation_match
  BEFORE UPDATE ON public.conversations FOR EACH ROW
  WHEN (OLD.match_id IS DISTINCT FROM NEW.match_id)
  EXECUTE FUNCTION public.ccc_keep_participants();

CREATE OR REPLACE TRIGGER ccc_keep_message_origin
  BEFORE UPDATE ON public.messages FOR EACH ROW
  WHEN (OLD.sender_profile_id IS DISTINCT FROM NEW.sender_profile_id
     OR OLD.conversation_id IS DISTINCT FROM NEW.conversation_id)
  EXECUTE FUNCTION public.ccc_keep_participants();

-- La version technique du profil permet de sérialiser blocage et envoi.
-- Une transaction avec un ancien instantané devra recommencer (SQLSTATE 40001).
CREATE OR REPLACE FUNCTION public.ccc_record_block()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  UPDATE public.profiles SET block_revision = block_revision + 1
  WHERE tenant_id = 'ccc' AND id = NEW.blocker_profile_id;
  RETURN NEW;
END
$function$;

CREATE OR REPLACE TRIGGER ccc_record_block
  AFTER INSERT OR UPDATE OF blocker_profile_id, blocked_profile_id ON public.blocks
  FOR EACH ROW EXECUTE FUNCTION public.ccc_record_block();

CREATE OR REPLACE FUNCTION public.ccc_check_message()
RETURNS trigger LANGUAGE plpgsql AS $function$
DECLARE
  member_a uuid;
  member_b uuid;
BEGIN
  SELECT m.profile_a_id, m.profile_b_id INTO member_a, member_b
  FROM public.conversations c JOIN public.matches m ON m.id = c.match_id
  WHERE c.id = NEW.conversation_id AND c.tenant_id = 'ccc' AND m.tenant_id = 'ccc'
  FOR SHARE OF c, m;

  IF NOT FOUND OR NEW.sender_profile_id NOT IN (member_a, member_b) THEN
    RAISE EXCEPTION 'Conversation inaccessible' USING ERRCODE = '23514';
  END IF;

  -- Lire les blocages dans une requête distincte, après une éventuelle
  -- attente sur le profil du membre qui vient de bloquer son interlocuteur.
  PERFORM id FROM public.profiles
  WHERE tenant_id = 'ccc' AND id IN (member_a, member_b)
  ORDER BY id FOR SHARE;

  IF EXISTS (
    SELECT FROM public.blocks WHERE tenant_id = 'ccc' AND
      ((blocker_profile_id = member_a AND blocked_profile_id = member_b) OR
       (blocker_profile_id = member_b AND blocked_profile_id = member_a))
  ) THEN
    RAISE EXCEPTION 'Conversation inaccessible' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END
$function$;

CREATE OR REPLACE TRIGGER ccc_check_message
  BEFORE INSERT OR UPDATE OF body ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.ccc_check_message();

DO $existing_messages$
BEGIN
  IF EXISTS (
    SELECT FROM public.messages msg
    JOIN public.conversations c ON c.id = msg.conversation_id
    JOIN public.matches m ON m.id = c.match_id
    WHERE msg.sender_profile_id NOT IN (m.profile_a_id, m.profile_b_id)
  ) THEN
    RAISE EXCEPTION 'Vérifier les auteurs des messages existants' USING ERRCODE = '23514';
  END IF;
END
$existing_messages$;

COMMIT;
