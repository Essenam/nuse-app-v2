
## Plan: Auto-set currency from phone country at signup

Tie the user's currency to the country code of the phone number they enter during signup, mirroring how `defaultLanguageForCountry` already infers language.

### What I'll build

1. **`src/lib/defaultCurrencyForCountry.ts`** (new)
   - `defaultCurrencyForCountry(country?: string): string` — returns ISO 4217 code.
   - Uses `Intl.NumberFormat(locale, { style: 'currency' }).resolvedOptions().currency` where `locale = new Intl.Locale('und', { region: country }).maximize()`. No hardcoded country→currency map.
   - Fallback: `'XOF'` (CFA — matches the West Africa user base in memory).

2. **`src/pages/Login.tsx`** (signup flow)
   - In the phone step, capture the selected country via `PhoneInput`'s `onCountryChange` (already wired into the component).
   - When advancing to the final step, compute `currency = defaultCurrencyForCountry(country)` alongside the existing `language` derivation.
   - Pass `currency` to `signup-verified-user` along with `name`, `phone`, `pin`, `language`.

3. **`supabase/functions/signup-verified-user/index.ts`**
   - Accept optional `currency` field (validated as 3-letter uppercase ISO code, default `'XOF'`).
   - Store in `user_metadata.currency` and on the `profiles` row.

4. **DB migration** (only if `profiles.currency` doesn't exist)
   - I'll first inspect `profiles` schema; if no `currency` column, add `text not null default 'XOF'`.
   - Existing rows keep `XOF` (safe for current West Africa users).

5. **App-wide currency read**
   - Quick audit of `src/lib/utils.ts` / formatting helpers to switch any hardcoded `'XOF'`/`'CFA'` formatter to read `profiles.currency` (or fall back to `XOF`). Will only refactor call sites that currently hardcode it — won't redesign formatting.

### Examples (no hardcoding, all derived)
- GH (Ghana) → `GHS` (₵)
- TG (Togo), CI, SN, BJ, BF, ML, NE → `XOF` (CFA)
- NG (Nigeria) → `NGN` (₦)
- FR → `EUR`
- US → `USD`

### Out of scope
- No currency switcher UI (currency follows phone country; can be added later in /you settings).
- No FX conversion of existing transactions.
- No change to login flow (only signup).

### Files touched
- **New**: `src/lib/defaultCurrencyForCountry.ts`
- **Edited**: `src/pages/Login.tsx`, `supabase/functions/signup-verified-user/index.ts`, possibly `src/lib/utils.ts` (formatter), `src/integrations/supabase/types.ts` (auto-regen)
- **Migration**: add `profiles.currency` if missing
