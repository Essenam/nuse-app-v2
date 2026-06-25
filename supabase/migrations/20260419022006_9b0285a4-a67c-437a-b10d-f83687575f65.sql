-- 1. Column-level lockdown on lenders.email / lenders.phone for non-admins
-- Remove the broad authenticated SELECT we granted earlier
REVOKE SELECT ON public.lenders FROM authenticated, anon;

-- Re-grant SELECT only on non-sensitive columns to authenticated
GRANT SELECT (
  id, name, description, logo_url, website, whatsapp_number,
  min_loan_amount, max_loan_amount, interest_rate, available_terms,
  approval_time_min_days, approval_time_max_days,
  average_rating, review_count, status, sort_order, created_at, updated_at
) ON public.lenders TO authenticated;

-- Admin-only access to email/phone columns: handled by a SECURITY DEFINER view used by admin UI
CREATE OR REPLACE VIEW public.lenders_admin
WITH (security_invoker = true) AS
SELECT * FROM public.lenders;

GRANT SELECT ON public.lenders_admin TO authenticated;

-- The lenders_admin view will only return rows the caller is allowed to see by lenders RLS.
-- Ensure admins keep a SELECT policy that returns all columns and rows.
-- (Admins already have "Admins can read full lenders" + "Authenticated can read active lenders")
-- For non-admins, attempting `SELECT email, phone FROM lenders` will be blocked at column-grant level.

-- 2. Lock down user_roles INSERT for the bootstrap edge case.
-- Drop the existing INSERT policy and recreate it to ALSO block self-assignment.
DROP POLICY IF EXISTS "Super admins can insert roles" ON public.user_roles;

CREATE POLICY "Super admins can insert roles (not self)"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_super_admin(auth.uid())
  AND user_id <> auth.uid()
);

-- 3. Add missing UPDATE policy on voice-corrections storage bucket
CREATE POLICY "Users can update own voice corrections"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'voice-corrections'
  AND (auth.uid())::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'voice-corrections'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);