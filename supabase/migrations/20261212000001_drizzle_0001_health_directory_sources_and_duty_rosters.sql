ALTER TABLE public.health_services
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS source_note text,
  ADD COLUMN IF NOT EXISTS checked_at date,
  ADD COLUMN IF NOT EXISTS next_review_at date,
  ADD COLUMN IF NOT EXISTS verified_by uuid,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS amu_note text,
  ADD COLUMN IF NOT EXISTS services_note text;

UPDATE public.health_services SET status = CASE WHEN verified AND active THEN 'published' ELSE 'draft' END;

CREATE OR REPLACE FUNCTION public.validate_health_service()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status NOT IN ('draft','published','archived') THEN
    RAISE EXCEPTION 'invalid status';
  END IF;
  IF NEW.status = 'published' THEN
    IF coalesce(trim(NEW.source_url),'') = '' OR NEW.checked_at IS NULL THEN
      RAISE EXCEPTION 'A source and a verification date are required before publishing';
    END IF;
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published' THEN
      NEW.verified_by := auth.uid();
      NEW.verified_at := now();
    END IF;
    NEW.verified := true;
    NEW.active := true;
  ELSE
    NEW.verified := false;
    NEW.active := false;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS health_services_validate ON public.health_services;
CREATE TRIGGER health_services_validate BEFORE INSERT OR UPDATE ON public.health_services
  FOR EACH ROW EXECUTE FUNCTION public.validate_health_service();

DROP POLICY IF EXISTS "Signed-in users read active services" ON public.health_services;
CREATE POLICY "Signed-in users read published services" ON public.health_services
  FOR SELECT TO authenticated
  USING (status = 'published' OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.pharmacy_duty_rosters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  valid_from date NOT NULL,
  valid_through date NOT NULL,
  source_url text NOT NULL,
  checked_at date NOT NULL,
  note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pharmacy_duty_rosters TO authenticated;
GRANT ALL ON public.pharmacy_duty_rosters TO service_role;
ALTER TABLE public.pharmacy_duty_rosters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read current rosters" ON public.pharmacy_duty_rosters FOR SELECT TO authenticated
  USING ((valid_from <= current_date AND valid_through >= current_date) OR public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins insert rosters" ON public.pharmacy_duty_rosters FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins update rosters" ON public.pharmacy_duty_rosters FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins delete rosters" ON public.pharmacy_duty_rosters FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.pharmacy_duty_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roster_id uuid NOT NULL REFERENCES public.pharmacy_duty_rosters(id) ON DELETE CASCADE,
  pharmacy_name text NOT NULL,
  neighborhood text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pharmacy_duty_entries TO authenticated;
GRANT ALL ON public.pharmacy_duty_entries TO service_role;
ALTER TABLE public.pharmacy_duty_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read entries of visible rosters" ON public.pharmacy_duty_entries FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.pharmacy_duty_rosters r WHERE r.id = roster_id));
CREATE POLICY "Admins insert entries" ON public.pharmacy_duty_entries FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins update entries" ON public.pharmacy_duty_entries FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins delete entries" ON public.pharmacy_duty_entries FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));