ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS must_change_pin boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS initial_pin text;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, name, phone, must_change_pin, initial_pin)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', NEW.phone, ''),
    COALESCE((NEW.raw_user_meta_data ->> 'must_change_pin')::boolean, false),
    NEW.raw_user_meta_data ->> 'initial_pin'
  );
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();