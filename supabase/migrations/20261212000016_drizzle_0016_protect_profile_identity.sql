-- Audit H1: "Users can update own profile" let a user change any column of
-- her own row. 0013 already guards tier on UPDATE; this also guards her
-- microfinance link (mfi_id), the phone number used to log in, the forced
-- PIN-change flag, and self-inserted rows.
--
-- Rule: when the app itself writes (roles anon / authenticated) a user may
-- not change tier, mfi_id or phone on her own row, and may only turn
-- must_change_pin OFF (after changing her PIN). Admins keep full rights.
-- Server functions (service_role) and SECURITY DEFINER functions such as
-- link_client_to_org run as another role and are not affected.

CREATE OR REPLACE FUNCTION public.protect_profile_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NOT NULL
     AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.is_super_admin(auth.uid())) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.tier := 'free';
    NEW.mfi_id := NULL;
    RETURN NEW;
  END IF;

  IF NEW.tier IS DISTINCT FROM OLD.tier THEN
    RAISE EXCEPTION 'tier can only be changed by Nuse' USING ERRCODE = '42501';
  END IF;
  IF NEW.mfi_id IS DISTINCT FROM OLD.mfi_id THEN
    RAISE EXCEPTION 'mfi_id can only be changed by Nuse' USING ERRCODE = '42501';
  END IF;
  IF NEW.phone IS DISTINCT FROM OLD.phone THEN
    RAISE EXCEPTION 'phone can only be changed by Nuse' USING ERRCODE = '42501';
  END IF;
  IF NEW.must_change_pin IS DISTINCT FROM OLD.must_change_pin AND NEW.must_change_pin THEN
    RAISE EXCEPTION 'must_change_pin can only be set by Nuse' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS protect_profile_columns ON public.profiles;
CREATE TRIGGER protect_profile_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_columns();

-- One account per phone number (digits only, so 22890… and +22890… match).
-- Created only if the existing data has no duplicates; otherwise the
-- duplicates are listed in a notice and must be merged by hand first.
DO $$
DECLARE
  dupes text;
BEGIN
  SELECT string_agg(d, ', ') INTO dupes FROM (
    SELECT regexp_replace(phone, '\D', '', 'g') AS d
    FROM public.profiles
    WHERE coalesce(regexp_replace(phone, '\D', '', 'g'), '') <> ''
    GROUP BY 1 HAVING count(*) > 1
  ) x;
  IF dupes IS NULL THEN
    CREATE UNIQUE INDEX IF NOT EXISTS profiles_phone_digits_unique
      ON public.profiles ((regexp_replace(phone, '\D', '', 'g')))
      WHERE regexp_replace(phone, '\D', '', 'g') <> '';
  ELSE
    RAISE NOTICE 'profiles_phone_digits_unique NOT created, duplicate phones: %', dupes;
  END IF;
END $$;
