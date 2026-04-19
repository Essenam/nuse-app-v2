-- 1. Drop overly-permissive public read policy on app_settings
DROP POLICY IF EXISTS "Anyone can read admin_whatsapp setting" ON public.app_settings;

-- Provide a safe SECURITY DEFINER function to expose only the admin WhatsApp number to anon
CREATE OR REPLACE FUNCTION public.get_admin_whatsapp()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT value FROM public.app_settings WHERE key = 'admin_whatsapp' LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_whatsapp() TO anon, authenticated;

-- 2. Safer role-check wrapper that always uses auth.uid()
CREATE OR REPLACE FUNCTION public.current_user_has_role(_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), _role);
$$;

GRANT EXECUTE ON FUNCTION public.current_user_has_role(public.app_role) TO authenticated;

-- 3. Hide lender contact details from non-admins
DROP POLICY IF EXISTS "Authenticated can read lenders" ON public.lenders;

CREATE POLICY "Admins can read full lenders"
ON public.lenders
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Public-safe view (excludes email and phone)
CREATE OR REPLACE VIEW public.lenders_public
WITH (security_invoker = true) AS
SELECT
  id,
  name,
  description,
  logo_url,
  website,
  whatsapp_number,
  min_loan_amount,
  max_loan_amount,
  interest_rate,
  available_terms,
  approval_time_min_days,
  approval_time_max_days,
  average_rating,
  review_count,
  status,
  sort_order,
  created_at,
  updated_at
FROM public.lenders
WHERE status = 'active';

-- security_invoker view respects RLS of caller; allow authenticated users to read active lenders via this view
-- We need a SELECT policy on lenders that returns only non-sensitive use through the view path.
-- Simpler: use security_definer view restricted to safe columns.
DROP VIEW IF EXISTS public.lenders_public;

CREATE VIEW public.lenders_public AS
SELECT
  id,
  name,
  description,
  logo_url,
  website,
  whatsapp_number,
  min_loan_amount,
  max_loan_amount,
  interest_rate,
  available_terms,
  approval_time_min_days,
  approval_time_max_days,
  average_rating,
  review_count,
  status,
  sort_order,
  created_at,
  updated_at
FROM public.lenders;

-- View runs with definer privileges of its owner (postgres) so it bypasses RLS — safe because columns are filtered.
ALTER VIEW public.lenders_public OWNER TO postgres;

GRANT SELECT ON public.lenders_public TO authenticated, anon;