-- Optional shop name shown on the profile, the home screen and receipts.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS shop_name text
  CHECK (shop_name IS NULL OR char_length(shop_name) <= 60);
