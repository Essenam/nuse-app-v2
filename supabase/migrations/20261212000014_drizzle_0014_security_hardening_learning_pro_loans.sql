DROP POLICY IF EXISTS pro_goals_insert ON public.pro_goals;
DROP POLICY IF EXISTS pro_goals_update ON public.pro_goals;
CREATE POLICY pro_goals_insert ON public.pro_goals FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.tier = 'pro'));
CREATE POLICY pro_goals_update ON public.pro_goals FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.tier = 'pro'));

DROP POLICY IF EXISTS inventory_items_insert ON public.inventory_items;
DROP POLICY IF EXISTS inventory_items_update ON public.inventory_items;
CREATE POLICY inventory_items_insert ON public.inventory_items FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.tier = 'pro'));
CREATE POLICY inventory_items_update ON public.inventory_items FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.tier = 'pro'));

-- Lesson progress: clients may only record a lesson as started; completion goes through complete_lesson.
DROP POLICY IF EXISTS "Users can insert own lesson progress" ON public.lesson_progress;
DROP POLICY IF EXISTS "Users can update own lesson progress" ON public.lesson_progress;
CREATE POLICY "Users can insert own lesson progress" ON public.lesson_progress FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND completed = false AND quiz_score IS NULL);

CREATE OR REPLACE FUNCTION public.complete_lesson(_lesson_key text, _answers jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _lesson uuid; _total int; _answered int; _score int;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  SELECT id INTO _lesson FROM learning_lessons WHERE lesson_key = _lesson_key AND status = 'published' LIMIT 1;
  IF _lesson IS NULL THEN RAISE EXCEPTION 'lesson_not_found'; END IF;
  SELECT count(*),
         count(*) FILTER (WHERE _answers ? q.id::text),
         count(*) FILTER (WHERE (_answers ->> q.id::text) ~ '^\d+$' AND (_answers ->> q.id::text)::int = q.correct_index)
    INTO _total, _answered, _score
  FROM learning_questions q WHERE q.lesson_id = _lesson;
  IF _answered < _total THEN RAISE EXCEPTION 'quiz_incomplete'; END IF;
  INSERT INTO lesson_progress (user_id, lesson_id, completed, quiz_score)
  VALUES (_uid, _lesson_key, true, _score)
  ON CONFLICT (user_id, lesson_id) DO UPDATE SET completed = true, quiz_score = EXCLUDED.quiz_score;
  RETURN _score;
END $$;
REVOKE EXECUTE ON FUNCTION public.complete_lesson(text, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.complete_lesson(text, jsonb) TO authenticated;

-- Admins edit answers and pass marks, so they cannot certify themselves.
CREATE OR REPLACE FUNCTION public.submit_final_assessment(_program_id uuid, _answers jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _total int; _score int; _pct int; _passed boolean;
  _missing int; _missed uuid[]; _name text; _cert record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF public.has_role(_uid, 'admin'::app_role) OR public.is_super_admin(_uid) THEN
    RAISE EXCEPTION 'admins_cannot_certify';
  END IF;
  SELECT pass_percent INTO _pct FROM learning_programs WHERE id = _program_id AND active;
  IF _pct IS NULL THEN RAISE EXCEPTION 'program_not_found'; END IF;

  SELECT count(*) INTO _missing
  FROM learning_lessons l JOIN learning_chapters c ON c.id = l.chapter_id
  WHERE c.program_id = _program_id AND l.status = 'published' AND l.required
    AND NOT EXISTS (SELECT 1 FROM lesson_progress p WHERE p.user_id = _uid AND p.lesson_id = l.lesson_key AND p.completed);
  IF _missing > 0 THEN RETURN jsonb_build_object('error', 'lessons_missing', 'missing', _missing); END IF;

  SELECT count(*),
         count(*) FILTER (WHERE (_answers ->> q.id::text)::int = q.correct_index),
         coalesce(array_agg(DISTINCT q.lesson_id) FILTER (WHERE (_answers ->> q.id::text) IS NULL OR (_answers ->> q.id::text)::int <> q.correct_index), '{}')
    INTO _total, _score, _missed
  FROM learning_questions q JOIN learning_lessons l ON l.id = q.lesson_id JOIN learning_chapters c ON c.id = l.chapter_id
  WHERE c.program_id = _program_id AND q.in_final AND l.status = 'published';
  IF _total = 0 THEN RETURN jsonb_build_object('error', 'no_questions'); END IF;

  _passed := (_score * 100) >= (_pct * _total);
  INSERT INTO learning_assessment_attempts (user_id, program_id, score, total, passed, missed_lesson_ids)
  VALUES (_uid, _program_id, _score, _total, _passed, _missed);

  IF _passed THEN
    SELECT coalesce(nullif(trim(name), ''), phone) INTO _name FROM profiles WHERE id = _uid;
    INSERT INTO learning_certificates (user_id, program_id, recipient_name)
    VALUES (_uid, _program_id, coalesce(_name, ''))
    ON CONFLICT (user_id, program_id) DO NOTHING;
  END IF;
  SELECT * INTO _cert FROM learning_certificates WHERE user_id = _uid AND program_id = _program_id;
  RETURN jsonb_build_object('score', _score, 'total', _total, 'passed', _passed, 'pass_percent', _pct,
    'missed_lesson_ids', to_jsonb(_missed),
    'certificate', CASE WHEN _cert.id IS NULL THEN NULL ELSE jsonb_build_object('recipient_name', _cert.recipient_name, 'issued_at', _cert.issued_at) END);
END $function$;

-- Borrowers can only open draft/pending requests.
CREATE OR REPLACE FUNCTION public.enforce_loan_request_rules()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE s jsonb;
BEGIN
  IF public.has_role(auth.uid(), 'admin') OR public.is_super_admin(auth.uid()) THEN RETURN NEW; END IF;
  IF NEW.status NOT IN ('draft', 'pending') OR NEW.approved_at IS NOT NULL OR NEW.funded_at IS NOT NULL OR NEW.rejection_reason IS NOT NULL THEN
    RAISE EXCEPTION 'loan_invalid_status';
  END IF;
  s := public.loan_request_status(NEW.user_id);
  IF NOT (s->>'waiting_done')::boolean THEN RAISE EXCEPTION 'loan_waiting_period'; END IF;
  IF NOT (s->>'partner_confirmed')::boolean THEN RAISE EXCEPTION 'loan_no_partner'; END IF;
  RETURN NEW;
END $function$;

-- Partner staff cannot review their own score.
DROP POLICY IF EXISTS "MFI staff insert inquiries for own clients" ON public.nuse_score_inquiries;
CREATE POLICY "MFI staff insert inquiries for own clients" ON public.nuse_score_inquiries FOR INSERT TO authenticated
  WITH CHECK (org_id = public.current_user_org_id() AND public.is_mfi_staff_for_client(client_id) AND reviewer_id = auth.uid() AND client_id <> auth.uid());
DROP POLICY IF EXISTS "Reviewers update own inquiries" ON public.nuse_score_inquiries;
CREATE POLICY "Reviewers update own inquiries" ON public.nuse_score_inquiries FOR UPDATE TO authenticated
  USING (org_id = public.current_user_org_id() AND reviewer_id = auth.uid() AND client_id <> auth.uid())
  WITH CHECK (org_id = public.current_user_org_id() AND reviewer_id = auth.uid() AND client_id <> auth.uid());