-- Self-declared loans (informational, no MFI link)
CREATE TABLE public.self_declared_loans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  lender_name TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  term_months INTEGER,
  monthly_payment NUMERIC,
  started_on DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.self_declared_loans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own self-declared loans"
  ON public.self_declared_loans FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "MFI staff read managed self-declared loans"
  ON public.self_declared_loans FOR SELECT
  TO authenticated
  USING (public.is_mfi_staff_for_client(user_id));

CREATE POLICY "Admins read all self-declared loans"
  ON public.self_declared_loans FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER touch_self_declared_loans_updated_at
  BEFORE UPDATE ON public.self_declared_loans
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX idx_self_declared_loans_user ON public.self_declared_loans(user_id);

-- RPC to link a client to an org by phone
CREATE OR REPLACE FUNCTION public.link_client_to_org(_phone TEXT, _org_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _profile_id UUID;
  _existing_org UUID;
  _is_authorized BOOLEAN;
BEGIN
  -- Authorization: admin, super_admin, or owner/officer of the target org
  SELECT
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.is_super_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.mfi_staff_orgs
      WHERE user_id = auth.uid()
        AND org_id = _org_id
        AND seat_role IN ('owner','officer')
    )
  INTO _is_authorized;

  IF NOT _is_authorized THEN
    RAISE EXCEPTION 'Not authorized to link clients to this organization';
  END IF;

  SELECT id, mfi_id INTO _profile_id, _existing_org
  FROM public.profiles
  WHERE phone = _phone
  LIMIT 1;

  IF _profile_id IS NULL THEN
    RETURN 'no_profile_found';
  END IF;

  IF _existing_org IS NOT NULL AND _existing_org <> _org_id THEN
    RETURN 'already_linked_other';
  END IF;

  IF _existing_org = _org_id THEN
    RETURN 'already_linked_same';
  END IF;

  UPDATE public.profiles SET mfi_id = _org_id WHERE id = _profile_id;
  RETURN 'linked';
END;
$$;

-- RPC to unlink (admin or owner of current org only)
CREATE OR REPLACE FUNCTION public.unlink_client_from_org(_client_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _client_org UUID;
  _is_authorized BOOLEAN;
BEGIN
  SELECT mfi_id INTO _client_org FROM public.profiles WHERE id = _client_id;
  IF _client_org IS NULL THEN RETURN; END IF;

  SELECT
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.is_super_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.mfi_staff_orgs
      WHERE user_id = auth.uid()
        AND org_id = _client_org
        AND seat_role = 'owner'
    )
  INTO _is_authorized;

  IF NOT _is_authorized THEN
    RAISE EXCEPTION 'Not authorized to unlink this client';
  END IF;

  UPDATE public.profiles SET mfi_id = NULL WHERE id = _client_id;
END;
$$;