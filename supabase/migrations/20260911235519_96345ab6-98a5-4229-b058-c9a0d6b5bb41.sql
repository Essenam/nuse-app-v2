-- 1. Prevent row ownership reassignment on UPDATE
DROP POLICY IF EXISTS "Users can update own transactions" ON public.transactions;
CREATE POLICY "Users can update own transactions"
ON public.transactions FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own lesson progress" ON public.lesson_progress;
CREATE POLICY "Users can update own lesson progress"
ON public.lesson_progress FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 2. Consent tracking on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS consent_version text;

-- 3. Login attempt throttling (no direct table access; definer functions only)
CREATE TABLE IF NOT EXISTS public.login_attempts (
  phone text PRIMARY KEY,
  fail_count integer NOT NULL DEFAULT 0,
  first_failed_at timestamptz NOT NULL DEFAULT now(),
  last_failed_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz
);
GRANT ALL ON public.login_attempts TO service_role;
ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read login attempts"
ON public.login_attempts FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.login_attempt_status(_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _digits text := regexp_replace(coalesce(_phone, ''), '\D', '', 'g');
  _row public.login_attempts;
BEGIN
  SELECT * INTO _row FROM public.login_attempts WHERE phone = _digits;
  IF _row.phone IS NULL OR _row.locked_until IS NULL OR _row.locked_until <= now() THEN
    RETURN jsonb_build_object('locked', false, 'seconds_left', 0,
      'fails', coalesce(_row.fail_count, 0));
  END IF;
  RETURN jsonb_build_object('locked', true,
    'seconds_left', ceil(extract(epoch from (_row.locked_until - now())))::int,
    'fails', _row.fail_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.record_login_failure(_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _digits text := regexp_replace(coalesce(_phone, ''), '\D', '', 'g');
  _row public.login_attempts;
  _max_fails constant int := 5;
  _lock interval := interval '15 minutes';
BEGIN
  IF _digits = '' THEN
    RETURN jsonb_build_object('locked', false, 'seconds_left', 0, 'fails', 0);
  END IF;

  INSERT INTO public.login_attempts (phone, fail_count, first_failed_at, last_failed_at)
  VALUES (_digits, 1, now(), now())
  ON CONFLICT (phone) DO UPDATE
    SET fail_count = CASE
          WHEN public.login_attempts.last_failed_at < now() - interval '15 minutes' THEN 1
          ELSE public.login_attempts.fail_count + 1
        END,
        first_failed_at = CASE
          WHEN public.login_attempts.last_failed_at < now() - interval '15 minutes' THEN now()
          ELSE public.login_attempts.first_failed_at
        END,
        last_failed_at = now()
  RETURNING * INTO _row;

  IF _row.fail_count >= _max_fails THEN
    -- escalate the lock a little for repeated lockouts
    IF _row.fail_count >= _max_fails * 2 THEN
      _lock := interval '60 minutes';
    END IF;
    UPDATE public.login_attempts
      SET locked_until = now() + _lock
      WHERE phone = _digits
      RETURNING * INTO _row;
  END IF;

  RETURN jsonb_build_object(
    'locked', _row.locked_until IS NOT NULL AND _row.locked_until > now(),
    'seconds_left', GREATEST(0, ceil(extract(epoch from (coalesce(_row.locked_until, now()) - now())))::int),
    'fails', _row.fail_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.clear_login_attempts(_phone text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.login_attempts
  WHERE phone = regexp_replace(coalesce(_phone, ''), '\D', '', 'g');
$$;

REVOKE ALL ON FUNCTION public.login_attempt_status(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_login_failure(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.clear_login_attempts(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.login_attempt_status(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_login_failure(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.clear_login_attempts(text) TO anon, authenticated;

-- 4. PIN reset requests, visible to admins only
CREATE TABLE IF NOT EXISTS public.pin_reset_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  note text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  handled_at timestamptz,
  handled_by uuid
);
GRANT INSERT ON public.pin_reset_requests TO anon, authenticated;
GRANT SELECT, UPDATE ON public.pin_reset_requests TO authenticated;
GRANT ALL ON public.pin_reset_requests TO service_role;
ALTER TABLE public.pin_reset_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can request a PIN reset"
ON public.pin_reset_requests FOR INSERT TO anon, authenticated
WITH CHECK (
  length(btrim(name)) BETWEEN 1 AND 80
  AND length(regexp_replace(phone, '\D', '', 'g')) BETWEEN 8 AND 15
  AND (note IS NULL OR length(note) <= 300)
  AND status = 'pending'
  AND handled_at IS NULL
  AND handled_by IS NULL
);

CREATE POLICY "Admins can read PIN reset requests"
ON public.pin_reset_requests FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.is_super_admin(auth.uid()));

CREATE POLICY "Admins can update PIN reset requests"
ON public.pin_reset_requests FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.is_super_admin(auth.uid()))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) OR public.is_super_admin(auth.uid()));

CREATE INDEX IF NOT EXISTS pin_reset_requests_status_idx
ON public.pin_reset_requests (status, created_at DESC);