-- Fix infinite recursion in mfi_staff_orgs RLS policy.
-- The "Owners manage seats in own org" policy referenced mfi_staff_orgs in its USING clause,
-- which triggered Postgres error 42P17. Replace with a SECURITY DEFINER helper.

CREATE OR REPLACE FUNCTION public.is_mfi_owner_of_org(_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.mfi_staff_orgs
    WHERE user_id = auth.uid()
      AND org_id = _org_id
      AND seat_role = 'owner'
  );
$$;

DROP POLICY IF EXISTS "Owners manage seats in own org" ON public.mfi_staff_orgs;

CREATE POLICY "Owners manage seats in own org"
ON public.mfi_staff_orgs
FOR ALL
TO authenticated
USING (public.is_mfi_owner_of_org(org_id))
WITH CHECK (public.is_mfi_owner_of_org(org_id));