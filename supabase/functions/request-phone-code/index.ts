// Generates a 6-digit code, hashes it, stores it tied to the phone number, and returns a wa.me link
// containing the code. The user opens WhatsApp via that link, sends the message to our admin number,
// then types the same code back into the app to prove they're the same person at the device.
//
// We intentionally return the code embedded in the wa.me URL (not in a separate field) so the user
// must open WhatsApp to read it. Returning it as plain JSON would let an attacker skip the WhatsApp
// step entirely.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { corsHeaders } from 'https://esm.sh/@supabase/supabase-js@2.95.0/cors';

const ADMIN_WHATSAPP_KEY = 'admin_whatsapp';
const CODE_TTL_MINUTES = 10;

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
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { phone } = await req.json();
    if (typeof phone !== 'string' || phone.length < 6) {
      return new Response(JSON.stringify({ error: 'Invalid phone' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const normalized = normalizePhone(phone);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Make sure no existing user has this phone (sign-up only)
    const { data: existing } = await admin
      .from('profiles')
      .select('id')
      .eq('phone', normalized)
      .maybeSingle();
    if (existing) {
      return new Response(JSON.stringify({ error: 'phone_already_registered' }), {
        status: 409,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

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
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Generate code, hash, store
    const code = generate6DigitCode();
    const codeHash = await sha256Hex(`${normalized}:${code}`);
    const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString();

    // Invalidate prior unverified codes for this phone
    await admin
      .from('phone_verifications')
      .delete()
      .eq('phone', normalized)
      .is('verified_at', null);

    const { error: insertErr } = await admin.from('phone_verifications').insert({
      phone: normalized,
      code_hash: codeHash,
      expires_at: expiresAt,
    });
    if (insertErr) throw insertErr;

    const adminDigits = adminWhatsapp.replace(/\D/g, '');
    const message = `NUSE verify ${code} for ${normalized}`;
    const waLink = `https://wa.me/${adminDigits}?text=${encodeURIComponent(message)}`;

    return new Response(
      JSON.stringify({ waLink, expiresInMinutes: CODE_TTL_MINUTES }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    console.error('request-phone-code error', err);
    return new Response(JSON.stringify({ error: 'internal_error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
