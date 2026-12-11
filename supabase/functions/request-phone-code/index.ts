// Generates a 6-digit code, hashes it, stores it server-side tied to the phone number, and returns
// a wa.me link with a GENERIC message (no code). The user messages our admin on WhatsApp; the
// admin looks up the code via the admin panel (admin_get_pending_phone_code RPC) and replies with
// it on WhatsApp. The user then types the code back into the app.
//
// The plaintext code is NEVER returned in the API response — only admins can read it via the
// dedicated RPC. This prevents attackers from extracting the code from the response and bypassing
// the WhatsApp ownership check.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { getCorsHeaders } from '../_shared/cors.ts';

const ADMIN_WHATSAPP_KEY = 'admin_whatsapp';
const CODE_TTL_MINUTES = 10;
const RATE_WINDOW_MINUTES = 15;
const MAX_REQUESTS_PER_WINDOW = 3;

function generate6DigitCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(buf[0] % 1_000_000).padStart(6, '0');
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function normalizePhone(phone: string): string {
  // Strip everything except leading + and digits
  const trimmed = phone.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });

  try {
    const { phone } = await req.json();
    if (typeof phone !== 'string' || phone.length < 6) {
      return new Response(JSON.stringify({ error: 'Invalid phone' }), {
        status: 400,
        headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const normalized = normalizePhone(phone);

    // Random id handed only to this caller. The code can only be checked together with
    // this id, so someone else who knows the phone number cannot burn its attempts.
    const idBytes = new Uint8Array(24);
    crypto.getRandomValues(idBytes);
    const requestId = Array.from(idBytes).map((b) => b.toString(16).padStart(2, '0')).join('');

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Look up admin WhatsApp number from app_settings
    const { data: settingRow } = await admin
      .from('app_settings')
      .select('value')
      .eq('key', ADMIN_WHATSAPP_KEY)
      .maybeSingle();
    const adminWhatsapp = settingRow?.value?.trim();
    if (!adminWhatsapp) {
      return new Response(JSON.stringify({ error: 'admin_whatsapp_not_configured' }), {
        status: 503,
        headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const adminDigits = adminWhatsapp.replace(/\D/g, '');
    // Generic message — does NOT contain the code. The admin will look up the code in the admin
    // panel and reply with it on WhatsApp.
    const message = `Hi NUSE, please send my verification code for ${normalized}.`;
    const waLink = `https://wa.me/${adminDigits}?text=${encodeURIComponent(message)}`;
    const genericResponse = new Response(
      JSON.stringify({ waLink, expiresInMinutes: CODE_TTL_MINUTES, request_id: requestId }),
      { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } },
    );

    // Sign-up only: if this phone already belongs to an account we silently skip code
    // creation but return the SAME response, so the endpoint cannot be used to test
    // whether a phone number is registered with NUSE.
    const { count: existingCount } = await admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('phone', normalized);
    if ((existingCount ?? 0) > 0) return genericResponse;

    // Rate limit: at most MAX_REQUESTS_PER_WINDOW code requests per phone per window.
    // Over the limit we also return the generic response (no new code created).
    const windowStart = new Date(Date.now() - RATE_WINDOW_MINUTES * 60_000).toISOString();
    const { count: recentCount } = await admin
      .from('phone_verifications')
      .select('id', { count: 'exact', head: true })
      .eq('phone', normalized)
      .gte('created_at', windowStart);
    if ((recentCount ?? 0) >= MAX_REQUESTS_PER_WINDOW) return genericResponse;

    // Generate code, hash, store
    const code = generate6DigitCode();
    const codeHash = await sha256Hex(`${normalized}:${code}`);
    const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString();

    // Earlier pending codes are left alone: each code is checked with its own private request id,
    // so a stranger asking for a code cannot cancel someone else's. Old rows expire on their own.

    const { error: insertErr } = await admin.from('phone_verifications').insert({
      phone: normalized,
      code_hash: codeHash,
      code_plain: code,
      expires_at: expiresAt,
      request_token_hash: await sha256Hex(requestId),
    });
    if (insertErr) throw insertErr;

    return new Response(
      JSON.stringify({ waLink, expiresInMinutes: CODE_TTL_MINUTES, request_id: requestId }),
      { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    console.error('request-phone-code error', err);
    return new Response(JSON.stringify({ error: 'internal_error' }), {
      status: 500,
      headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  }
});
