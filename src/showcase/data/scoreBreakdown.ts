// Per-business NUSE Score components.
import { BUSINESSES } from './businesses';
import { useShowcaseLang } from '../i18n';

const t = (en: string, fr: string) => ({ en, fr });

const LABELS = [
  t('Cash-flow consistency', 'Régularité de trésorerie'),
  t('Savings rate',          'Taux d’épargne'),
  t('Learning engagement',   'Engagement formation'),
  t('Repayment history',     'Historique de remboursement'),
];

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
      { label: LABELS[0].en, value: Math.max(0, Math.min(100, cashflow)) },
      { label: LABELS[1].en, value: Math.max(0, Math.min(100, savings)) },
      { label: LABELS[2].en, value: Math.max(0, Math.min(100, learning)) },
      { label: LABELS[3].en, value: Math.max(0, Math.min(100, history)) },
    ],
  };
}

export function useScoreLabels() {
  const { lang } = useShowcaseLang();
  return LABELS.map((x) => x[lang]);
}
