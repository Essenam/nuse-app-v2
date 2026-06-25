-- =========================================
-- LENDERS
-- =========================================
CREATE TABLE public.lenders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  logo_url TEXT,
  description TEXT,
  website TEXT,
  phone TEXT,
  email TEXT,
  whatsapp_number TEXT,
  min_loan_amount NUMERIC NOT NULL DEFAULT 0,
  max_loan_amount NUMERIC NOT NULL DEFAULT 0,
  interest_rate NUMERIC NOT NULL DEFAULT 0,
  available_terms INTEGER[] NOT NULL DEFAULT '{}',
  approval_time_min_days INTEGER NOT NULL DEFAULT 1,
  approval_time_max_days INTEGER NOT NULL DEFAULT 7,
  average_rating NUMERIC NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.lenders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read lenders"
  ON public.lenders FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can insert lenders"
  ON public.lenders FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update lenders"
  ON public.lenders FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Super admins can delete lenders"
  ON public.lenders FOR DELETE TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE TRIGGER lenders_touch_updated_at
  BEFORE UPDATE ON public.lenders
  FOR EACH ROW EXECUTE FUNCTION public.touch_app_settings_updated_at();

-- Seed lenders
INSERT INTO public.lenders (name, description, min_loan_amount, max_loan_amount, interest_rate, available_terms, approval_time_min_days, approval_time_max_days, average_rating, review_count, sort_order)
VALUES
  ('FINCA MicroFinance', 'Trusted microfinance institution serving women entrepreneurs across West Africa.', 10000, 200000, 18, ARRAY[6,12,24], 1, 2, 4.5, 1200, 1),
  ('Kiva Loans', 'Community-funded loans with low interest rates.', 5000, 100000, 12, ARRAY[12], 2, 5, 4.2, 856, 2),
  ('Local Bank', 'Larger loans for established businesses.', 50000, 1000000, 22, ARRAY[6,12,24], 5, 7, 3.8, 340, 3),
  ('Tigo Mobile Money Lending', 'Fast same-day loans via mobile money.', 5000, 50000, 15, ARRAY[3,6], 0, 1, 4.3, 2100, 4);

-- =========================================
-- LOAN APPLICATIONS
-- =========================================
CREATE TABLE public.loan_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  lender_id UUID NOT NULL REFERENCES public.lenders(id) ON DELETE RESTRICT,
  loan_amount NUMERIC NOT NULL,
  loan_term_months INTEGER NOT NULL,
  loan_purpose TEXT,
  loan_purpose_details TEXT,
  monthly_payment NUMERIC NOT NULL DEFAULT 0,
  total_interest NUMERIC NOT NULL DEFAULT 0,
  total_repayment NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  rejection_reason TEXT,
  applied_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  funded_at TIMESTAMPTZ,
  expected_funding_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_loan_applications_user ON public.loan_applications(user_id);
CREATE INDEX idx_loan_applications_status ON public.loan_applications(status);

ALTER TABLE public.loan_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own applications"
  ON public.loan_applications FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins read all applications"
  ON public.loan_applications FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users insert own applications"
  ON public.loan_applications FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own applications"
  ON public.loan_applications FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins update applications"
  ON public.loan_applications FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Super admins delete applications"
  ON public.loan_applications FOR DELETE TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE TRIGGER loan_applications_touch_updated_at
  BEFORE UPDATE ON public.loan_applications
  FOR EACH ROW EXECUTE FUNCTION public.touch_app_settings_updated_at();

-- =========================================
-- LOAN PAYMENTS
-- =========================================
CREATE TABLE public.loan_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_application_id UUID NOT NULL REFERENCES public.loan_applications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  payment_number INTEGER NOT NULL,
  amount NUMERIC NOT NULL,
  due_date DATE NOT NULL,
  paid_date DATE,
  paid_amount NUMERIC,
  status TEXT NOT NULL DEFAULT 'pending',
  payment_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_loan_payments_app ON public.loan_payments(loan_application_id);
CREATE INDEX idx_loan_payments_user ON public.loan_payments(user_id);

ALTER TABLE public.loan_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own payments"
  ON public.loan_payments FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins read all payments"
  ON public.loan_payments FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users insert own payments"
  ON public.loan_payments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own payments"
  ON public.loan_payments FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins update payments"
  ON public.loan_payments FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Super admins delete payments"
  ON public.loan_payments FOR DELETE TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE TRIGGER loan_payments_touch_updated_at
  BEFORE UPDATE ON public.loan_payments
  FOR EACH ROW EXECUTE FUNCTION public.touch_app_settings_updated_at();

-- =========================================
-- LOAN DEFERMENTS
-- =========================================
CREATE TABLE public.loan_deferments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_application_id UUID NOT NULL REFERENCES public.loan_applications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  payment_number INTEGER,
  reason TEXT NOT NULL,
  reason_details TEXT,
  requested_deferment_months INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'requested',
  lender_response TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_loan_deferments_app ON public.loan_deferments(loan_application_id);

ALTER TABLE public.loan_deferments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own deferments"
  ON public.loan_deferments FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins read all deferments"
  ON public.loan_deferments FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users insert own deferments"
  ON public.loan_deferments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins update deferments"
  ON public.loan_deferments FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Super admins delete deferments"
  ON public.loan_deferments FOR DELETE TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE TRIGGER loan_deferments_touch_updated_at
  BEFORE UPDATE ON public.loan_deferments
  FOR EACH ROW EXECUTE FUNCTION public.touch_app_settings_updated_at();

-- =========================================
-- NUSE SCORES (cached)
-- =========================================
CREATE TABLE public.nuse_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  score INTEGER NOT NULL DEFAULT 0,
  tier TEXT NOT NULL DEFAULT 'learning',
  days_tracked INTEGER NOT NULL DEFAULT 0,
  avg_monthly_income NUMERIC NOT NULL DEFAULT 0,
  avg_monthly_expense NUMERIC NOT NULL DEFAULT 0,
  avg_monthly_profit NUMERIC NOT NULL DEFAULT 0,
  recommended_min NUMERIC NOT NULL DEFAULT 0,
  recommended_max NUMERIC NOT NULL DEFAULT 0,
  breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_nuse_scores_user ON public.nuse_scores(user_id);

ALTER TABLE public.nuse_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own score"
  ON public.nuse_scores FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins read all scores"
  ON public.nuse_scores FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users insert own score"
  ON public.nuse_scores FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own score"
  ON public.nuse_scores FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Super admins delete scores"
  ON public.nuse_scores FOR DELETE TO authenticated
  USING (is_super_admin(auth.uid()));

CREATE TRIGGER nuse_scores_touch_updated_at
  BEFORE UPDATE ON public.nuse_scores
  FOR EACH ROW EXECUTE FUNCTION public.touch_app_settings_updated_at();