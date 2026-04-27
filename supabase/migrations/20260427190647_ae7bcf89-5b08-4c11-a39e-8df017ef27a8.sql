-- Restrict reading of the raw invite token from the mfi_invites table.
-- Inviters can still see invite metadata (email, role, expiry, accepted status) but
-- cannot re-read the secret acceptance token after creation. Server-side code using
-- the service role key (e.g. edge functions) is unaffected.

REVOKE SELECT (token) ON public.mfi_invites FROM authenticated;
REVOKE SELECT (token) ON public.mfi_invites FROM anon;