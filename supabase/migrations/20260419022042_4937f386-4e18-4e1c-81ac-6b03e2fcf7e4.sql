-- Remove broad SELECT on lenders; only admins can read the base table now.
DROP POLICY IF EXISTS "Authenticated can read active lenders (safe cols only via view)" ON public.lenders;

-- The lenders_public view is security_invoker, so reading via it will hit RLS too.
-- Switch it to a SECURITY DEFINER pattern via a function table-returning approach is heavy;
-- simpler: make the view owned by postgres and use security_invoker=false (definer) which is acceptable
-- because the view exposes ONLY non-sensitive columns and an explicit status='active' filter.
DROP VIEW IF EXISTS public.lenders_public;

CREATE VIEW public.lenders_public AS
SELECT
  id, name, description, logo_url, website, whatsapp_number,
  min_loan_amount, max_loan_amount, interest_rate, available_terms,
  approval_time_min_days, approval_time_max_days,
  average_rating, review_count, status, sort_order, created_at, updated_at
FROM public.lenders
WHERE status = 'active';

ALTER VIEW public.lenders_public OWNER TO postgres;
GRANT SELECT ON public.lenders_public TO authenticated, anon;

-- Drop the admin-only convenience view we added (admins can query lenders directly via their RLS policy)
DROP VIEW IF EXISTS public.lenders_admin;

-- Tighten user_roles INSERT: only super_admins can insert, never the super_admin role itself,
-- and never assign any role to themselves.
DROP POLICY IF EXISTS "Super admins can insert roles (not self)" ON public.user_roles;

CREATE POLICY "Super admins can insert non-super roles to others"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_super_admin(auth.uid())
  AND user_id <> auth.uid()
  AND role <> 'super_admin'::public.app_role
);