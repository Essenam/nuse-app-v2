

## Plan: Eliminate onboarding screen for MFI staff (data + code)

### Root cause
MFI Owner 1's profile has `onboarding_complete = false`. The routing guard in `App.tsx` does check `isMfiStaff` before the onboarding gate, but:
1. `useAuth` sets role state inside a deferred `setTimeout(0)` after `onAuthStateChange`, creating a brief window where `profile` is loaded but `isMfiStaff` is still `false` → onboarding flashes/sticks.
2. Even with correct routing, having `onboarding_complete = false` on staff profiles is semantically wrong — onboarding is a borrower concept.

### Fix (two layers, defense in depth)

**1. Data fix — backfill + auto-set on provisioning**
- Migration: `UPDATE profiles SET onboarding_complete = true WHERE id IN (SELECT user_id FROM user_roles WHERE role IN ('mfi_staff','admin','super_admin')) OR id IN (SELECT user_id FROM mfi_staff_orgs);`
- Update `supabase/functions/admin-create-mfi-owner/index.ts` (and `admin-create-user` if it provisions staff) to set `onboarding_complete: true` on the profile insert/update for any non-borrower role.

**2. Code fix — remove the race in `useAuth.tsx`**
- In the `onAuthStateChange` handler, drop the `setTimeout(0)` wrapper and `await Promise.all([fetchProfile, checkAdmin])` directly before flipping `loading` to `false`. This guarantees `isMfiStaff` and `profile` land in the same render as `loading=false`, so `App.tsx`'s `if (isMfiStaff) → /partner` branch always wins on first paint.

### Files to change
- New migration: backfill `onboarding_complete = true` for staff/admin users.
- `supabase/functions/admin-create-mfi-owner/index.ts`: set `onboarding_complete: true` when creating the owner profile.
- `src/hooks/useAuth.tsx`: remove `setTimeout(0)`, await role + profile together before clearing `loading`.

### Verification (after switching to default mode)
- Re-query `profiles` to confirm MFI Owner 1 now has `onboarding_complete = true`.
- Ask user to log in at `/partner/login` as MFI Owner 1 and confirm they land on `/partner` with no onboarding flash.

