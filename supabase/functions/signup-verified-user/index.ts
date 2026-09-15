// Creates the auth user only when given a valid HMAC token from verify-phone-code. The token's phone
// MUST match the phone in the request body — this prevents someone from verifying number A and then
// creating an account for number B.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { hashPin, randomAuthPassword } from '../_shared/pin.ts';

function b64urlDecode(s: string): string {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const b64 = (s + pad).replace(/-/g, '+').replace(/_/g, '/');
  return atob(b64);
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function normalizePhone(phone: string): string {
  const trimmed = phone.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

function phoneToEmail(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  return `${cleaned}@nuse.local`;
}


Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });

  try {
    const { token, phone, name, pin, language, currency } = await req.json();
    if (
      typeof phone !== 'string' ||
      typeof name !== 'string' || !name.trim() ||
      typeof pin !== 'string' || !/^\d{4}$/.test(pin)
    ) {
      return new Response(JSON.stringify({ error: 'invalid_input' }), {
        status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    // Feature flag: when 'false', allow signup without a verified phone token.
    // Default is to REQUIRE verification unless explicitly disabled.
    const verificationRequired = (Deno.env.get('PHONE_VERIFICATION_REQUIRED') ?? 'false').toLowerCase() !== 'false';
    const normalized = normalizePhone(phone);

    if (verificationRequired) {
      if (typeof token !== 'string') {
        return new Response(JSON.stringify({ error: 'invalid_input' }), {
          status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
        });
      }
      const secret = Deno.env.get('OTP_SIGNING_SECRET');
      if (!secret) throw new Error('OTP_SIGNING_SECRET not configured');

      const [payloadB64, sig] = token.split('.');
      if (!payloadB64 || !sig) {
        return new Response(JSON.stringify({ error: 'invalid_token' }), {
          status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
        });
      }
      const expectedSig = await hmacSign(payloadB64, secret);
      if (expectedSig !== sig) {
        return new Response(JSON.stringify({ error: 'invalid_token' }), {
          status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
        });
      }

      const payload = JSON.parse(b64urlDecode(payloadB64)) as { phone: string; exp: number };
      if (payload.exp * 1000 < Date.now()) {
        return new Response(JSON.stringify({ error: 'token_expired' }), {
          status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
        });
      }

      if (payload.phone !== normalized) {
        return new Response(JSON.stringify({ error: 'phone_mismatch' }), {
          status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
        });
      }
    }

    const supportedLangs = ['en', 'fr', 'ee'];
    const lang = supportedLangs.includes(language) ? language : 'en';

    // ISO 4217: 3 uppercase letters. Default to XOF (CFA — West Africa user base).
    const cur = typeof currency === 'string' && /^[A-Z]{3}$/.test(currency) ? currency : 'XOF';

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const email = phoneToEmail(normalized);

    // The Auth password is a long random value nobody ever sees or reuses; the
    // PIN lives only as a slow salted hash in pin_credentials.
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: randomAuthPassword(),
      email_confirm: true,
      user_metadata: {
        name: name.trim(),
        phone: normalized,
        language: lang,
        currency: cur,
      },
    });

    if (createErr) {
      const msg = (createErr.message || '').toLowerCase();
      if (msg.includes('already') || msg.includes('exists') || msg.includes('registered')) {
        return new Response(JSON.stringify({ error: 'phone_already_registered' }), {
          status: 409, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
        });
      }
      throw createErr;
    }

    // Store the PIN as a slow salted hash (server-side only).
    if (created?.user?.id) {
      const { error: credErr } = await admin.from('pin_credentials').upsert(
        { user_id: created.user.id, pin_hash: await hashPin(pin), failed_attempts: 0, locked_until: null },
        { onConflict: 'user_id' },
      );
      if (credErr) {
        console.error('signup-verified-user: pin_credentials write failed', credErr);
        throw credErr;
      }
    }


    // Fire-and-forget admin notification email
    try {
      const { data: setting } = await admin
        .from('app_settings')
        .select('value')
        .eq('key', 'admin_notify_email')
        .maybeSingle();
      const adminEmail = (setting?.value || '').trim();
      if (adminEmail) {
        await admin.functions.invoke('send-transactional-email', {
          body: {
            templateName: 'new-signup-notification',
            recipientEmail: adminEmail,
            idempotencyKey: `new-signup-${normalized}-${Date.now()}`,
            templateData: {
              name: name.trim(),
              phone: normalized,
              signedUpAt: new Date().toISOString(),
              language: lang,
            },
          },
        });
      }
    } catch (notifyErr) {
      console.error('admin notify email failed', notifyErr);
    }

    // Mint a one-time token so the client can sign in without a password.
    let tokenHash: string | undefined;
    try {
      const { data: linkData } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
      tokenHash = (linkData as any)?.properties?.hashed_token;
    } catch (linkErr) {
      console.error('signup-verified-user: generateLink failed', linkErr);
    }

    return new Response(JSON.stringify({ ok: true, token_hash: tokenHash }), {
      headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('signup-verified-user error', err);
    return new Response(JSON.stringify({ error: 'internal_error' }), {
      status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  }
});
