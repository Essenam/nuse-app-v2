-- 1. Only Nuse admins can attach a client account to an organization.
CREATE OR REPLACE FUNCTION public.link_client_to_org(_phone text, _org_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _profile_id UUID;
  _existing_org UUID;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin'::app_role) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Not authorized to link clients to this organization';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = _org_id) THEN
    RAISE EXCEPTION 'Organization not found';
  END IF;

  SELECT id, mfi_id INTO _profile_id, _existing_org
  FROM public.profiles
  WHERE phone = _phone
  LIMIT 1;

  IF _profile_id IS NULL THEN
    RETURN 'no_profile_found';
  END IF;

  IF _existing_org IS NOT NULL AND _existing_org <> _org_id THEN
    RETURN 'already_linked_other';
  END IF;

  IF _existing_org = _org_id THEN
    RETURN 'already_linked_same';
  END IF;

  UPDATE public.profiles SET mfi_id = _org_id WHERE id = _profile_id;
  RETURN 'linked';
END;
$function$;

-- 2. Loan eligibility: only for yourself (admins may check anyone).
CREATE OR REPLACE FUNCTION public.loan_request_status(_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _created timestamptz; _days int; _partner boolean; _name text;
BEGIN
  IF auth.uid() IS NOT NULL
     AND _user_id IS DISTINCT FROM auth.uid()
     AND NOT public.has_role(auth.uid(), 'admin'::app_role)
     AND NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  SELECT created_at INTO _created FROM profiles WHERE id = _user_id;
  SELECT COALESCE(NULLIF(value,'')::int, 90) INTO _days FROM app_settings WHERE key = 'loan_waiting_days';
  _days := COALESCE(_days, 90);
  SELECT value = 'true' INTO _partner FROM app_settings WHERE key = 'loan_partner_confirmed';
  SELECT value INTO _name FROM app_settings WHERE key = 'loan_partner_name';
  RETURN jsonb_build_object(
    'registered_at', _created,
    'waiting_days', _days,
    'eligible_from', (_created + make_interval(days => _days)),
    'waiting_done', _created IS NOT NULL AND now() >= _created + make_interval(days => _days),
    'partner_confirmed', COALESCE(_partner, false),
    'partner_name', _name);
END $function$;
REVOKE ALL ON FUNCTION public.loan_request_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.loan_request_status(uuid) TO authenticated, service_role;

-- 3. Sign-in lockout helpers: server (service role) only.
REVOKE ALL ON FUNCTION public.record_login_failure(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.login_attempt_status(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.clear_login_attempts(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_login_failure(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.login_attempt_status(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.clear_login_attempts(text) TO service_role;

-- 4. Credit-score status: only the client herself, her organization staff, or admins.
CREATE OR REPLACE FUNCTION public.current_score_status(_client_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN NOT (
      auth.uid() = _client_id
      OR public.is_mfi_staff_for_client(_client_id)
      OR public.has_role(auth.uid(), 'admin'::app_role)
      OR public.is_super_admin(auth.uid())
    ) THEN NULL
    WHEN NOT EXISTS (
      SELECT 1 FROM public.nuse_score_inquiries
      WHERE client_id = _client_id AND status = 'verified'
    ) THEN 'estimated'
    WHEN EXISTS (
      SELECT 1 FROM public.nuse_score_inquiries
      WHERE client_id = _client_id
        AND status = 'verified'
        AND valid_until >= current_date
    ) THEN 'verified'
    ELSE 'expired'
  END;
$function$;
REVOKE ALL ON FUNCTION public.current_score_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_score_status(uuid) TO authenticated, service_role;

-- 5. Loan payments: borrowers can only report a payment; admins confirm it.
CREATE OR REPLACE FUNCTION public.protect_loan_payment_columns()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL
     OR public.has_role(auth.uid(), 'admin'::app_role)
     OR public.is_super_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status IS DISTINCT FROM 'pending'
       OR NEW.paid_amount IS NOT NULL
       OR NEW.paid_date IS NOT NULL THEN
      RAISE EXCEPTION 'New payments must start as pending';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.loan_applications a
      WHERE a.id = NEW.loan_application_id
        AND a.user_id = NEW.user_id
        AND a.status = 'active'
    ) THEN
      RAISE EXCEPTION 'Payments can only be added to your own active loan';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE by a borrower
  IF OLD.status = 'paid' THEN
    RAISE EXCEPTION 'A confirmed payment cannot be changed';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'reported' THEN
    RAISE EXCEPTION 'Borrowers can only report a payment; it is confirmed by the team';
  END IF;
  IF NEW.paid_amount IS DISTINCT FROM OLD.paid_amount
     OR NEW.amount IS DISTINCT FROM OLD.amount
     OR NEW.due_date IS DISTINCT FROM OLD.due_date
     OR NEW.payment_number IS DISTINCT FROM OLD.payment_number
     OR NEW.loan_application_id IS DISTINCT FROM OLD.loan_application_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Borrowers cannot modify protected payment fields';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS protect_loan_payment_columns_trg ON public.loan_payments;
CREATE TRIGGER protect_loan_payment_columns_trg
  BEFORE INSERT OR UPDATE ON public.loan_payments
  FOR EACH ROW EXECUTE FUNCTION public.protect_loan_payment_columns();

DROP POLICY IF EXISTS "Users update own payments" ON public.loan_payments;
CREATE POLICY "Users update own payments" ON public.loan_payments
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 6. App settings: only admins read the table; public values go through dedicated functions.
DROP POLICY IF EXISTS "Authenticated can read settings" ON public.app_settings;
CREATE POLICY "Admins can read settings" ON public.app_settings
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.is_super_admin(auth.uid()));

-- 7. Learning content: learners only see content of active programs and published lessons.
DROP POLICY IF EXISTS "Signed-in users read programs" ON public.learning_programs;
CREATE POLICY "Signed-in users read programs" ON public.learning_programs
  FOR SELECT TO authenticated
  USING (active OR public.is_learning_admin());

DROP POLICY IF EXISTS "Signed-in users read chapters" ON public.learning_chapters;
CREATE POLICY "Signed-in users read chapters" ON public.learning_chapters
  FOR SELECT TO authenticated
  USING (
    public.is_learning_admin()
    OR EXISTS (SELECT 1 FROM public.learning_programs p WHERE p.id = program_id AND p.active)
  );

DROP POLICY IF EXISTS "Signed-in users read questions" ON public.learning_questions;
CREATE POLICY "Signed-in users read questions" ON public.learning_questions
  FOR SELECT TO authenticated
  USING (
    public.is_learning_admin()
    OR EXISTS (
      SELECT 1
      FROM public.learning_lessons l
      JOIN public.learning_chapters c ON c.id = l.chapter_id
      JOIN public.learning_programs p ON p.id = c.program_id
      WHERE l.id = lesson_id AND l.status = 'published' AND p.active
    )
  );

-- 8. Phone codes are bound to the request that created them.
ALTER TABLE public.phone_verifications ADD COLUMN IF NOT EXISTS request_token_hash text;