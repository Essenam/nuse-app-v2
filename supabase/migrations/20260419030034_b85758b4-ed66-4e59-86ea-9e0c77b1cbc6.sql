-- Phone verification table (managed exclusively by edge functions via service role)
CREATE TABLE public.phone_verifications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone text NOT NULL,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  verified_at timestamptz,
  attempts integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_phone_verifications_phone ON public.phone_verifications(phone);
CREATE INDEX idx_phone_verifications_expires_at ON public.phone_verifications(expires_at);

ALTER TABLE public.phone_verifications ENABLE ROW LEVEL SECURITY;

-- Deny-all policies (no client access). Service role bypasses RLS.
CREATE POLICY "No client read"
  ON public.phone_verifications FOR SELECT
  TO authenticated, anon
  USING (false);

CREATE POLICY "No client insert"
  ON public.phone_verifications FOR INSERT
  TO authenticated, anon
  WITH CHECK (false);

CREATE POLICY "No client update"
  ON public.phone_verifications FOR UPDATE
  TO authenticated, anon
  USING (false);

CREATE POLICY "No client delete"
  ON public.phone_verifications FOR DELETE
  TO authenticated, anon
  USING (false);

-- Auto-cleanup expired rows on insert
CREATE OR REPLACE FUNCTION public.cleanup_expired_phone_verifications()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.phone_verifications
  WHERE expires_at < now() - interval '1 hour';
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_cleanup_expired_phone_verifications
AFTER INSERT ON public.phone_verifications
FOR EACH STATEMENT
EXECUTE FUNCTION public.cleanup_expired_phone_verifications();