// Server-side NUSE score computation.
// Reads the caller's transactions using their JWT, computes the score
// with trusted logic, and writes it via the service role. This prevents
// users from manipulating their creditworthiness score from the browser.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { compute, type Tx } from './score.ts';
import { readAllPages } from '../_shared/pages.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: getCorsHeaders(req) });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } });
    }
    const userId = userData.user.id;

    const admin = createClient(supabaseUrl, serviceKey);
    let txs: Tx[];
    try {
      txs = await readAllPages<Tx>((from, to) => admin
        .from('transactions')
        .select('type, amount, date')
        .eq('user_id', userId)
        .order('date', { ascending: true })
        .order('id', { ascending: true })
        .range(from, to));
    } catch {
      return new Response(JSON.stringify({ error: 'Failed to load transactions' }), { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } });
    }

    const result = compute(txs);

    const { error: upErr } = await admin
      .from('nuse_scores')
      .upsert({
        user_id: userId,
        score: result.score,
        tier: result.tier,
        days_tracked: result.daysTracked,
        avg_monthly_income: result.avgMonthlyIncome,
        avg_monthly_expense: result.avgMonthlyExpense,
        avg_monthly_profit: result.avgMonthlyProfit,
        recommended_min: result.recommendedMin,
        recommended_max: result.recommendedMax,
        breakdown: result.breakdown,
        computed_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
    if (upErr) {
      return new Response(JSON.stringify({ error: 'Failed to persist score' }), { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ ok: true, ...result, loanReady: result.daysTracked >= 90 }), {
      headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Server error' }), { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } });
  }
});
