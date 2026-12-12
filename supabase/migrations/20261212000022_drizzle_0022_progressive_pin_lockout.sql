-- Audit H3: progressive PIN lockout, with each attempt counted before the PIN
-- is checked (so many requests sent at once cannot get past the limit).
-- 5 wrong PINs -> locked 15 min; the next series -> 1 h; then 24 h each time.
-- A successful sign-in, or a new PIN (changed by her or reset by the team),
-- starts again from zero. About 3 years for a 50% chance of guessing a
-- 4-digit PIN, instead of about 10 days.

ALTER TABLE public.pin_credentials
  ADD COLUMN IF NOT EXISTS lockouts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS failed_since_login integer NOT NULL DEFAULT 0;

-- Counts this attempt and says whether it may be checked.
CREATE OR REPLACE FUNCTION public.claim_pin_attempt(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.pin_credentials;
  max_fails constant int := 5;
  locks_now boolean := false;
BEGIN
  SELECT * INTO r FROM public.pin_credentials WHERE user_id = _user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('allowed', false, 'missing', true);
  END IF;

  IF r.locked_until IS NOT NULL AND r.locked_until > now() THEN
    RETURN jsonb_build_object('allowed', false, 'locked', true,
      'seconds_left', ceil(extract(epoch FROM r.locked_until - now()))::int);
  END IF;

  r.failed_attempts := r.failed_attempts + 1;
  r.failed_since_login := r.failed_since_login + 1;
  IF r.failed_attempts >= max_fails THEN
    -- This is the last try of the series: if the PIN is wrong, she is locked.
    -- If it is right, pin_login_succeeded() lifts the lock straight away.
    locks_now := true;
    r.lockouts := r.lockouts + 1;
    r.locked_until := now() + CASE
      WHEN r.lockouts = 1 THEN interval '15 minutes'
      WHEN r.lockouts = 2 THEN interval '1 hour'
      ELSE interval '24 hours' END;
    r.failed_attempts := 0;
  END IF;

  UPDATE public.pin_credentials
     SET failed_attempts = r.failed_attempts,
         failed_since_login = r.failed_since_login,
         lockouts = r.lockouts,
         locked_until = r.locked_until,
         updated_at = now()
   WHERE user_id = _user_id;

  RETURN jsonb_build_object(
    'allowed', true,
    'locks_if_wrong', locks_now,
    'attempts_left', CASE WHEN locks_now THEN 0 ELSE max_fails - r.failed_attempts END,
    'seconds_left', CASE WHEN locks_now THEN ceil(extract(epoch FROM r.locked_until - now()))::int ELSE 0 END);
END $$;

-- Right PIN: clear everything; returns how many wrong PINs were tried on
-- her account since her last sign-in, so she can be warned.
CREATE OR REPLACE FUNCTION public.pin_login_succeeded(_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n integer;
BEGIN
  SELECT failed_since_login INTO n FROM public.pin_credentials WHERE user_id = _user_id FOR UPDATE;
  UPDATE public.pin_credentials
     SET failed_attempts = 0, locked_until = NULL, lockouts = 0, failed_since_login = 0, updated_at = now()
   WHERE user_id = _user_id;
  -- The successful attempt itself was counted by claim_pin_attempt().
  RETURN GREATEST(coalesce(n, 0) - 1, 0);
END $$;

-- A new PIN (changed by her, or reset by the team) starts the lockout over.
-- failed_since_login is kept so she still hears about earlier wrong tries.
CREATE OR REPLACE FUNCTION public.pin_changed_reset_lockout()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.pin_hash IS DISTINCT FROM OLD.pin_hash THEN
    NEW.failed_attempts := 0;
    NEW.locked_until := NULL;
    NEW.lockouts := 0;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS pin_changed_reset_lockout ON public.pin_credentials;
CREATE TRIGGER pin_changed_reset_lockout
  BEFORE UPDATE ON public.pin_credentials
  FOR EACH ROW EXECUTE FUNCTION public.pin_changed_reset_lockout();

REVOKE ALL ON FUNCTION public.claim_pin_attempt(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pin_login_succeeded(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pin_changed_reset_lockout() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_pin_attempt(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.pin_login_succeeded(uuid) TO service_role;
