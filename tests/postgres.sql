-- Base CI isolée, après les deux migrations. Les données de test et la
-- fonction d'assertion ne survivent pas à la transaction.
BEGIN;
SET LOCAL search_path = public;

CREATE FUNCTION pg_temp.expect_error(statement text, expected text)
RETURNS void LANGUAGE plpgsql AS $function$
BEGIN
  BEGIN
    EXECUTE statement;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE <> expected THEN
      RAISE;
    END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'SQLSTATE % attendu pour %', expected, statement;
END
$function$;

DO $checks$
DECLARE
  a uuid := '00000000-0000-0000-0000-000000000001';
  b uuid := '00000000-0000-0000-0000-000000000002';
  outsider uuid := '00000000-0000-0000-0000-000000000003';
  pair_id uuid;
  other_pair uuid;
  thread_id uuid;
  msg_id uuid;
  report_id uuid;
  audit_id uuid;
  relation text;
BEGIN
  IF EXISTS (SELECT FROM profiles) THEN
    RAISE EXCEPTION 'Utiliser une base de test vide';
  END IF;

  INSERT INTO profiles (id, user_id, display_name, birth_date)
    SELECT id, id::text, 'CI', current_date - interval '18 years'
    FROM unnest(ARRAY[a,b,outsider]) AS ids(id);
  IF EXISTS (SELECT FROM profiles WHERE location_enabled OR city_or_region IS NOT NULL) THEN
    RAISE EXCEPTION 'Localisation activée par défaut';
  END IF;
  PERFORM pg_temp.expect_error(
    'UPDATE profiles SET birth_date = current_date - interval ''18 years'' + interval ''1 day''', '23514');
  PERFORM pg_temp.expect_error('UPDATE profiles SET birth_date = ''-infinity''', '23514');
  PERFORM pg_temp.expect_error('UPDATE profiles SET user_id = ''duplicate''', '23505');

  INSERT INTO consents (profile_id, purpose, version, granted) VALUES (a, 'profile', 'v1', true);
  PERFORM pg_temp.expect_error(
    'INSERT INTO consents SELECT gen_random_uuid(), tenant_id, profile_id, purpose, version,
     granted, granted_at, revoked_at FROM consents', '23505');
  PERFORM pg_temp.expect_error('UPDATE consents SET purpose = ''  ''', '23514');
  PERFORM pg_temp.expect_error('UPDATE consents SET version = ''''', '23514');
  PERFORM pg_temp.expect_error('UPDATE consents SET revoked_at = now()', '23514');
  PERFORM pg_temp.expect_error(
    'UPDATE consents SET granted = false, revoked_at = granted_at - interval ''1 minute''', '23514');
  UPDATE consents SET granted = false, revoked_at = now() WHERE profile_id = a;
  INSERT INTO consents (profile_id, purpose, version, granted) VALUES (a, 'profile', 'v2', true);

  PERFORM pg_temp.expect_error(format(
    'INSERT INTO matches (profile_a_id, profile_b_id) VALUES (%L,%L)', b, a), '23514');
  INSERT INTO matches (profile_a_id, profile_b_id) VALUES (a,b) RETURNING id INTO pair_id;
  INSERT INTO matches (profile_a_id, profile_b_id) VALUES (b,outsider) RETURNING id INTO other_pair;
  INSERT INTO conversations (match_id) VALUES (pair_id) RETURNING id INTO thread_id;
  PERFORM pg_temp.expect_error(format('INSERT INTO conversations (match_id) VALUES (%L)', pair_id), '23505');
  PERFORM pg_temp.expect_error(format(
    'UPDATE matches SET profile_b_id = %L WHERE id = %L', outsider, pair_id), '23514');
  PERFORM pg_temp.expect_error(format('UPDATE conversations SET match_id = %L', other_pair), '23514');
  PERFORM pg_temp.expect_error(format(
    'INSERT INTO messages (conversation_id,sender_profile_id,body) VALUES (%L,%L,''CI'')',
    thread_id, outsider), '23514');
  INSERT INTO messages (conversation_id, sender_profile_id, body)
    VALUES (thread_id, a, repeat('é',5000)) RETURNING id INTO msg_id;
  PERFORM pg_temp.expect_error('UPDATE messages SET body = repeat(''x'',5001)', '23514');
  PERFORM pg_temp.expect_error('UPDATE messages SET body = ''''', '23514');
  PERFORM pg_temp.expect_error(format('UPDATE messages SET sender_profile_id = %L', b), '23514');
  INSERT INTO reports (reporter_profile_id, reported_profile_id, reported_message_id, reason)
    VALUES (b,a,msg_id,'CI') RETURNING id INTO report_id;
  SET CONSTRAINTS reports_message_fkey IMMEDIATE;
  PERFORM pg_temp.expect_error('UPDATE reports SET reported_message_id = gen_random_uuid()', '23503');
  SET CONSTRAINTS reports_message_fkey DEFERRED;
  INSERT INTO audit_events (actor_profile_id, action) VALUES (a,'ci') RETURNING id INTO audit_id;
  INSERT INTO entitlements (profile_id, plan, status) VALUES (a,'basic','expired');
  PERFORM pg_temp.expect_error('UPDATE entitlements SET plan = ''unknown''', '23514');

  INSERT INTO blocks (blocker_profile_id, blocked_profile_id) VALUES (b,a);
  PERFORM pg_temp.expect_error('UPDATE blocks SET blocked_profile_id = blocker_profile_id', '23514');
  PERFORM pg_temp.expect_error(format(
    'INSERT INTO messages (conversation_id,sender_profile_id,body) VALUES (%L,%L,''CI'')',
    thread_id, a), '23514');
  PERFORM pg_temp.expect_error(format(
    'INSERT INTO messages (conversation_id,sender_profile_id,body) VALUES (%L,%L,''CI'')',
    thread_id, b), '23514');
  PERFORM pg_temp.expect_error('UPDATE messages SET body = ''CI''', '23514');

  -- Au moins une ligne dans chaque table rend les refus observables.
  FOREACH relation IN ARRAY ARRAY['profiles','consents','blocks','reports','matches',
                                  'conversations','messages','entitlements','audit_events'] LOOP
    PERFORM pg_temp.expect_error(format('UPDATE %I SET tenant_id = ''other''', relation), '23514');
  END LOOP;

  DELETE FROM blocks WHERE blocker_profile_id = b AND blocked_profile_id = a;
  INSERT INTO messages (conversation_id, sender_profile_id, body) VALUES (thread_id,b,'CI');
  INSERT INTO blocks (blocker_profile_id, blocked_profile_id) VALUES (a,b);
  PERFORM pg_temp.expect_error(format(
    'INSERT INTO messages (conversation_id,sender_profile_id,body) VALUES (%L,%L,''CI'')',
    thread_id, b), '23514');

  DELETE FROM profiles WHERE id = a;
  SET CONSTRAINTS ALL IMMEDIATE;
  IF EXISTS (SELECT FROM consents) OR EXISTS (SELECT FROM blocks)
     OR EXISTS (SELECT FROM matches WHERE id = pair_id) OR EXISTS (SELECT FROM conversations)
     OR EXISTS (SELECT FROM messages) OR EXISTS (SELECT FROM entitlements)
     OR NOT EXISTS (SELECT FROM matches WHERE id = other_pair)
     OR NOT EXISTS (SELECT FROM reports WHERE id = report_id AND reported_profile_id IS NULL
                    AND reported_message_id IS NULL AND reporter_profile_id = b)
     OR NOT EXISTS (SELECT FROM audit_events WHERE id = audit_id AND actor_profile_id IS NULL) THEN
    RAISE EXCEPTION 'Suppression ou dissociation des références incorrecte';
  END IF;
END
$checks$;

ROLLBACK;
