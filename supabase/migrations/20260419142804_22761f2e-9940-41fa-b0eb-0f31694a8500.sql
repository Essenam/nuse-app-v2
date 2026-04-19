-- 1. Add 'mfi_staff' to app_role enum (only if missing)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'mfi_staff'
      AND enumtypid = 'public.app_role'::regtype
  ) THEN
    ALTER TYPE public.app_role ADD VALUE 'mfi_staff';
  END IF;
END$$;

-- 2. organizations table
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo_url text,
  contact_email text,
  contact_phone text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- 3. mfi_staff_orgs (membership table)
CREATE TABLE IF NOT EXISTS public.mfi_staff_orgs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  seat_role text NOT NULL DEFAULT 'officer', -- owner | officer | viewer
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, org_id)
);
ALTER TABLE public.mfi_staff_orgs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_mfi_staff_orgs_user ON public.mfi_staff_orgs(user_id);
CREATE INDEX IF NOT EXISTS idx_mfi_staff_orgs_org ON public.mfi_staff_orgs(org_id);

-- 4. mfi_invites
CREATE TABLE IF NOT EXISTS public.mfi_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  seat_role text NOT NULL DEFAULT 'officer',
  token text NOT NULL UNIQUE,
  invited_by uuid NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.mfi_invites ENABLE ROW LEVEL SECURITY;

-- 5. profiles.mfi_id (nullable)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS mfi_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_mfi_id ON public.profiles(mfi_id);

-- 6. Helper: current user's org id
CREATE OR REPLACE FUNCTION public.current_user_org_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT org_id FROM public.mfi_staff_orgs WHERE user_id = auth.uid() LIMIT 1;
$$;

-- 7. Helper: is current user staff for given client?
CREATE OR REPLACE FUNCTION public.is_mfi_staff_for_client(_client_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.mfi_staff_orgs m ON m.org_id = p.mfi_id
    WHERE p.id = _client_id AND m.user_id = auth.uid()
  );
$$;

-- 8. nuse_score_inquiries
CREATE TABLE IF NOT EXISTS public.nuse_score_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL,
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL,
  reviewer_name text,
  checklist jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  estimated_score_at_review integer NOT NULL DEFAULT 0,
  verified_score integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'verified', -- 'verified' | 'rejected'
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  valid_until date NOT NULL DEFAULT (current_date + interval '90 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.nuse_score_inquiries ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_inquiries_client ON public.nuse_score_inquiries(client_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_org ON public.nuse_score_inquiries(org_id);

-- 9. Helper: current_score_status
CREATE OR REPLACE FUNCTION public.current_score_status(_client_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN NOT EXISTS (
      SELECT 1 FROM public.nuse_score_inquiries
      WHERE client_id = _client_id AND status = 'verified'
    ) THEN 'estimated'
    WHEN EXISTS (
      SELECT 1 FROM public.nuse_score_inquiries
      WHERE client_id = _client_id
        AND status = 'verified'
        AND valid_until >= current_date
    ) THEN 'verified'
    ELSE 'expired'
  END;
$$;

-- 10. updated_at triggers (reuse existing touch function pattern)
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS trg_organizations_updated ON public.organizations;
CREATE TRIGGER trg_organizations_updated BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_inquiries_updated ON public.nuse_score_inquiries;
CREATE TRIGGER trg_inquiries_updated BEFORE UPDATE ON public.nuse_score_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============================================================
-- RLS POLICIES
-- ============================================================

-- organizations
CREATE POLICY "Super admins manage organizations"
  ON public.organizations FOR ALL TO authenticated
  USING (is_super_admin(auth.uid()))
  WITH CHECK (is_super_admin(auth.uid()));

CREATE POLICY "Admins read organizations"
  ON public.organizations FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "MFI staff read own org"
  ON public.organizations FOR SELECT TO authenticated
  USING (id = public.current_user_org_id());

-- mfi_staff_orgs
CREATE POLICY "Super admins manage staff seats"
  ON public.mfi_staff_orgs FOR ALL TO authenticated
  USING (is_super_admin(auth.uid()))
  WITH CHECK (is_super_admin(auth.uid()));

CREATE POLICY "Owners manage seats in own org"
  ON public.mfi_staff_orgs FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.mfi_staff_orgs m
      WHERE m.user_id = auth.uid()
        AND m.org_id = mfi_staff_orgs.org_id
        AND m.seat_role = 'owner'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.mfi_staff_orgs m
      WHERE m.user_id = auth.uid()
        AND m.org_id = mfi_staff_orgs.org_id
        AND m.seat_role = 'owner'
    )
  );

CREATE POLICY "Staff read own seats"
  ON public.mfi_staff_orgs FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- mfi_invites
CREATE POLICY "Super admins manage invites"
  ON public.mfi_invites FOR ALL TO authenticated
  USING (is_super_admin(auth.uid()))
  WITH CHECK (is_super_admin(auth.uid()));

CREATE POLICY "Owners manage invites in own org"
  ON public.mfi_invites FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.mfi_staff_orgs m
      WHERE m.user_id = auth.uid()
        AND m.org_id = mfi_invites.org_id
        AND m.seat_role = 'owner'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.mfi_staff_orgs m
      WHERE m.user_id = auth.uid()
        AND m.org_id = mfi_invites.org_id
        AND m.seat_role = 'owner'
    )
  );

-- nuse_score_inquiries
CREATE POLICY "Super admins read inquiries"
  ON public.nuse_score_inquiries FOR SELECT TO authenticated
  USING (is_super_admin(auth.uid()) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Super admins delete inquiries"
  ON public.nuse_score_inquiries FOR DELETE TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE POLICY "MFI staff read inquiries for own clients"
  ON public.nuse_score_inquiries FOR SELECT TO authenticated
  USING (org_id = public.current_user_org_id());

CREATE POLICY "MFI staff insert inquiries for own clients"
  ON public.nuse_score_inquiries FOR INSERT TO authenticated
  WITH CHECK (
    org_id = public.current_user_org_id()
    AND public.is_mfi_staff_for_client(client_id)
    AND reviewer_id = auth.uid()
  );

CREATE POLICY "MFI staff update inquiries for own clients"
  ON public.nuse_score_inquiries FOR UPDATE TO authenticated
  USING (org_id = public.current_user_org_id())
  WITH CHECK (org_id = public.current_user_org_id());

-- Add MFI staff scoped read policies on existing borrower tables
CREATE POLICY "MFI staff read managed profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (mfi_id IS NOT NULL AND mfi_id = public.current_user_org_id());

CREATE POLICY "MFI staff read managed transactions"
  ON public.transactions FOR SELECT TO authenticated
  USING (public.is_mfi_staff_for_client(user_id));

CREATE POLICY "MFI staff read managed loan applications"
  ON public.loan_applications FOR SELECT TO authenticated
  USING (public.is_mfi_staff_for_client(user_id));

CREATE POLICY "MFI staff read managed loan payments"
  ON public.loan_payments FOR SELECT TO authenticated
  USING (public.is_mfi_staff_for_client(user_id));

CREATE POLICY "MFI staff read managed nuse scores"
  ON public.nuse_scores FOR SELECT TO authenticated
  USING (public.is_mfi_staff_for_client(user_id));