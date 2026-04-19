-- Drop the security-definer view; replace with a SECURITY DEFINER function returning a clean shape.
DROP VIEW IF EXISTS public.lenders_public;

CREATE OR REPLACE FUNCTION public.get_lenders_public()
RETURNS TABLE (
  id uuid,
  name text,
  description text,
  logo_url text,
  website text,
  whatsapp_number text,
  min_loan_amount numeric,
  max_loan_amount numeric,
  interest_rate numeric,
  available_terms integer[],
  approval_time_min_days integer,
  approval_time_max_days integer,
  average_rating numeric,
  review_count integer,
  status text,
  sort_order integer,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    id, name, description, logo_url, website, whatsapp_number,
    min_loan_amount, max_loan_amount, interest_rate, available_terms,
    approval_time_min_days, approval_time_max_days,
    average_rating, review_count, status, sort_order, created_at, updated_at
  FROM public.lenders
  WHERE status = 'active'
  ORDER BY sort_order ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_lenders_public() TO authenticated, anon;