// Nuse Score engine — derives a 0-850 score from a user's transactions.
// Phase 1: transaction-derived only. Questionnaire components added in Phase 4.

export type NuseTier = 'learning' | 'building' | 'reliable' | 'strong' | 'excellent';

export type ScoreBreakdown = {
  trackingConsistency: number; // 0-200
  profitMargin: number;        // 0-200
  incomeStability: number;     // 0-150
  expenseDiscipline: number;   // 0-150
  daysTrackedScore: number;    // 0-100
  transactionVolume: number;   // 0-50
};

export type NuseScoreResult = {
  score: number; // 0-850
  tier: NuseTier;
  daysTracked: number;
  totalTransactions: number;
  avgMonthlyIncome: number;
  avgMonthlyExpense: number;
  avgMonthlyProfit: number;
  recommendedMin: number;
  recommendedMax: number;
  loanReady: boolean; // true when daysTracked >= 90
  breakdown: ScoreBreakdown;
};

type Tx = { type: string; amount: number | string; date: string; entry_count?: number };

export function tierFromScore(score: number): NuseTier {
  if (score >= 701) return 'excellent';
  if (score >= 601) return 'strong';
  if (score >= 451) return 'reliable';
  if (score >= 301) return 'building';
  return 'learning';
}

export function computeNuseScore(transactions: Tx[]): NuseScoreResult {
  if (!transactions || transactions.length === 0) {
    return {
      score: 0,
      tier: 'learning',
      daysTracked: 0,
      totalTransactions: 0,
      avgMonthlyIncome: 0,
      avgMonthlyExpense: 0,
      avgMonthlyProfit: 0,
      recommendedMin: 0,
      recommendedMax: 0,
      loanReady: false,
      breakdown: {
        trackingConsistency: 0,
        profitMargin: 0,
        incomeStability: 0,
        expenseDiscipline: 0,
        daysTrackedScore: 0,
        transactionVolume: 0,
      },
    };
  }

  const dates = Array.from(new Set(transactions.map(t => t.date))).sort();
  const firstDate = new Date(dates[0]);
  const lastDate = new Date();
  const calendarDays = Math.max(
    1,
    Math.floor((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24)),
  );
  const daysTracked = dates.length;

  // Group by month
  const monthly: Record<string, { income: number; expense: number }> = {};
  for (const tx of transactions) {
    const month = tx.date.slice(0, 7); // YYYY-MM
    if (!monthly[month]) monthly[month] = { income: 0, expense: 0 };
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') monthly[month].income += amt;
    else if (tx.type === 'expense') monthly[month].expense += amt;
  }
  const monthsArr = Object.values(monthly);
  const monthCount = Math.max(1, monthsArr.length);
  const avgMonthlyIncome = monthsArr.reduce((s, m) => s + m.income, 0) / monthCount;
  const avgMonthlyExpense = monthsArr.reduce((s, m) => s + m.expense, 0) / monthCount;
  const avgMonthlyProfit = avgMonthlyIncome - avgMonthlyExpense;

  // 1. Tracking consistency (0-200): days with activity / calendar days, scaled
  const consistencyRatio = Math.min(1, daysTracked / Math.min(calendarDays, 90));
  const trackingConsistency = Math.round(consistencyRatio * 200);

  // 2. Profit margin (0-200): profit / income, healthy >= 30%
  const margin = avgMonthlyIncome > 0 ? avgMonthlyProfit / avgMonthlyIncome : 0;
  let profitMargin = 0;
  if (margin >= 0.5) profitMargin = 200;
  else if (margin >= 0.3) profitMargin = 160;
  else if (margin >= 0.15) profitMargin = 110;
  else if (margin >= 0.05) profitMargin = 60;
  else if (margin > 0) profitMargin = 30;

  // 3. Income stability (0-150): low coefficient of variation across months
  let incomeStability = 0;
  if (monthsArr.length >= 2) {
    const incomes = monthsArr.map(m => m.income);
    const mean = incomes.reduce((s, v) => s + v, 0) / incomes.length;
    if (mean > 0) {
      const variance = incomes.reduce((s, v) => s + (v - mean) ** 2, 0) / incomes.length;
      const cv = Math.sqrt(variance) / mean; // 0 = perfectly stable
      const stabilityRatio = Math.max(0, 1 - cv);
      incomeStability = Math.round(stabilityRatio * 150);
    }
  } else if (avgMonthlyIncome > 0) {
    incomeStability = 50; // partial credit for one month
  }

  // 4. Expense discipline (0-150): expenses well under income
  let expenseDiscipline = 0;
  if (avgMonthlyIncome > 0) {
    const ratio = avgMonthlyExpense / avgMonthlyIncome;
    if (ratio <= 0.5) expenseDiscipline = 150;
    else if (ratio <= 0.65) expenseDiscipline = 120;
    else if (ratio <= 0.8) expenseDiscipline = 80;
    else if (ratio <= 0.95) expenseDiscipline = 40;
    else expenseDiscipline = 10;
  }

  // 5. Days tracked (0-100): unlock more credit as user reaches 90 days
  const daysTrackedScore = Math.round(Math.min(1, daysTracked / 90) * 100);

  // 6. Transaction volume (0-50): activity matters
  const totalTransactions = transactions.reduce((count, tx) => count + (tx.entry_count ?? 1), 0);
  const transactionVolume = Math.min(50, Math.round((totalTransactions / 100) * 50));

  const score = Math.min(
    850,
    trackingConsistency + profitMargin + incomeStability + expenseDiscipline + daysTrackedScore + transactionVolume,
  );
  const tier = tierFromScore(score);

  // Recommended loan band: 1x to 5x monthly profit, capped sensibly
  const recommendedMin = Math.max(0, Math.round(Math.max(avgMonthlyProfit, 0) * 1));
  const recommendedMax = Math.max(recommendedMin, Math.round(Math.max(avgMonthlyProfit, 0) * 5));

  return {
    score,
    tier,
    daysTracked,
    totalTransactions,
    avgMonthlyIncome: Math.round(avgMonthlyIncome),
    avgMonthlyExpense: Math.round(avgMonthlyExpense),
    avgMonthlyProfit: Math.round(avgMonthlyProfit),
    recommendedMin,
    recommendedMax,
    loanReady: daysTracked >= 90,
    breakdown: {
      trackingConsistency,
      profitMargin,
      incomeStability,
      expenseDiscipline,
      daysTrackedScore,
      transactionVolume,
    },
  };
}

export function tierLabel(tier: NuseTier): string {
  switch (tier) {
    case 'learning': return 'Learning';
    case 'building': return 'Building';
    case 'reliable': return 'Reliable';
    case 'strong': return 'Strong';
    case 'excellent': return 'Excellent';
  }
}

export function tierColor(tier: NuseTier): string {
  switch (tier) {
    case 'learning': return 'bg-muted text-muted-foreground';
    case 'building': return 'bg-primary/10 text-primary';
    case 'reliable': return 'bg-primary/20 text-primary';
    case 'strong': return 'bg-success/15 text-success';
    case 'excellent': return 'bg-success/25 text-success';
  }
}
