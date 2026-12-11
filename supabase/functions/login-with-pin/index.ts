// Server-side PIN login. The PIN is never an Auth password: it is checked here
// against a slow salted hash, rate limited per account, and on success we mint a
// one-time token the client exchanges for a session.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { verifyPin, DUMMY_PIN_HASH } from '../_shared/pin.ts';

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });

  try {
    const { phone, pin } = await req.json();
    if (typeof phone !== 'string' || typeof pin !== 'string' || !/^\d{4}$/.test(pin)) {
      return json(req, { error: 'invalid_credentials' });
    }

    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8) return json(req, { error: 'invalid_credentials' });

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Phone-level lockout (works the same for unknown numbers, so it can't be used
    // to discover which phones have accounts). Only this server function can read
    // or change login_attempts.
    const { data: pre } = await admin.rpc('login_attempt_status', { _phone: digits });
    const lockout = pre as { locked?: boolean; seconds_left?: number } | null;
    if (lockout?.locked) {
      return json(req, { error: 'too_many_attempts', seconds_left: Number(lockout.seconds_left) || LOCK_MINUTES * 60 });
    }

    const fail = async (): Promise<Response> => {
      const { data: after } = await admin.rpc('record_login_failure', { _phone: digits });
      const a = (after ?? {}) as { locked?: boolean; seconds_left?: number; fails?: number };
      if (a.locked) {
        return json(req, { error: 'too_many_attempts', seconds_left: Number(a.seconds_left) || LOCK_MINUTES * 60 });
      }
      return json(req, {
        error: 'invalid_credentials',
        attempts_left: Math.max(0, MAX_ATTEMPTS - Number(a.fails ?? 0)),
      });
    };

    // Match the profile on digits only (stored either as 22890... or +22890...).
    const { data: profiles } = await admin
      .from('profiles')
      .select('id, phone')
      .or(`phone.eq.${digits},phone.eq.+${digits}`)
      .limit(1);
    const profile = profiles?.[0];

    if (!profile) {
      await verifyPin(pin, DUMMY_PIN_HASH); // equalize timing
      return await fail();
    }

    const { data: cred } = await admin
      .from('pin_credentials')
      .select('user_id, pin_hash, failed_attempts, locked_until')
      .eq('user_id', profile.id)
      .maybeSingle();

    if (!cred) {
      await verifyPin(pin, DUMMY_PIN_HASH);
      return await fail();
    }

    // Audit H3 (migration 0020): count this attempt before checking the PIN, so
    // many requests sent at once cannot get past the limit, with progressive
    // lockouts (15 min, 1 h, then 24 h). If 0020 is not applied yet, the
    // previous checks below are used instead.
    const { data: claimData, error: claimErr } = await admin.rpc('claim_pin_attempt', { _user_id: profile.id });
    const claim = claimErr ? null : (claimData as {
      allowed?: boolean; locks_if_wrong?: boolean; attempts_left?: number; seconds_left?: number;
    } | null);
    if (claimErr) console.error('login-with-pin: claim_pin_attempt unavailable, using previous lockout', claimErr.message);

    if (claim && !claim.allowed) {
      return json(req, { error: 'too_many_attempts', seconds_left: Number(claim.seconds_left) || LOCK_MINUTES * 60 });
    }
    if (!claim && cred.locked_until && new Date(cred.locked_until).getTime() > Date.now()) {
      const secondsLeft = Math.ceil(
        (new Date(cred.locked_until).getTime() - Date.now()) / 1000,
      );
      return json(req, { error: 'too_many_attempts', seconds_left: secondsLeft });
    }

    const ok = await verifyPin(pin, cred.pin_hash);

    if (!ok) {
      if (claim) {
        // Also counted per phone number (covers unknown numbers the same way).
        await admin.rpc('record_login_failure', { _phone: digits });
        if (claim.locks_if_wrong) {
          return json(req, { error: 'too_many_attempts', seconds_left: Number(claim.seconds_left) || LOCK_MINUTES * 60 });
        }
        return json(req, { error: 'invalid_credentials', attempts_left: Math.max(0, Number(claim.attempts_left ?? 0)) });
      }
      const fails = (cred.failed_attempts ?? 0) + 1;
      if (fails >= MAX_ATTEMPTS) {
        const lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString();
        await admin
          .from('pin_credentials')
          .update({ failed_attempts: 0, locked_until: lockedUntil })
          .eq('user_id', profile.id);
        return json(req, { error: 'too_many_attempts', seconds_left: LOCK_MINUTES * 60 });
      }
      await admin
        .from('pin_credentials')
        .update({ failed_attempts: fails })
        .eq('user_id', profile.id);
      return await fail();
    }

    // Right PIN: clear the counters, and learn how many wrong PINs were tried
    // on her account since her last sign-in so the app can warn her.
    let wrongTries = 0;
    if (claim) {
      const { data: n } = await admin.rpc('pin_login_succeeded', { _user_id: profile.id });
      wrongTries = Math.max(0, Number(n) || 0);
    } else {
      await admin
        .from('pin_credentials')
        .update({ failed_attempts: 0, locked_until: null })
        .eq('user_id', profile.id);
    }
    await admin.rpc('clear_login_attempts', { _phone: digits });

    // Resolve the account's email and mint a one-time token (no email is sent).
    const { data: userRes, error: userErr } = await admin.auth.admin.getUserById(profile.id);
    const email = userRes?.user?.email;
    if (userErr || !email) {
      console.error('login-with-pin: cannot resolve user email', userErr);
      return json(req, { error: 'internal_error' }, 500);
    }

    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    });
    const tokenHash = linkData?.properties?.hashed_token;
    if (linkErr || !tokenHash) {
      console.error('login-with-pin: generateLink failed', linkErr);
      return json(req, { error: 'internal_error' }, 500);
    }

    return json(req, { ok: true, token_hash: tokenHash, wrong_tries: wrongTries });
  } catch (err) {
    console.error('login-with-pin error', err);
    return json(req, { error: 'internal_error' }, 500);
  }
});
