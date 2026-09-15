# Secure the 4-digit PIN login

Today a woman's PIN is her account password (`nuse_<pin>`) and her login email is derived from her phone number. That means anyone who knows a phone number can try all 10,000 PINs straight against the auth service and get in. This plan moves PIN checking to our own server, where it is hashed and rate-limited, without changing a single screen she sees.

Nothing about the partner/staff login (email + password) changes. No existing data is touched apart from rotating the leftover PIN-based passwords.

## What stays exactly the same

- Same phone + 4-digit PIN screens for login and signup.
- Same PIN change dialog, same Forgot PIN flow, same admin "create account" and "reset PIN" actions that hand you a PIN to send on WhatsApp.
- Same generic wrong-PIN error message, lockout countdown, attempts left.

## The fix

1. **New table `pin_credentials`** — one row per account holding the PIN hash plus failed-attempt counter and lock-until time. Access rules on with explicit deny-all policies (the same pattern already used for phone verifications here): no app user, signed in or not, can read or write it; only backend functions can.

2. **New public function `login-with-pin`** — takes phone + PIN. It checks the lock, verifies the PIN against the stored hash, and on success mints a real session and returns it so the app signs in. On a wrong PIN it counts the failure; after 5 failures in a row the number is locked for 15 minutes. For an unknown phone number it does the same amount of work and returns the same generic answer, so nobody can discover which numbers have accounts.

3. **New signed-in function `change-pin`** — the PIN change dialog calls this instead of setting an account password. It hashes the new PIN, stores it, and clears the failure counters.

4. **Signup** — the account is created with a long random password nobody ever sees or reuses; the PIN goes only into `pin_credentials` as a hash, and signup returns a session so she lands straight in the app.

5. **Admin create / reset PIN** — unchanged for you: you still get a 4-digit PIN to send. Behind the scenes it is written as a hash and the account password is set to a random value. Plus a one-off admin action that rotates any leftover old-scheme password and creates missing PIN rows, so the old `nuse_<pin>` route stops working everywhere. That action only touches the internal password field; it deletes and modifies no user data.

6. **Frontend** — `Login.tsx` and `ChangePinDialog.tsx` call the new functions instead of signing in with a password. No layout, copy, or flow changes.

## Acceptance checks I will confirm

- No `nuse_<pin>` password anywhere; no password sign-in left in the women's login/signup (partner login untouched).
- PIN verified server-side against a slow salted hash; the raw PIN never stored.
- Correct PIN logs in; wrong PIN gives the generic message; 5 wrong PINs lock for 15 minutes server-side.
- Signup works and signs her in; after a PIN change the old PIN stops working.
- Admin create/reset still returns a PIN to share.
- No admin key, PIN or hash reachable from the app or the browser.
- Existing data untouched; TypeScript and production build pass.

## Technical detail

- `public.pin_credentials(user_id uuid primary key references auth.users(id) on delete cascade, pin_hash text not null, failed_attempts integer not null default 0, locked_until timestamptz, created_at timestamptz default now(), updated_at timestamptz default now())`; RLS on with four explicit deny-all policies for `anon` and `authenticated` (`USING (false)` / `WITH CHECK (false)`), mirroring the `phone_verifications` pattern. No `GRANT`s — only the service role (edge functions) reaches it.
- New shared helper `supabase/functions/_shared/pin.ts`: `hashPin`, `verifyPin` (constant-time), `DUMMY_PIN_HASH`, `randomAuthPassword()`. PBKDF2-HMAC-SHA256 via WebCrypto, 210,000 iterations, random 16-byte salt per credential, stored as `pbkdf2$<iterations>$<saltB64url>$<hashB64url>`.
- `login-with-pin` (`verify_jwt = false`): `{ phone, pin }`. Unknown phone → `verifyPin` against `DUMMY_PIN_HASH`, then generic 401 `invalid_credentials`. Locked → 429 `too_many_attempts`. Wrong PIN → increment; at 5 consecutive failures set `locked_until = now() + 15 min`, reset counter, 429. Success → reset counters, `admin.auth.admin.generateLink({ type: 'magiclink', email })`, return `{ token_hash: properties.hashed_token }` (no email sent, no redirect).
- `change-pin`: `verify_jwt = false` with the JWT validated in code from the Authorization header, same pattern as `admin-create-user`. Takes `{ newPin }`, upserts the hash, clears counters, never touches the auth password.
- `signup-verified-user`: creates the user with `randomAuthPassword()`, inserts the `pin_credentials` row, returns `{ ok: true, token_hash }`; if minting fails it still returns success (the account exists).
- `admin-create-user`: PIN generated with `crypto.getRandomValues`; auth password set to `randomAuthPassword()`; hashed PIN written to `pin_credentials` (insert on create, upsert on reset); response still `{ ok: true, pin, ... }`. New admin-only action `rotate_legacy_passwords` rotates the auth password for any profile with no `pin_credentials` row — idempotent, password field only, returns `{ ok: true, rotated, failed }`.
- Frontend: `Login.tsx` calls `login-with-pin` then `supabase.auth.verifyOtp({ token_hash, type: 'magiclink' })` (and the same for the signup auto-login token); `phoneToEmail`/`pinToPassword` removed from the file; `too_many_attempts` maps to the existing `tooManyAttempts` key, everything else to the existing generic message. `ChangePinDialog.tsx` invokes `change-pin`.
- `supabase/config.toml` gains `[functions.login-with-pin]` and `[functions.change-pin]` alongside the existing entries.
- The existing `login_attempts` RPCs stay untouched so the current countdown and attempts-left display keep working; the `pin_credentials` counter is the enforcement that cannot be bypassed from the client.
