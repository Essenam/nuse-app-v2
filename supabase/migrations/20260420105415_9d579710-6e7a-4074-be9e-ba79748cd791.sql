-- Tighten MFI staff read access on score inquiries to only clients they manage
DROP POLICY IF EXISTS "MFI staff read inquiries for own clients" ON public.nuse_score_inquiries;

CREATE POLICY "MFI staff read inquiries for own clients"
ON public.nuse_score_inquiries
FOR SELECT
TO authenticated
USING (
  org_id = public.current_user_org_id()
  AND public.is_mfi_staff_for_client(client_id)
);