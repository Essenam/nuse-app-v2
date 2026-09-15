CREATE TABLE IF NOT EXISTS public.pin_credentials (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pin_hash text NOT NULL,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.pin_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pin_credentials_no_select" ON public.pin_credentials
  FOR SELECT TO authenticated, anon USING (false);
CREATE POLICY "pin_credentials_no_insert" ON public.pin_credentials
  FOR INSERT TO authenticated, anon WITH CHECK (false);
CREATE POLICY "pin_credentials_no_update" ON public.pin_credentials
  FOR UPDATE TO authenticated, anon USING (false) WITH CHECK (false);
CREATE POLICY "pin_credentials_no_delete" ON public.pin_credentials
  FOR DELETE TO authenticated, anon USING (false);

CREATE TRIGGER pin_credentials_touch_updated_at
  BEFORE UPDATE ON public.pin_credentials
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();