CREATE OR REPLACE FUNCTION public.record_financial_operation(_operation_id uuid, _kind text, _payload jsonb)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); debt public.customer_debts%ROWTYPE; goal public.savings_goals%ROWTYPE; amt numeric; repaid numeric; day date; stock jsonb;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_operation_id::text,0));
 day := COALESCE((_payload->>'date')::date,CURRENT_DATE);
 amt := (_payload->>'amount')::numeric;
 IF amt IS NULL OR amt <= 0 THEN RAISE EXCEPTION 'Amount must be positive' USING ERRCODE='22023'; END IF;
 IF _kind='repayment' THEN
  IF EXISTS(SELECT 1 FROM public.debt_repayments WHERE id=_operation_id AND user_id=uid) THEN RETURN; END IF;
  SELECT * INTO debt FROM public.customer_debts WHERE id=(_payload->>'debtId')::uuid AND user_id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Debt not found' USING ERRCODE='22023'; END IF;
  SELECT COALESCE(sum(amount),0) INTO repaid FROM public.debt_repayments WHERE debt_id=debt.id AND user_id=uid;
  amt := LEAST(amt,GREATEST(0,debt.amount-repaid));
  IF amt<=0 THEN RETURN; END IF;
  INSERT INTO public.transactions(id,user_id,type,amount,category,date,description) VALUES(_operation_id,uid,'income',amt,'sales',day,COALESCE(_payload->>'description',''));
  INSERT INTO public.debt_repayments(id,debt_id,user_id,amount,date,transaction_id) VALUES(_operation_id,debt.id,uid,amt,day,_operation_id);
 ELSIF _kind='contribution' THEN
  IF EXISTS(SELECT 1 FROM public.savings_contributions WHERE id=_operation_id AND user_id=uid) THEN RETURN; END IF;
  SELECT * INTO goal FROM public.savings_goals WHERE id=(_payload->>'goalId')::uuid AND user_id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Goal not found' USING ERRCODE='22023'; END IF;
  IF COALESCE((_payload->>'alsoRecord')::boolean,false) THEN
   INSERT INTO public.transactions(id,user_id,type,amount,category,date,description) VALUES(_operation_id,uid,'expense',amt,'savings',day,COALESCE(_payload->>'description',''));
  END IF;
  INSERT INTO public.savings_contributions(id,goal_id,user_id,amount,date,transaction_id) VALUES(_operation_id,goal.id,uid,amt,day,CASE WHEN COALESCE((_payload->>'alsoRecord')::boolean,false) THEN _operation_id ELSE NULL END);
  IF goal.reminder_enabled THEN UPDATE public.savings_goals SET next_reminder_date=(CASE goal.rhythm WHEN 'daily' THEN day+interval '1 day' WHEN 'weekly' THEN day+interval '7 days' ELSE day+interval '1 month' END)::date WHERE id=goal.id AND user_id=uid; END IF;
 ELSIF _kind='credit_sale' THEN
  IF EXISTS(SELECT 1 FROM public.customer_debts WHERE id=_operation_id AND user_id=uid) THEN RETURN; END IF;
  IF NULLIF(trim(_payload->>'customerName'),'') IS NULL THEN RAISE EXCEPTION 'Customer name required' USING ERRCODE='22023'; END IF;
  INSERT INTO public.customer_debts(id,user_id,customer_name,customer_phone,what,amount,date) VALUES(_operation_id,uid,left(trim(_payload->>'customerName'),80),NULLIF(trim(_payload->>'customerPhone'),''),NULLIF(trim(_payload->>'description'),''),amt,day);
  stock := _payload->'stockSale';
  IF stock IS NOT NULL AND stock<>'null'::jsonb THEN PERFORM public.record_stock_sale(_operation_id,(stock->>'productId')::uuid,(stock->>'qty')::integer,amt,(stock->>'unitCost')::numeric,true,day); END IF;
 ELSE RAISE EXCEPTION 'Unknown operation' USING ERRCODE='22023'; END IF;
END; $$;
REVOKE EXECUTE ON FUNCTION public.record_financial_operation(uuid,text,jsonb) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.record_financial_operation(uuid,text,jsonb) TO authenticated,service_role;