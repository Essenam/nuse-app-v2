
Fresh scan returned **3 findings** (1 error, 2 warnings). Here's the plan to fix them.

## Findings

1. **ERROR — Admin phone publicly exposed**: Policy `Anyone can read admin_whatsapp setting` on `app_settings` lets unauthenticated users read the admin WhatsApp number.
2. **WARN — Role functions accept arbitrary user IDs**: `has_role()` / `is_super_admin()` take `_user_id` as parameter. Latent privilege-check risk if ever called with user-supplied UUID.
3. **WARN — Lender contacts exposed**: `lenders.email` and `lenders.phone` readable by all authenticated users (likely internal ops contacts).

## Fixes (single migration)

### 1. Lock down `admin_whatsapp` setting
- Drop policy `Anyone can read admin_whatsapp setting`.
- The existing `Authenticated can read settings` policy still lets logged-in users fetch it.
- **App impact**: Check `src/lib/whatsapp.ts` — if it reads `admin_whatsapp` before login (e.g. on landing page), gate that call behind auth. I'll inspect and adjust.

### 2. Harden role-check functions
Add safer wrappers that always use `auth.uid()`:
```sql
CREATE FUNCTION public.current_user_has_role(_role app_role) ...
  SELECT public.has_role(auth.uid(), _role)
```
Keep existing `has_role(_user_id, _role)` (RLS policies depend on it) but it's only ever called with `auth.uid()` in policies — document that. No app code change required; this finding is informational and addressed by adding the safer alternative for future use.

### 3. Hide lender contact details
- Drop `Authenticated can read lenders` (full-row read).
- Add a SECURITY DEFINER view `public.lenders_public` exposing only non-sensitive columns (id, name, description, logo_url, website, whatsapp_number, loan amounts/terms/rate, ratings, status, sort_order). Grant SELECT to authenticated.
- Add policy: only admins can SELECT directly from `lenders` (full row incl. email/phone).
- Update `src/lib/loansApi.ts` `getLenders()` to query `lenders_public` instead of `lenders`.

## Files

**New migration**
- `supabase/migrations/<ts>_security_hardening.sql`

**Edits**
- `src/lib/loansApi.ts` — `getLenders()` queries `lenders_public`
- `src/lib/whatsapp.ts` — verify it's only called for authenticated users (read first to confirm)

After applying, mark findings 1 and 3 as fixed, mark finding 2 as ignored with explanation that all current callers use `auth.uid()` and a safer wrapper has been added.
