import { useShowcaseLang } from '../i18n';

const t = (en: string, fr: string) => ({ en, fr });

type Insight = {
  id: string;
  title: { en: string; fr: string };
  body: { en: string; fr: string };
  metric?: { en: string; fr: string };
  action?: { en: string; fr: string };
  tone: 'positive' | 'warning' | 'neutral';
};

export const ENTREPRENEUR_INSIGHTS_I18N: Insight[] = [
  {
    id: 'i1',
    title: t('Revenue is accelerating', 'Le revenu accélère'),
    body: t('Revenue increased 15% over the last quarter, driven by repeat wholesale orders.', 'Le revenu a augmenté de 15 % sur le dernier trimestre, porté par des commandes de gros récurrentes.'),
    metric: t('+15%', '+15 %'),
    tone: 'positive',
  },
  {
    id: 'i2',
    title: t('Transportation costs are rising', 'Les coûts de transport augmentent'),
    body: t('Transportation expenses are up 10% this month. Consider grouping deliveries by zone.', 'Les frais de transport ont grimpé de 10 % ce mois-ci. Pensez à regrouper les livraisons par zone.'),
    metric: t('+10%', '+10 %'),
    tone: 'warning',
  },
  {
    id: 'i3',
    title: t('Profit margin remains healthy', 'La marge reste saine'),
    body: t('Your margin sits at 38%, well above the 25% benchmark for your sector.', 'Votre marge est à 38 %, bien au-dessus de la référence de 25 % du secteur.'),
    metric: t('38%', '38 %'),
    tone: 'positive',
  },
  {
    id: 'i4',
    title: t('Inventory aligned with demand', 'Stock aligné avec la demande'),
    body: t('Inventory purchases this month match your sales growth - no over-stock risk.', 'Les achats de stock ce mois-ci suivent la croissance des ventes — pas de risque de sur-stock.'),
    metric: t('On track', 'Sur la bonne voie'),
    tone: 'neutral',
  },
  {
    id: 'i5',
    title: t('Customer demand is increasing', 'La demande client augmente'),
    body: t('Average order size grew 8% week-over-week. A small price test may be possible.', 'Le panier moyen a progressé de 8 % en une semaine. Un petit test de prix pourrait être envisageable.'),
    metric: t('+8% AOV', '+8 % panier'),
    tone: 'positive',
  },
];

export const PORTFOLIO_INSIGHTS_I18N: Insight[] = [
  {
    id: 'p1',
    title: t('Portfolio revenue is up', 'Revenu du portefeuille en hausse'),
    body: t('Revenue increased 18% across the portfolio this quarter.', 'Le revenu a augmenté de 18 % sur l’ensemble du portefeuille ce trimestre.'),
    action: t('Share success patterns at the next cohort session.', 'Partagez les bonnes pratiques à la prochaine session de cohorte.'),
    tone: 'positive',
  },
  {
    id: 'p2',
    title: t('Three businesses may qualify for expansion financing', 'Trois entreprises éligibles à un financement d’expansion'),
    body: t('EcoPack Solutions, Green Harvest Farms, and Solar Sisters Energy meet expansion readiness criteria.', 'EcoPack Solutions, Green Harvest Farms et Solar Sisters Energy remplissent les critères d’expansion.'),
    action: t('Open a follow-on financing conversation.', 'Engager une discussion de financement complémentaire.'),
    tone: 'positive',
  },
  {
    id: 'p3',
    title: t('One business shows declining cash flow', 'Une entreprise montre une trésorerie en baisse'),
    body: t('SheBuild Construction has had negative cash flow for 6 weeks.', 'SheBuild Construction a une trésorerie négative depuis 6 semaines.'),
    action: t('Schedule a financial review and cash-flow coaching.', 'Planifier une revue financière et un coaching trésorerie.'),
    tone: 'warning',
  },
  {
    id: 'p4',
    title: t('Two businesses have rising inventory costs', 'Deux entreprises voient leurs coûts de stock augmenter'),
    body: t('Fresh Foods Processing and SheBuild Construction show inventory growing faster than sales.', 'Fresh Foods Processing et SheBuild Construction voient leur stock croître plus vite que les ventes.'),
    action: t('Recommend inventory optimization training.', 'Recommander une formation à l’optimisation du stock.'),
    tone: 'warning',
  },
  {
    id: 'p5',
    title: t('Repayment performance remains strong', 'Performance de remboursement solide'),
    body: t('Portfolio repayment rate is 94% - above sector average.', 'Le taux de remboursement du portefeuille est de 94 % — au-dessus de la moyenne sectorielle.'),
    action: t('Continue current monitoring cadence.', 'Maintenir la cadence de suivi actuelle.'),
    tone: 'positive',
  },
];

export function useInsightText() {
  const { lang } = useShowcaseLang();
  return (i: Insight) => ({
    id: i.id,
    title: i.title[lang],
    body: i.body[lang],
    metric: i.metric?.[lang],
    action: i.action?.[lang],
    tone: i.tone,
  });
}

// Backward-compat
export const ENTREPRENEUR_INSIGHTS = ENTREPRENEUR_INSIGHTS_I18N;
export const PORTFOLIO_INSIGHTS = PORTFOLIO_INSIGHTS_I18N;
