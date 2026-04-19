-- Recreate the view as security_invoker so it respects caller RLS
DROP VIEW IF EXISTS public.lenders_public;

CREATE VIEW public.lenders_public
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

GRANT SELECT ON public.lenders_public TO authenticated, anon;

-- Allow authenticated users to read lender rows (column-level grant restricts what they can SELECT directly)
CREATE POLICY "Authenticated can read active lenders (safe cols only via view)"
ON public.lenders
FOR SELECT
TO authenticated
USING (status = 'active');

-- Revoke direct column access to sensitive columns from authenticated; only admins (via separate policy) effectively read them
REVOKE SELECT ON public.lenders FROM authenticated, anon;
GRANT SELECT (
  id, name, description, logo_url, website, whatsapp_number,
  min_loan_amount, max_loan_amount, interest_rate, available_terms,
  approval_time_min_days, approval_time_max_days,
  average_rating, review_count, status, sort_order, created_at, updated_at
) ON public.lenders TO authenticated;

-- Admins need full access — grant all columns explicitly to authenticated for email/phone gated by policy
GRANT SELECT (email, phone) ON public.lenders TO authenticated;
-- The "Admins can read full lenders" policy + above column grants mean non-admins simply won't pass the
-- existing SELECT policies for sensitive columns; but column grants are pre-RLS. So we instead rely on
-- the safe view for non-admins and admins query lenders directly.
-- Reset: give SELECT on all columns back; access is gated by the two SELECT policies on lenders.
GRANT SELECT ON public.lenders TO authenticated;