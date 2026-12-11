// Changes the signed-in woman's PIN. Stores only a slow salted hash; never
// touches the Supabase Auth password.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { hashPin } from '../_shared/pin.ts';

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json(req, { error: 'unauthorized' }, 401);

    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json(req, { error: 'unauthorized' }, 401);

    const { newPin } = await req.json();
    if (typeof newPin !== 'string' || !/^\d{4}$/.test(newPin)) {
      return json(req, { error: 'invalid_pin' }, 400);
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const pin_hash = await hashPin(newPin);
    const { error: upErr } = await admin
      .from('pin_credentials')
      .upsert(
        {
          user_id: userData.user.id,
          pin_hash,
          failed_attempts: 0,
          locked_until: null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );
    if (upErr) {
      console.error('change-pin upsert error', upErr);
      return json(req, { error: 'change_failed' }, 400);
    }

    // The forced "change your PIN" flag is cleared here, server-side.
    const { error: flagErr } = await admin
      .from('profiles')
      .update({ must_change_pin: false })
      .eq('id', userData.user.id);
    if (flagErr) console.error('change-pin flag error', flagErr);

    return json(req, { ok: true });
  } catch (err) {
    console.error('change-pin error', err);
    return json(req, { error: 'internal_error' }, 500);
  }
});
