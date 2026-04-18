-- Update handle_new_user to stop persisting initial_pin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, name, phone, must_change_pin)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', NEW.phone, ''),
    COALESCE((NEW.raw_user_meta_data ->> 'must_change_pin')::boolean, false)
  );
  RETURN NEW;
END;
$function$;

-- Drop the plaintext PIN column
ALTER TABLE public.profiles DROP COLUMN IF EXISTS initial_pin;