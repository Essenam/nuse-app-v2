/**
 * PIN hashing helpers shared by the Nuse edge functions.
 *
 * The 4-digit PIN is NEVER the Supabase Auth password (that would be brute
 * forceable in ~10k tries). Instead it is stored here as a slow salted hash and
 * only ever verified server-side.
 */

const ITERATIONS = 210_000;
const SALT_BYTES = 16;
const KEY_BITS = 256;

function b64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const b64 = (s + pad).replace(/-/g, '+').replace(/_/g, '/');
  return new Uint8Array(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
}

async function derive(pin: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(pin), { name: 'PBKDF2' }, false, ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, KEY_BITS,
  );
  return new Uint8Array(bits);
}

/** Stored format: pbkdf2$<iterations>$<saltB64url>$<hashB64url> */
export async function hashPin(pin: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(pin, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${b64url(salt)}$${b64url(hash)}`;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Constant-time PIN verification against a stored hash. */
export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  try {
    const [scheme, itersStr, saltStr, hashStr] = stored.split('$');
    if (scheme !== 'pbkdf2') return false;
    const iterations = Number(itersStr);
    if (!Number.isFinite(iterations) || iterations <= 0) return false;
    const derived = await derive(pin, fromB64url(saltStr), iterations);
    return timingSafeEqual(derived, fromB64url(hashStr));
  } catch {
    return false;
  }
}

/**
 * Fixed hash of a value nobody can supply, used to burn the same CPU time when
 * the phone number has no account — so response timing does not reveal whether
 * a number is registered.
 */
export const DUMMY_PIN_HASH =
  `pbkdf2$${ITERATIONS}$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`;

/** Long random password for the (unused) Supabase Auth password field. */
export function randomAuthPassword(): string {
  return b64url(crypto.getRandomValues(new Uint8Array(48)));
}

/** Cryptographically random 4-digit PIN. */
export function generatePin(): string {
  const buf = crypto.getRandomValues(new Uint32Array(1));
  return String(1000 + (buf[0] % 9000));
}
