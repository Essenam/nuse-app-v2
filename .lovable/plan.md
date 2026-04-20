
## Goal
Let users sign up without phone verification (temporarily bypass the WhatsApp 6-digit code step).

## Current flow
1. User enters phone → `request-phone-code` sends code via WhatsApp
2. User types code → `verify-phone-code` returns signed token
3. `signup-verified-user` requires that token to create the account

## Proposed change
Add a bypass path so signup works without a verified token, while keeping the existing verified path intact (easy to re-enable later).

### Backend
- **`signup-verified-user`**: accept requests without `token` when a feature flag `PHONE_VERIFICATION_REQUIRED=false` is set (or simply default to bypass for now). When bypassed, still normalize the phone, create the auth user + profile, but skip token validation.
- Keep all token-verification code in place — controlled by one env var so we can flip it back on.

### Frontend (Login/Signup page)
- On the signup screen, skip the "Send code" → "Enter code" steps when bypass is on. Go directly from phone + name + PIN → account created.
- Hide the OTP input UI behind the same flag (read from a small constant in `src/lib/featureFlags.ts`, e.g. `PHONE_VERIFICATION_REQUIRED = false`).
- Show a small inline note: "Vérification par WhatsApp temporairement désactivée."

### Files to touch
- `supabase/functions/signup-verified-user/index.ts` — make token optional behind env flag
- `src/lib/featureFlags.ts` — new file, single boolean
- `src/pages/Login.tsx` (signup section) — branch on the flag
- Leave `request-phone-code` / `verify-phone-code` deployed but unused

### Re-enabling later
Flip `PHONE_VERIFICATION_REQUIRED` to `true` in both the env (edge function) and the frontend constant — no code rewrite needed.

## Risks
- Anyone can register any phone number (no proof of ownership). Acceptable short-term per your request; flag this clearly in the admin notes.
- Duplicate phone numbers: keep the existing unique constraint on `profiles.phone` so collisions still fail cleanly.

## Out of scope
- Removing WhatsApp code infrastructure (kept for quick re-enable)
- Admin UI toggle (using env var + constant for now; can add a toggle later)
