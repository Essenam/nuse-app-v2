-- Audit M2: daily limits per person on the paid AI services (voice reading,
-- voice dictation, receipt scanning), so one account cannot use up the
-- credits and cut the voice for everyone. Limits are set in the server
-- functions; this only counts, atomically.

CREATE TABLE IF NOT EXISTS public.ai_usage (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  kind text NOT NULL CHECK (kind IN ('tts_chars', 'transcribe', 'scan_receipt')),
  units integer NOT NULL DEFAULT 0 CHECK (units >= 0),
  PRIMARY KEY (user_id, day, kind)
);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
-- No policy: only the server functions (service role) read or write it.
REVOKE ALL ON public.ai_usage FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.ai_usage TO service_role;

-- Adds _units to today's count if it stays within _limit; true if allowed.
-- Nothing is counted when refused.
CREATE OR REPLACE FUNCTION public.use_ai_quota(_user_id uuid, _kind text, _units integer, _limit integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  today date := (now() AT TIME ZONE 'UTC')::date;
  counted integer;
BEGIN
  IF _units <= 0 THEN RETURN true; END IF;
  IF _units > _limit THEN RETURN false; END IF;
  INSERT INTO public.ai_usage AS u (user_id, day, kind, units)
  VALUES (_user_id, today, _kind, _units)
  ON CONFLICT (user_id, day, kind) DO UPDATE
    SET units = u.units + excluded.units
    WHERE u.units + excluded.units <= _limit
  RETURNING units INTO counted;
  RETURN counted IS NOT NULL;
END $$;

-- For reporting usage by day.
CREATE INDEX IF NOT EXISTS ai_usage_day_idx ON public.ai_usage (day);

REVOKE ALL ON FUNCTION public.use_ai_quota(uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.use_ai_quota(uuid, text, integer, integer) TO service_role;
