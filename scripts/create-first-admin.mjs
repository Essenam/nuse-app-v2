// One-off: create the first admin account on a NEW Nuse database, with no
// verification code. Later accounts are created from the app's Admin screen.
//
// Usage (in the nuse-app-v2 folder, with .env.local filled in):
//   PowerShell:  $env:SUPABASE_SERVICE_ROLE_KEY="<service_role key>"; node scripts/create-first-admin.mjs 22890000000 "Iris" 1234
//   bash:        SUPABASE_SERVICE_ROLE_KEY=<key> node scripts/create-first-admin.mjs 22890000000 "Iris" 1234
//
// The service_role key is in Supabase → Project Settings → API keys. Keep it on
// your computer: never commit it or paste it anywhere.
import { readFileSync } from 'node:fs';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const PRODUCTION_REF = 'pvnbhyjzfpkqupohftgn'; // the first Nuse app: never touch it from here

function envFromFile() {
  try {
    return Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/)
      .map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map((m) => [m[1], m[2]]));
  } catch { return {}; }
}

// Same format as supabase/functions/_shared/pin.ts: pbkdf2$<iterations>$<salt>$<hash>
function hashPin(pin) {
  const iterations = 210_000;
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(pin, salt, iterations, 32, 'sha256');
  return `pbkdf2$${iterations}$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

const [phoneArg, name, pin] = process.argv.slice(2);
const url = process.env.SUPABASE_URL || envFromFile().VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const phone = (phoneArg || '').replace(/\D/g, '');

if (!phone || phone.length < 8 || !name || !/^\d{4}$/.test(pin || '')) {
  console.error('Usage: node scripts/create-first-admin.mjs <phone with country code, e.g. 22890000000> "<name>" <4-digit PIN>');
  process.exit(1);
}
if (!url || !key) {
  console.error('Missing the project URL (.env.local VITE_SUPABASE_URL) or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}
if (url.includes(PRODUCTION_REF)) {
  console.error('Refusing to run: this URL is the production database of the first Nuse app.');
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false } });
console.log(`Project: ${url}`);

const { data: created, error: createErr } = await admin.auth.admin.createUser({
  email: `${phone}@nuse.local`,
  password: randomBytes(48).toString('base64url'),
  email_confirm: true,
  user_metadata: { name, phone, must_change_pin: false },
});
if (createErr) { console.error('Could not create the account:', createErr.message); process.exit(1); }
const userId = created.user.id;

const { error: credErr } = await admin.from('pin_credentials').upsert(
  { user_id: userId, pin_hash: hashPin(pin), failed_attempts: 0, locked_until: null },
  { onConflict: 'user_id' },
);
if (credErr) { console.error('Account created but the PIN could not be saved:', credErr.message); process.exit(1); }

const { error: roleErr } = await admin.from('user_roles').upsert(
  { user_id: userId, role: 'super_admin' }, { onConflict: 'user_id,role' },
);
if (roleErr) { console.error('Account created but the admin role could not be given:', roleErr.message); process.exit(1); }

const { data: profile } = await admin.from('profiles').select('id, phone').eq('id', userId).maybeSingle();
console.log(profile ? `Done. Sign in with ${phone} and your PIN.` : 'Account created, but no profile row was found: tell Claude.');
