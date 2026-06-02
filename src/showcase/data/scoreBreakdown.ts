// Per-business NUSE Score components.
import { BUSINESSES } from './businesses';

export type ScoreBreakdown = {
  total: number;
  components: { label: string; value: number }[];
};

export function getScoreBreakdown(businessId: string): ScoreBreakdown {
  const b = BUSINESSES.find((x) => x.id === businessId);
  if (!b) return { total: 0, components: [] };
  const cashflow = Math.round(50 + b.healthScore * 0.5);
  const savings = Math.round(40 + b.growthTrend * 1.5 + b.healthScore * 0.3);
  const learning = Math.round(60 + (b.healthScore - 50) * 0.6);
  const history = b.repaymentCompliance;
  const total = Math.round(400 + (cashflow + savings + learning + history) * 0.95);
  return {
    total,
    components: [
      { label: 'Cash-flow consistency', value: Math.max(0, Math.min(100, cashflow)) },
      { label: 'Savings rate',          value: Math.max(0, Math.min(100, savings)) },
      { label: 'Learning engagement',   value: Math.max(0, Math.min(100, learning)) },
      { label: 'Repayment history',     value: Math.max(0, Math.min(100, history)) },
    ],
  };
}
