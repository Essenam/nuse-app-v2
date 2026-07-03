DROP POLICY IF EXISTS "Anyone can submit a request" ON public.partner_requests;
CREATE POLICY "Anyone can submit a request"
ON public.partner_requests
FOR INSERT
TO anon, authenticated
WITH CHECK (
  status = 'new'
  AND admin_note IS NULL
  AND reviewed_at IS NULL
  AND length(name) BETWEEN 1 AND 200
  AND length(email) BETWEEN 3 AND 320
  AND length(organization) BETWEEN 1 AND 200
  AND (phone IS NULL OR length(phone) <= 40)
  AND (message IS NULL OR length(message) <= 5000)
);