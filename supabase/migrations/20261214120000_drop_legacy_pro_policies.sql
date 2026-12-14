-- Remove the old catch-all policies on the Pro tables. They let any signed-in
-- user write their own stock items and goals, which bypassed the Pro-tier
-- checks in the newer per-action policies (see migrations 0013 and 0014).
-- Admin access to pro_lessons is kept by pro_lessons_read/insert/update/delete.
DROP POLICY IF EXISTS inventory_own ON public.inventory_items;
DROP POLICY IF EXISTS pro_goals_own ON public.pro_goals;
DROP POLICY IF EXISTS admin_all_pro_lessons ON public.pro_lessons;
DROP POLICY IF EXISTS pro_users_read_lessons ON public.pro_lessons;
