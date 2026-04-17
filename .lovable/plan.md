

## Plan: Free WhatsApp PIN delivery via `wa.me` + admin/borrower separation (no hardcoding)

### Principle
Zero hardcoded numbers, messages, or config. Everything configurable via DB settings or i18n.

### 1. Configurable admin contact (DB, not code)
New table `app_settings` (key/value):
- `admin_whatsapp` — number borrowers contact for PIN reset
- Editable from a new **Settings** sub-section in the Admin panel
- RLS: anyone authenticated can read; only admins can write
- Borrower "Forgot PIN" view reads this; if empty, shows generic "contact your administrator" text only

### 2. WhatsApp helper (`src/lib/whatsapp.ts` — new)
- `buildWhatsAppLink(phone, message)` → `https://wa.me/{digits}?text={encoded}`
- `openWhatsApp(phone, message)` → `window.open(link, '_blank')`
- No hardcoded numbers or messages — both passed in by caller

### 3. Localized PIN message (i18n, not hardcoded)
Add `pinWhatsappMessage` to `src/lib/i18n.ts` in EN/FR/EW with `{pin}` placeholder:
- EN: `"Your NUSE PIN is: {pin}. Keep it safe."`
- FR: `"Votre code PIN NUSE est : {pin}. Gardez-le en sécurité."`
- EW: Ewe translation
Caller substitutes `{pin}` at send time. Language picked from current `LanguageContext`.

### 4. Admin: Create User flow (`src/pages/Admin.tsx`)
After creation, open new `SendPinDialog`:
- Shows PIN (copyable) + phone
- **"Send via WhatsApp"** button → builds localized message + opens `wa.me`
- **"Copy PIN"** fallback

### 5. Admin: per-row actions
Replace current Reset button with:
- **"Send PIN"** (visible when `initial_pin` not null) → opens dialog with existing PIN, no regeneration
- **"Reset PIN"** → regenerates, then opens dialog
- New **Status** column: "PIN pending" / "Active" (i18n strings)

### 6. Borrower: Forgot PIN (`src/pages/Login.tsx`)
- Add **"Forgot your PIN?"** link below PIN input (i18n)
- Inline view explains admin-mediated reset (i18n string)
- If `app_settings.admin_whatsapp` is set, show **"Contact admin via WhatsApp"** button using that DB value
- No hardcoded number anywhere

### 7. Separated admin / borrower shells
- New route `/admin/login` → `src/pages/AdminLogin.tsx` (email + password)
- `/` → existing borrower Login (phone + PIN). Remove the small "🛡️ Admin" toggle button at bottom
- `App.tsx`:
  - `isAdmin` → render only `<Admin />` (no BottomNav, no borrower routes)
  - borrower → existing borrower shell
  - logged-out on `/admin/login` → AdminLogin; elsewhere → borrower Login
- Admin logout → `/admin/login`; borrower logout → `/`

### 8. Admin panel cleanup
- Remove "Make Admin / Remove Admin" buttons from borrower rows (clean separation)
- Add Settings sub-section for `admin_whatsapp`

### Files

**New:**
- `src/lib/whatsapp.ts`
- `src/pages/AdminLogin.tsx`
- `src/components/SendPinDialog.tsx`
- Migration: create `app_settings` table + RLS

**Edited:**
- `src/App.tsx` — split shells, `/admin/login` route
- `src/pages/Login.tsx` — remove admin toggle, add Forgot PIN view
- `src/pages/Admin.tsx` — wire SendPinDialog, Send/Reset buttons, Status column, remove Make Admin, add Settings card
- `src/lib/i18n.ts` — `forgotPin`, `forgotPinHelp`, `sendViaWhatsapp`, `sendPin`, `resetPin`, `copyPin`, `pinPending`, `active`, `pinWhatsappMessage`, `contactAdmin`, `adminWhatsappSetting` (EN/FR/EW)

**No edge function changes** — `admin-create-user` already returns the PIN; UI handles delivery.

### Trade-offs
- Forgot PIN is admin-mediated (no backend messaging = no self-service). Same `SendPinDialog` works later if you add Twilio.
- One admin click per delivery. Free, $0 infrastructure.

