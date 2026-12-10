CREATE OR REPLACE FUNCTION public.sell_product(_product_id uuid, _qty integer)
RETURNS integer LANGUAGE sql SECURITY INVOKER SET search_path = public AS $$
  UPDATE public.products SET quantity = GREATEST(0, quantity - GREATEST(_qty, 0))
  WHERE id = _product_id AND user_id = auth.uid()
  RETURNING quantity;
$$;
REVOKE EXECUTE ON FUNCTION public.sell_product(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sell_product(uuid, integer) TO authenticated, service_role;