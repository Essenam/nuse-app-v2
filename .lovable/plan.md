
Got it — no hardcoded country lists, dial codes, or language mappings in the codebase. Everything driven by data.

## Approach

Use the **`libphonenumber-js`** library (already battle-tested, ~145KB, used by every serious phone-input lib) for:
- Parsing/validating any international number
- Detecting country from the number itself (or letting user pick from its built-in country metadata)
- Formatting to E.164 for Twilio

Use **`react-phone-number-input`** (built on top of libphonenumber-js) for the country picker UI — it ships with all countries, flags, dial codes, and localized country names. Zero hardcoded data from us.

For the **language default per country**, instead of a hardcoded map, use the **Intl.Locale + country-to-language** data already available via the standard library `@cospired/i18n-iso-countries` + the official **CLDR** territory→language mapping exposed through `Intl.DisplayNames` and `Intl.Locale.getTextInfo`. Concretely: read `Intl.Locale` territory info → official languages → pick the first one we support (`en` / `fr`), fall back to `en` if neither matches. No hand-written country→language table.

## Verification flow (unchanged from prior plan)

Twilio Verify with WhatsApp channel + SMS fallback. Three edge functions:
- `send-whatsapp-otp` — Twilio Verify `/Verifications` with `Channel: 'whatsapp'`
- `verify-whatsapp-otp` — Twilio Verify `/VerificationCheck`, returns short-lived HMAC token
- `signup-verified-user` — validates HMAC token, calls `auth.admin.createUser` server-side so client cannot bypass

Login (existing users) untouched: phone + PIN.

## Files

**New**
- `supabase/functions/send-whatsapp-otp/index.ts`
- `supabase/functions/verify-whatsapp-otp/index.ts`
- `supabase/functions/signup-verified-user/index.ts`
- `src/components/PhoneInput.tsx` — thin wrapper around `react-phone-number-input` styled with our tokens
- `src/lib/defaultLanguageForCountry.ts` — uses `Intl.Locale` + supported-language intersection, no hardcoded table

**Edit**
- `src/pages/Login.tsx` — 3-step signup state machine (phone → OTP → name+PIN)
- `src/lib/i18n.ts` — new strings (en/fr/ewe)

**Dependencies**
- `react-phone-number-input` (includes `libphonenumber-js`)

## Pre-implementation steps

1. Connect **Twilio** via the connector (you'll be prompted)
2. In Twilio Console: create a **Verify Service**, copy the Service SID; enable WhatsApp sandbox or production sender
3. Add 2 secrets: `TWILIO_VERIFY_SERVICE_SID`, `OTP_SIGNING_SECRET` (random 32 bytes)
4. Implement the 5 files above

## Out of scope
- Retro-verifying existing users
- Voice-call OTP fallback
- Adding new supported app languages (still en/fr/ewe — just chosen from country data, not a static map)

## One decision to confirm

See the question below.
