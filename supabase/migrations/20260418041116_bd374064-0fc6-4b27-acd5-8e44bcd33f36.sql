-- Allow anonymous (logged-out) users to read the admin WhatsApp number
-- so the Forgot PIN screen on the login page can display the contact button.
-- Only this specific public-facing key is exposed; all other settings remain admin-only.
CREATE POLICY "Anyone can read admin_whatsapp setting"
ON public.app_settings
FOR SELECT
TO anon, authenticated
USING (key = 'admin_whatsapp');