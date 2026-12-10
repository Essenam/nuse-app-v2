CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  price numeric CHECK (price IS NULL OR price >= 0),
  photo_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE INDEX products_user_idx ON public.products (user_id, created_at DESC);
CREATE POLICY "Own products select" ON public.products FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own products insert" ON public.products FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own products update" ON public.products FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own products delete" ON public.products FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE TRIGGER products_touch BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.profiles ADD COLUMN avatar_path text;

CREATE POLICY "Own photos read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'user-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Own photos insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'user-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Own photos update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'user-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Own photos delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'user-photos' AND (storage.foldername(name))[1] = (select auth.uid())::text);