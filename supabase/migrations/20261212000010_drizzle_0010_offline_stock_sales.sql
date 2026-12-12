CREATE OR REPLACE FUNCTION public.record_stock_sale(
  _sale_id uuid,
  _product_id uuid,
  _qty integer,
  _amount numeric,
  _unit_cost numeric,
  _on_credit boolean,
  _date date
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = 'public'
AS $function$
DECLARE
  _quantity integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.product_sales
    WHERE id = _sale_id AND user_id = auth.uid()
  ) THEN
    SELECT quantity INTO _quantity FROM public.products
    WHERE id = _product_id AND user_id = auth.uid();
    RETURN _quantity;
  END IF;

  SELECT quantity INTO _quantity FROM public.products
  WHERE id = _product_id AND user_id = auth.uid()
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  INSERT INTO public.product_sales (
    id, user_id, product_id, qty, amount, unit_cost, on_credit, date
  ) VALUES (
    _sale_id,
    auth.uid(),
    _product_id,
    GREATEST(COALESCE(_qty, 1), 1),
    GREATEST(COALESCE(_amount, 0), 0),
    _unit_cost,
    COALESCE(_on_credit, false),
    COALESCE(_date, CURRENT_DATE)
  );

  UPDATE public.products
  SET quantity = GREATEST(0, quantity - GREATEST(COALESCE(_qty, 1), 1))
  WHERE id = _product_id AND user_id = auth.uid()
  RETURNING quantity INTO _quantity;

  RETURN _quantity;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.record_stock_sale(uuid, uuid, integer, numeric, numeric, boolean, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.record_stock_sale(uuid, uuid, integer, numeric, numeric, boolean, date) TO authenticated, service_role;