// Verifies the 6-digit code the user typed back against the hash we stored. On success, returns a
// short-lived HMAC-signed token that the next step (signup-verified-user) requires. The token binds
// the verified phone to a 10-minute expiry so it can't be reused indefinitely.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { getCorsHeaders } from '../_shared/cors.ts';

const MAX_ATTEMPTS = 5;
const TOKEN_TTL_MINUTES = 10;

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function b64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlString(s: string): string {
  return b64url(new TextEncoder().encode(s));
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return b64url(new Uint8Array(sig));
}

function normalizePhone(phone: string): string {
  const trimmed = phone.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });

  try {
    const { phone, code, request_id } = await req.json();
    if (
      typeof phone !== 'string' || typeof code !== 'string' || !/^\d{6}$/.test(code) ||
      typeof request_id !== 'string' || !/^[a-f0-9]{48}$/.test(request_id)
    ) {
      return new Response(JSON.stringify({ error: 'Invalid input' }), {
        status: 400,
        headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    const normalized = normalizePhone(phone);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: row } = await admin
      .from('phone_verifications')
      .select('*')
      .eq('phone', normalized)
      .eq('request_token_hash', await sha256Hex(request_id))
      .is('verified_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!row) {
      return new Response(JSON.stringify({ error: 'no_active_code' }), {
        status: 404, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    if (new Date(row.expires_at).getTime() < Date.now()) {
      return new Response(JSON.stringify({ error: 'code_expired' }), {
        status: 410, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    if (row.attempts >= MAX_ATTEMPTS) {
      return new Response(JSON.stringify({ error: 'too_many_attempts' }), {
        status: 429, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const expectedHash = await sha256Hex(`${normalized}:${code}`);
    if (expectedHash !== row.code_hash) {
      await admin
        .from('phone_verifications')
        .update({ attempts: row.attempts + 1 })
        .eq('id', row.id);
      return new Response(JSON.stringify({ error: 'invalid_code' }), {
        status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    await admin
      .from('phone_verifications')
      .update({ verified_at: new Date().toISOString() })
      .eq('id', row.id);

    const secret = Deno.env.get('OTP_SIGNING_SECRET');
    if (!secret) throw new Error('OTP_SIGNING_SECRET not configured');

    const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_MINUTES * 60;
    const payload = JSON.stringify({ phone: normalized, exp });
    const payloadB64 = b64urlString(payload);
    const sig = await hmacSign(payloadB64, secret);
    const token = `${payloadB64}.${sig}`;

    return new Response(JSON.stringify({ token }), {
      headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('verify-phone-code error', err);
    return new Response(JSON.stringify({ error: 'internal_error' }), {
      status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  }
});
