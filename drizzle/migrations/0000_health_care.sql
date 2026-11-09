CREATE TABLE public.health_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  neighborhood text,
  address text,
  phone text,
  whatsapp text,
  hours text,
  accepts_amu boolean NOT NULL DEFAULT false,
  cost_note text,
  verified boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.health_services TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.health_services TO authenticated;
GRANT ALL ON public.health_services TO service_role;
ALTER TABLE public.health_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read active services" ON public.health_services FOR SELECT TO authenticated
  USING (active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins insert services" ON public.health_services FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update services" ON public.health_services FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete services" ON public.health_services FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER health_services_touch BEFORE UPDATE ON public.health_services FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.health_service_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid NOT NULL REFERENCES public.health_services(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  reason text NOT NULL,
  note text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.health_service_reports TO authenticated;
GRANT ALL ON public.health_service_reports TO service_role;
ALTER TABLE public.health_service_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users create own reports" ON public.health_service_reports FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Admins read reports" ON public.health_service_reports FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin') OR user_id = auth.uid());
CREATE POLICY "Admins update reports" ON public.health_service_reports FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete reports" ON public.health_service_reports FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.get_support_whatsapp()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT value FROM public.app_settings WHERE key = 'support_whatsapp' LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.get_support_whatsapp() TO authenticated;

INSERT INTO public.app_settings(key, value) VALUES ('support_whatsapp', '+19522924410')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;