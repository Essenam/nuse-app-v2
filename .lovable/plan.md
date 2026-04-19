
User approved generating the secret and proceeding. Resuming the wa.me OTP build per the previously approved plan.

## Next steps (on switch to default mode)

1. **Add secret** `OTP_SIGNING_SECRET` — request via add_secret tool with a generated 64-char hex value pre-filled.
2. **Edge functions** (3 new, all with `verify_jwt = false` — pre-auth):
   - `request-phone-code` — validate E.164 phone, generate 6-digit code, SHA-256 hash it, insert into `phone_verifications` (10-min expiry), return `{ adminWhatsapp, waMessage }` so client builds the wa.me link.
   - `verify-phone-code` — look up latest unexpired row for phone, increment attempts, compare hash, reject after 5 attempts, mark verified, return HMAC-signed token `{phone, exp}` (5-min validity).
   - `signup-verified-user` — verify HMAC token, call `auth.admin.createUser` with `email_confirm: true` and metadata `{name, phone, language, must_change_pin: false}`. PIN becomes the password (padded `nuse_<pin>` to match existing scheme).
3. **Frontend**:
   - Install `react-phone-number-input`.
   - `src/components/PhoneInput.tsx` — wrapper with semantic-token styling.
   - `src/lib/defaultLanguageForCountry.ts` — `Intl.Locale('und', {region}).maximize().language` → intersect with `['en','fr','ee']`, fallback `'en'`. No hardcoded country map.
   - `src/pages/Login.tsx` — refactor signup into 3 steps: phone → wa.me send + 6-digit code input → name + PIN. Login flow untouched.
4. **i18n** — add new strings to `src/lib/i18n.ts` (en/fr/ee): `verifyYourNumber`, `tapToOpenWhatsapp`, `enterCodeFromWhatsapp`, `codeExpired`, `tooManyAttempts`, `iSentTheMessage`, etc.
5. **config.toml** — add 3 function blocks with `verify_jwt = false`.

## Technical notes
- Phone normalized to E.164 before hashing/lookup.
- Code 6 digits, numeric, generated via `crypto.getRandomValues`.
- HMAC token: `base64url(payload).base64url(HMAC-SHA256(payload, secret))`, payload = `{phone, exp}`.
- Existing login (phone+PIN) and `pinToPassword`/`phoneToEmail` helpers preserved.
- Migration already applied (table exists).
