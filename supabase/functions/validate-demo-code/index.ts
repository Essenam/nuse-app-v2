// Public, unauthenticated lookup for an investor demo code. Returns just enough info to render the
// demo (persona id + investor name + expiry) and bumps the open counter for our audit trail. We
// deliberately use service-role so the demo_codes table stays locked down to admins for management
// while still being publicly resolvable through this single, narrow endpoint.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { getCorsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });

  try {
    const { code, acceptNda } = await req.json();
    if (typeof code !== 'string' || code.length < 4 || code.length > 64) {
      return new Response(JSON.stringify({ error: 'invalid_code' }), {
        status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: row } = await admin
      .from('demo_codes')
      .select('id, code, investor_name, persona, expires_at, revoked_at, accepted_nda_at, open_count')
      .eq('code', code.trim().toUpperCase())
      .maybeSingle();

    // NOTE: We return 200 with an `error` field for expected validation failures so the
    // supabase-js client doesn't throw FunctionsHttpError (which hides our error code from the UI).
    if (!row) {
      return new Response(JSON.stringify({ error: 'not_found' }), {
        headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    if (row.revoked_at) {
      return new Response(JSON.stringify({ error: 'revoked' }), {
        headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    if (new Date(row.expires_at).getTime() < Date.now()) {
      return new Response(JSON.stringify({ error: 'expired' }), {
        headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    // Update audit trail: bump open count + last_opened_at, optionally record NDA acceptance.
    const update: Record<string, unknown> = {
      last_opened_at: new Date().toISOString(),
      open_count: row.open_count + 1,
    };
    if (acceptNda && !row.accepted_nda_at) {
      update.accepted_nda_at = new Date().toISOString();
    }
    await admin.from('demo_codes').update(update).eq('id', row.id);

    return new Response(
      JSON.stringify({
        persona: row.persona,
        investor_name: row.investor_name,
        expires_at: row.expires_at,
        nda_accepted: !!row.accepted_nda_at || !!acceptNda,
      }),
      { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    console.error('validate-demo-code error', err);
    return new Response(JSON.stringify({ error: 'internal_error' }), {
      status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  }
});
