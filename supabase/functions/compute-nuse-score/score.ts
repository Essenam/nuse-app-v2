// Score formula used by the compute-nuse-score function.
// Kept apart from index.ts so it can be tested without a server.

export type Tx = { type: string; amount: number | string; date: string };
export type Tier = 'learning' | 'building' | 'reliable' | 'strong' | 'excellent';

export function tierFromScore(score: number): Tier {
  if (score >= 701) return 'excellent';
  if (score >= 601) return 'strong';
  if (score >= 451) return 'reliable';
  if (score >= 301) return 'building';
  return 'learning';
}

export function compute(transactions: Tx[]) {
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
