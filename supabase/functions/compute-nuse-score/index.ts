// Server-side NUSE score computation.
// Reads the caller's transactions using their JWT, computes the score
// with trusted logic, and writes it via the service role. This prevents
// users from manipulating their creditworthiness score from the browser.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type Tx = { type: string; amount: number | string; date: string };
type Tier = 'learning' | 'building' | 'reliable' | 'strong' | 'excellent';

function tierFromScore(score: number): Tier {
  if (score >= 701) return 'excellent';
  if (score >= 601) return 'strong';
  if (score >= 451) return 'reliable';
  if (score >= 301) return 'building';
  return 'learning';
}

function compute(transactions: Tx[]) {
  if (!transactions || transactions.length === 0) {
    return {
      score: 0, tier: 'learning' as Tier, daysTracked: 0,
      avgMonthlyIncome: 0, avgMonthlyExpense: 0, avgMonthlyProfit: 0,
      recommendedMin: 0, recommendedMax: 0,
      breakdown: { trackingConsistency: 0, profitMargin: 0, incomeStability: 0, expenseDiscipline: 0, daysTrackedScore: 0, transactionVolume: 0 },
    };
  }

  const dates = Array.from(new Set(transactions.map(t => t.date))).sort();
  const firstDate = new Date(dates[0]);
  const calendarDays = Math.max(1, Math.floor((Date.now() - firstDate.getTime()) / 86400000));
  const daysTracked = dates.length;

  const monthly: Record<string, { income: number; expense: number }> = {};
  for (const tx of transactions) {
    const m = tx.date.slice(0, 7);
    if (!monthly[m]) monthly[m] = { income: 0, expense: 0 };
    const a = Number(tx.amount) || 0;
    if (tx.type === 'income') monthly[m].income += a;
    else if (tx.type === 'expense') monthly[m].expense += a;
  }
  const months = Object.values(monthly);
  const mc = Math.max(1, months.length);
  const avgInc = months.reduce((s, m) => s + m.income, 0) / mc;
  const avgExp = months.reduce((s, m) => s + m.expense, 0) / mc;
  const avgProfit = avgInc - avgExp;

  const trackingConsistency = Math.round(Math.min(1, daysTracked / Math.min(calendarDays, 90)) * 200);

  const margin = avgInc > 0 ? avgProfit / avgInc : 0;
  let profitMargin = 0;
  if (margin >= 0.5) profitMargin = 200;
  else if (margin >= 0.3) profitMargin = 160;
  else if (margin >= 0.15) profitMargin = 110;
  else if (margin >= 0.05) profitMargin = 60;
  else if (margin > 0) profitMargin = 30;

  let incomeStability = 0;
  if (months.length >= 2) {
    const incomes = months.map(m => m.income);
    const mean = incomes.reduce((s, v) => s + v, 0) / incomes.length;
    if (mean > 0) {
      const variance = incomes.reduce((s, v) => s + (v - mean) ** 2, 0) / incomes.length;
      const cv = Math.sqrt(variance) / mean;
      incomeStability = Math.round(Math.max(0, 1 - cv) * 150);
    }
  } else if (avgInc > 0) incomeStability = 50;

  let expenseDiscipline = 0;
  if (avgInc > 0) {
    const r = avgExp / avgInc;
    if (r <= 0.5) expenseDiscipline = 150;
    else if (r <= 0.65) expenseDiscipline = 120;
    else if (r <= 0.8) expenseDiscipline = 80;
    else if (r <= 0.95) expenseDiscipline = 40;
    else expenseDiscipline = 10;
  }

  const daysTrackedScore = Math.round(Math.min(1, daysTracked / 90) * 100);
  const transactionVolume = Math.min(50, Math.round((transactions.length / 100) * 50));

  const score = Math.min(850, trackingConsistency + profitMargin + incomeStability + expenseDiscipline + daysTrackedScore + transactionVolume);

  return {
    score, tier: tierFromScore(score), daysTracked,
    avgMonthlyIncome: Math.round(avgInc),
    avgMonthlyExpense: Math.round(avgExp),
    avgMonthlyProfit: Math.round(avgProfit),
    recommendedMin: Math.max(0, Math.round(Math.max(avgProfit, 0))),
    recommendedMax: Math.max(0, Math.round(Math.max(avgProfit, 0) * 5)),
    breakdown: { trackingConsistency, profitMargin, incomeStability, expenseDiscipline, daysTrackedScore, transactionVolume },
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const userId = userData.user.id;

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: txs, error: txErr } = await admin
      .from('transactions')
      .select('type, amount, date')
      .eq('user_id', userId);
    if (txErr) {
      return new Response(JSON.stringify({ error: 'Failed to load transactions' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const result = compute((txs ?? []) as Tx[]);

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
      return new Response(JSON.stringify({ error: 'Failed to persist score' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ ok: true, ...result, loanReady: result.daysTracked >= 90 }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Server error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
