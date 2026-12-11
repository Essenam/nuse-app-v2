ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS shop_name text
  CHECK (shop_name IS NULL OR char_length(shop_name) <= 60);