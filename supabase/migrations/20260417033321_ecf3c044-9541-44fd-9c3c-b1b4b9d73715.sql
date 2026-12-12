-- Helper function
CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = 'super_admin'
  )
$$;

-- user_roles: only super admins can insert/delete roles
DROP POLICY IF EXISTS "Admins can insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can delete roles" ON public.user_roles;

CREATE POLICY "Super admins can insert roles"
ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins can delete roles"
ON public.user_roles FOR DELETE TO authenticated
USING (public.is_super_admin(auth.uid()));

-- custom_categories: only super admins can delete
DROP POLICY IF EXISTS "Admins can delete categories" ON public.custom_categories;
CREATE POLICY "Super admins can delete categories"
ON public.custom_categories FOR DELETE TO authenticated
USING (public.is_super_admin(auth.uid()));

-- Promote current admin to super_admin
-- Only where that account exists (the production database); a fresh database has no such user.
INSERT INTO public.user_roles (user_id, role)
SELECT '9609f7ce-603d-4227-986d-f16b27736aa9', 'super_admin'
WHERE EXISTS (SELECT 1 FROM auth.users WHERE id = '9609f7ce-603d-4227-986d-f16b27736aa9')
ON CONFLICT DO NOTHING;