ALTER TABLE public.self_declared_loans
  ADD COLUMN IF NOT EXISTS next_due_date date,
  ADD COLUMN IF NOT EXISTS frequency text NOT NULL DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS reminder_offset_days integer,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

CREATE TABLE public.savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  goal_type text NOT NULL DEFAULT 'other',
  name text NOT NULL,
  target_amount numeric NOT NULL DEFAULT 0,
  rhythm text NOT NULL DEFAULT 'monthly',
  rhythm_amount numeric,
  reminder_enabled boolean NOT NULL DEFAULT false,
  next_reminder_date date,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_goals TO authenticated;
GRANT ALL ON public.savings_goals TO service_role;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own savings goals" ON public.savings_goals FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.savings_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  date date NOT NULL DEFAULT current_date,
  transaction_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_contributions TO authenticated;
GRANT ALL ON public.savings_contributions TO service_role;
ALTER TABLE public.savings_contributions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own contributions" ON public.savings_contributions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.insurance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  insurer text NOT NULL,
  policy_number text,
  renewal_date date,
  next_payment_date date,
  payment_amount numeric,
  reminder_enabled boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.insurance_records TO authenticated;
GRANT ALL ON public.insurance_records TO service_role;
ALTER TABLE public.insurance_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own insurance" ON public.insurance_records FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.loan_request_status(_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _created timestamptz; _days int; _partner boolean; _name text;
BEGIN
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
END $$;
GRANT EXECUTE ON FUNCTION public.loan_request_status(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_loan_request_rules()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s jsonb;
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  s := public.loan_request_status(NEW.user_id);
  IF NOT (s->>'waiting_done')::boolean THEN RAISE EXCEPTION 'loan_waiting_period'; END IF;
  IF NOT (s->>'partner_confirmed')::boolean THEN RAISE EXCEPTION 'loan_no_partner'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER enforce_loan_request_rules BEFORE INSERT ON public.loan_applications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_loan_request_rules();

COMMENT ON TABLE public.health_services IS 'DEPRECATED: clinic directory removed from app';
COMMENT ON TABLE public.health_service_reports IS 'DEPRECATED: clinic directory removed from app';
COMMENT ON TABLE public.pharmacy_duty_rosters IS 'DEPRECATED: pharmacy directory removed from app';
COMMENT ON TABLE public.pharmacy_duty_entries IS 'DEPRECATED: pharmacy directory removed from app';