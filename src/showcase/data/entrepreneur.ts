import { useShowcaseLang } from '../i18n';

const t = (en: string, fr: string) => ({ en, fr });

export const ENTREPRENEUR = {
  name: 'Ama Mensah',
  businessId: 'ecopack',
  business: 'EcoPack Solutions',
  location: 'Accra, Ghana',
  industry: t('Sustainable Packaging', 'Emballage durable'),
  todaySales: 1240,
  monthlyRevenue: 46800,
  monthlyExpenses: 28900,
  monthlyProfit: 17900,
  cashPosition: 32450,
  cashFlowStatusKey: 'Healthy' as 'Healthy' | 'Tight' | 'Critical',
  healthScore: 82,
  financingBalance: 142000,
  financingOriginal: 220000,
  nextPaymentAmount: 9500,
  nextPaymentDays: 7,
  growthTrend: 12,
};

export const AI_HOME_MESSAGES_I18N = [
  t('Your sales increased 12% this month - your best month so far.', 'Vos ventes ont augmenté de 12 % ce mois-ci — votre meilleur mois à ce jour.'),
  t('Profit margin improved by 3 points compared to last month.', 'La marge bénéficiaire a gagné 3 points par rapport au mois dernier.'),
  t('Cash flow remains healthy. You can cover the next 6 weeks comfortably.', 'La trésorerie reste saine. Vous pouvez couvrir les 6 prochaines semaines confortablement.'),
  t('You are on track to achieve your quarterly growth goal.', 'Vous êtes sur la bonne voie pour atteindre votre objectif de croissance trimestriel.'),
];

// Backward-compat: default English array for components that haven't migrated yet.
export const AI_HOME_MESSAGES = AI_HOME_MESSAGES_I18N.map((m) => m.en);

export function useAiHomeMessages() {
  const { lang } = useShowcaseLang();
  return AI_HOME_MESSAGES_I18N.map((m) => m[lang]);
}

export function useCashFlowStatus() {
  const { tr } = useShowcaseLang();
  return tr(ENTREPRENEUR.cashFlowStatusKey, { Healthy: 'Saine', Tight: 'Tendue', Critical: 'Critique' }[ENTREPRENEUR.cashFlowStatusKey]);
}

export function useIndustry() {
  const { lang } = useShowcaseLang();
  return ENTREPRENEUR.industry[lang];
}

export const GOALS_I18N = [
  { id: 'g1', title: t('Hire one new employee', 'Embaucher un·e nouveau·elle salarié·e'), target: 18000, current: 11200, type: t('Business', 'Activité') },
  { id: 'g2', title: t('Purchase sealing machine', 'Acheter une scelleuse'), target: 24000, current: 19500, type: t('Equipment', 'Équipement') },
  { id: 'g3', title: t('Open a second location', 'Ouvrir un second site'), target: 80000, current: 22000, type: t('Expansion', 'Expansion') },
  { id: 'g4', title: t('Grow revenue +20% this quarter', 'Augmenter le revenu de 20 % ce trimestre'), target: 20, current: 12, type: t('Growth', 'Croissance') },
];

// Plain version used by the store (language-agnostic snapshot).
export const GOALS = GOALS_I18N.map((g) => ({ id: g.id, title: g.title.en, target: g.target, current: g.current, type: g.type.en }));

export const SHARED_WITH_PARTNER_I18N = [
  { label: t('Revenue trends', 'Tendances de revenus'),               detail: t('Monthly totals - no individual customer data', 'Totaux mensuels — pas de données client individuelles') },
  { label: t('Expense trends', 'Tendances de dépenses'),              detail: t('Category-level summaries', 'Résumés par catégorie') },
  { label: t('Repayment status', 'Statut de remboursement'),          detail: t('On-time payment record', 'Historique des paiements à l’heure') },
  { label: t('Business growth indicators', 'Indicateurs de croissance'), detail: t('Health score, growth trend', 'Score de santé, tendance de croissance') },
  { label: t('Impact metrics', 'Indicateurs d’impact'),                detail: t('Jobs supported, environmental impact', 'Emplois soutenus, impact environnemental') },
];

export const SHARED_WITH_PARTNER = SHARED_WITH_PARTNER_I18N.map((s) => ({ label: s.label.en, detail: s.detail.en }));

export function useSharedWithPartner() {
  const { lang } = useShowcaseLang();
  return SHARED_WITH_PARTNER_I18N.map((s) => ({ label: s.label[lang], detail: s.detail[lang] }));
}
