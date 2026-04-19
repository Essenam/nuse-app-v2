-- Tighten the user UPDATE policy so users can only touch draft/pending rows
DROP POLICY IF EXISTS "Users update own applications" ON public.loan_applications;

CREATE POLICY "Users update own draft or pending applications"
ON public.loan_applications
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND status IN ('draft', 'pending'))
WITH CHECK (auth.uid() = user_id AND status IN ('draft', 'pending'));

-- Trigger: block non-admin users from changing protected columns
CREATE OR REPLACE FUNCTION public.protect_loan_application_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Admins can change anything
  IF public.has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;

  -- Non-admins must not change these protected columns
  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.lender_id IS DISTINCT FROM OLD.lender_id
     OR NEW.loan_amount IS DISTINCT FROM OLD.loan_amount
     OR NEW.loan_term_months IS DISTINCT FROM OLD.loan_term_months
     OR NEW.monthly_payment IS DISTINCT FROM OLD.monthly_payment
     OR NEW.total_interest IS DISTINCT FROM OLD.total_interest
     OR NEW.total_repayment IS DISTINCT FROM OLD.total_repayment
     OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
     OR NEW.funded_at IS DISTINCT FROM OLD.funded_at
     OR NEW.expected_funding_date IS DISTINCT FROM OLD.expected_funding_date
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.applied_at IS DISTINCT FROM OLD.applied_at
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
  THEN
    RAISE EXCEPTION 'Borrowers cannot modify protected loan application fields';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_loan_application_columns_trg ON public.loan_applications;
CREATE TRIGGER protect_loan_application_columns_trg
BEFORE UPDATE ON public.loan_applications
FOR EACH ROW
EXECUTE FUNCTION public.protect_loan_application_columns();

-- Safe withdrawal function for borrowers
CREATE OR REPLACE FUNCTION public.withdraw_loan_application(_application_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.loan_applications
  SET status = 'rejected',
      rejection_reason = 'Withdrawn by borrower',
      updated_at = now()
  WHERE id = _application_id
    AND user_id = auth.uid()
    AND status IN ('draft', 'pending');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found, not yours, or no longer withdrawable';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.withdraw_loan_application(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.withdraw_loan_application(uuid) TO authenticated;