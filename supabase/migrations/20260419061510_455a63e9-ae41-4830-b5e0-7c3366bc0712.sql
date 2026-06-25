ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'XOF';

-- Update handle_new_user to persist currency from user_metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, name, phone, must_change_pin, currency)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', NEW.phone, ''),
    COALESCE((NEW.raw_user_meta_data ->> 'must_change_pin')::boolean, false),
    COALESCE(NEW.raw_user_meta_data ->> 'currency', 'XOF')
  );
  RETURN NEW;
END;
$function$;