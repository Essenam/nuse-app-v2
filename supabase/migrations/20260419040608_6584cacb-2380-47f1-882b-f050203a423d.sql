-- Prevent client-side manipulation of NUSE credit scores.
-- Only the service role (used by edge functions) may write to nuse_scores.
DROP POLICY IF EXISTS "Users insert own score" ON public.nuse_scores;
DROP POLICY IF EXISTS "Users update own score" ON public.nuse_scores;