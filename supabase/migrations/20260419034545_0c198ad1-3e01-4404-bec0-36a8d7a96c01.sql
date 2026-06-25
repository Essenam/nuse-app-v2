-- Demo codes for investor access. Each code is single-use-per-investor (but can be opened multiple times),
-- tied to a persona, and tracked for audit (open count + last opened) so we know which investor leaked
-- if a watermarked screenshot ever surfaces.
CREATE TABLE public.demo_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  investor_name text NOT NULL,
  investor_email text,
  persona text NOT NULL CHECK (persona IN ('aicha', 'fatou', 'mariam')),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  accepted_nda_at timestamptz,
  last_opened_at timestamptz,
  open_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL
);

CREATE INDEX idx_demo_codes_code ON public.demo_codes(code);

ALTER TABLE public.demo_codes ENABLE ROW LEVEL SECURITY;

-- Admins manage codes; the public lookup happens via a SECURITY DEFINER edge function (service role),
-- so we deliberately do NOT grant anon/authenticated SELECT on this table.
CREATE POLICY "Admins read demo codes"
  ON public.demo_codes FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins insert demo codes"
  ON public.demo_codes FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) AND created_by = auth.uid());

CREATE POLICY "Admins update demo codes"
  ON public.demo_codes FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Super admins delete demo codes"
  ON public.demo_codes FOR DELETE
  TO authenticated
  USING (is_super_admin(auth.uid()));