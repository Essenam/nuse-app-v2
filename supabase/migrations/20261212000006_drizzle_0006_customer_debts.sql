CREATE TABLE public.customer_debts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  customer_name text NOT NULL CHECK (length(customer_name) BETWEEN 1 AND 80),
  customer_phone text CHECK (customer_phone IS NULL OR length(customer_phone) <= 30),
  what text CHECK (what IS NULL OR length(what) <= 200),
  amount numeric NOT NULL CHECK (amount > 0),
  date date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_debts TO authenticated;
GRANT ALL ON public.customer_debts TO service_role;
ALTER TABLE public.customer_debts ENABLE ROW LEVEL SECURITY;
CREATE INDEX customer_debts_user_idx ON public.customer_debts(user_id);
CREATE POLICY "Own debts select" ON public.customer_debts FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Own debts insert" ON public.customer_debts FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own debts update" ON public.customer_debts FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own debts delete" ON public.customer_debts FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.debt_repayments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  debt_id uuid NOT NULL REFERENCES public.customer_debts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  date date NOT NULL DEFAULT current_date,
  transaction_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.debt_repayments TO authenticated;
GRANT ALL ON public.debt_repayments TO service_role;
ALTER TABLE public.debt_repayments ENABLE ROW LEVEL SECURITY;
CREATE INDEX debt_repayments_debt_idx ON public.debt_repayments(debt_id);
CREATE POLICY "Own repayments select" ON public.debt_repayments FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Own repayments insert" ON public.debt_repayments FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id AND EXISTS (SELECT 1 FROM public.customer_debts d WHERE d.id = debt_id AND d.user_id = (select auth.uid())));
CREATE POLICY "Own repayments delete" ON public.debt_repayments FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);