-- Make current_user_org_id deterministic to prevent cross-org data leakage
-- when a staff member belongs to more than one organization.
CREATE OR REPLACE FUNCTION public.current_user_org_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT org_id
  FROM public.mfi_staff_orgs
  WHERE user_id = auth.uid()
  ORDER BY created_at ASC, org_id ASC
  LIMIT 1;
$function$;