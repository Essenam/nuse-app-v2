-- Internal / trigger-only functions: backend only
REVOKE ALL ON FUNCTION public.enqueue_email(text, jsonb) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.delete_email(text, bigint) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.read_email_batch(text, integer, integer) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.cleanup_expired_phone_verifications() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_loan_application_columns() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated;

GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_email(text, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) TO service_role;

-- email_queue_dispatch() and email_queue_wake() are not created by any migration:
-- the email setup tool adds them outside migrations (see the post-migration steps
-- in 20260419051041_email_infra.sql). Only lock them down where they exist, so this
-- file also runs on a database rebuilt from migrations alone.
DO $$
BEGIN
  IF to_regprocedure('public.email_queue_dispatch()') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.email_queue_dispatch() FROM anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.email_queue_dispatch() TO service_role;
  END IF;
  IF to_regprocedure('public.email_queue_wake()') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.email_queue_wake() FROM anon, authenticated;
  END IF;
END $$;

-- Signed-in-only helpers
REVOKE ALL ON FUNCTION public.link_client_to_org(text, uuid) FROM anon;
REVOKE ALL ON FUNCTION public.unlink_client_from_org(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.current_score_status(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.current_user_org_id() FROM anon;
REVOKE ALL ON FUNCTION public.current_user_has_role(app_role) FROM anon;
REVOKE ALL ON FUNCTION public.is_mfi_owner_of_org(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.is_mfi_staff_for_client(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.is_super_admin(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.withdraw_loan_application(uuid) FROM anon;