-- 1) Restrict UPDATE on nuse_score_inquiries to the original reviewer
DROP POLICY IF EXISTS "MFI staff update inquiries for own clients" ON public.nuse_score_inquiries;

CREATE POLICY "Reviewers update own inquiries"
ON public.nuse_score_inquiries
FOR UPDATE
TO authenticated
USING (org_id = public.current_user_org_id() AND reviewer_id = auth.uid())
WITH CHECK (org_id = public.current_user_org_id() AND reviewer_id = auth.uid());

-- 2) Restrict mfi_invites access to the inviter only (plus super admins via existing policy)
DROP POLICY IF EXISTS "Owners manage invites in own org" ON public.mfi_invites;

CREATE POLICY "Inviter manages own invites"
ON public.mfi_invites
FOR ALL
TO authenticated
USING (
  invited_by = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.mfi_staff_orgs m
    WHERE m.user_id = auth.uid()
      AND m.org_id = mfi_invites.org_id
      AND m.seat_role = 'owner'
  )
)
WITH CHECK (
  invited_by = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.mfi_staff_orgs m
    WHERE m.user_id = auth.uid()
      AND m.org_id = mfi_invites.org_id
      AND m.seat_role = 'owner'
  )
);