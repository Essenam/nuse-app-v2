ALTER TABLE public.products ADD COLUMN cost_price numeric CHECK (cost_price IS NULL OR cost_price >= 0);

CREATE TABLE public.product_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  qty integer NOT NULL CHECK (qty > 0),
  amount numeric NOT NULL CHECK (amount >= 0),
  unit_cost numeric CHECK (unit_cost IS NULL OR unit_cost >= 0),
  on_credit boolean NOT NULL DEFAULT false,
  date date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.product_sales TO authenticated;
GRANT ALL ON public.product_sales TO service_role;
ALTER TABLE public.product_sales ENABLE ROW LEVEL SECURITY;
CREATE INDEX product_sales_user_date_idx ON public.product_sales (user_id, date DESC);
CREATE INDEX product_sales_product_idx ON public.product_sales (product_id);
CREATE POLICY "Own product sales select" ON public.product_sales FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own product sales insert" ON public.product_sales FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND product_id IN (SELECT id FROM public.products WHERE user_id = (select auth.uid())));
CREATE POLICY "Own product sales delete" ON public.product_sales FOR DELETE TO authenticated USING (user_id = (select auth.uid()));