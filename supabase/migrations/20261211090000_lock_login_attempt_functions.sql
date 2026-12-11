-- Audit H2: the login lockout helpers were callable straight from the app.
-- Anyone could lock any phone number out (record_login_failure) and any
-- signed-in user could reset a number's counter (clear_login_attempts).
-- Only the login-with-pin server function (service role) needs them.
REVOKE EXECUTE ON FUNCTION public.login_attempt_status(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_login_failure(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.clear_login_attempts(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.login_attempt_status(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_login_failure(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.clear_login_attempts(text) TO service_role;
