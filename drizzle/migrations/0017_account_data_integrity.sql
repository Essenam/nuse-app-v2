-- Audit H6 + M9 (confirmed with the 11 Dec schema export).
-- Rows left behind by accounts that no longer exist (orphans) are deleted
-- first: this cannot be undone. Then every row is tied to its account, so
-- deleting an account removes everything that belonged to it.

-- 0. Delete orphan rows: children first, then their parents.
DO $$
DECLARE t text; gone bigint;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'debt_repayments', 'product_sales', 'savings_contributions',
    'customer_debts', 'products', 'savings_goals', 'insurance_records',
    'learning_assessment_attempts', 'learning_certificates'
  ] LOOP
    EXECUTE format(
      'DELETE FROM public.%I x WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = x.user_id)', t);
    GET DIAGNOSTICS gone = ROW_COUNT;
    IF gone > 0 THEN
      RAISE NOTICE 'orphan rows deleted from %: %', t, gone;
    END IF;
  END LOOP;
END $$;

-- 1. Every row belongs to an account and goes away with it.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'customer_debts', 'debt_repayments', 'products', 'product_sales',
    'savings_goals', 'savings_contributions', 'insurance_records',
    'learning_assessment_attempts', 'learning_certificates'
  ] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = t || '_user_id_account_fkey' AND conrelid = ('public.' || t)::regclass
    ) THEN
      EXECUTE format(
        'ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE',
        t, t || '_user_id_account_fkey');
    END IF;
  END LOOP;
END $$;

-- 2. A repayment and the income it created live and die together.
--    Deleting a debt (which cascades to its repayments) or a repayment also
--    removes its income line; deleting that income line from the history
--    removes the repayment, so the debt shows as owed again.
CREATE OR REPLACE FUNCTION public.repayment_drop_income()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.transaction_id IS NOT NULL THEN
    DELETE FROM public.transactions WHERE id = OLD.transaction_id AND user_id = OLD.user_id;
  END IF;
  RETURN OLD;
END $$;

CREATE OR REPLACE FUNCTION public.income_drop_repayment()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  DELETE FROM public.debt_repayments WHERE transaction_id = OLD.id AND user_id = OLD.user_id;
  RETURN OLD;
END $$;

REVOKE ALL ON FUNCTION public.repayment_drop_income() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.income_drop_repayment() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS repayment_drop_income ON public.debt_repayments;
CREATE TRIGGER repayment_drop_income AFTER DELETE ON public.debt_repayments
  FOR EACH ROW EXECUTE FUNCTION public.repayment_drop_income();

DROP TRIGGER IF EXISTS income_drop_repayment ON public.transactions;
CREATE TRIGGER income_drop_repayment AFTER DELETE ON public.transactions
  FOR EACH ROW WHEN (OLD.type = 'income')
  EXECUTE FUNCTION public.income_drop_repayment();

-- 3. A debt cannot be lowered below what was already repaid.
CREATE OR REPLACE FUNCTION public.guard_debt_amount()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE repaid numeric;
BEGIN
  IF NEW.amount IS DISTINCT FROM OLD.amount THEN
    SELECT coalesce(sum(amount), 0) INTO repaid FROM public.debt_repayments WHERE debt_id = OLD.id;
    IF NEW.amount < repaid THEN
      RAISE EXCEPTION 'debt_below_repaid' USING ERRCODE = '23514',
        HINT = 'The amount cannot be lower than what was already repaid.';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_debt_amount() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_debt_amount ON public.customer_debts;
CREATE TRIGGER guard_debt_amount BEFORE UPDATE OF amount ON public.customer_debts
  FOR EACH ROW EXECUTE FUNCTION public.guard_debt_amount();

-- 4. A savings contribution must go to one of the person's own goals
--    (same rule debt_repayments and product_sales already follow).
DROP POLICY IF EXISTS "Users manage own contributions" ON public.savings_contributions;
CREATE POLICY "Users manage own contributions" ON public.savings_contributions
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.savings_goals g WHERE g.id = goal_id AND g.user_id = auth.uid())
  );

-- Lookup used by the income → repayment trigger.
CREATE INDEX IF NOT EXISTS debt_repayments_transaction_idx ON public.debt_repayments (transaction_id);
