import { useShowcaseLang } from '../i18n';

export type Report = {
  id: string;
  title: { en: string; fr: string };
  period: { en: string; fr: string };
  type: 'portfolio' | 'impact' | 'risk' | 'financial';
  generatedDays: number;
  pages: number;
  sections: { en: string; fr: string }[];
};

const t = (en: string, fr: string) => ({ en, fr });

export const REPORTS: Report[] = [
  {
    id: 'r1',
    title: t('Monthly portfolio report', 'Rapport mensuel de portefeuille'),
    period: t('May 2026', 'Mai 2026'),
    type: 'portfolio', generatedDays: 2, pages: 14,
    sections: [
      t('Executive summary', 'Résumé exécutif'),
      t('Portfolio KPIs', 'Indicateurs de portefeuille'),
      t('Revenue & profit trends', 'Tendances revenus et profits'),
      t('Repayment performance', 'Performance de remboursement'),
      t('Top movers', 'Mouvements notables'),
    ],
  },
  {
    id: 'r2',
    title: t('Quarterly impact report', 'Rapport d’impact trimestriel'),
    period: t('Q1 2026', 'T1 2026'),
    type: 'impact', generatedDays: 18, pages: 22,
    sections: [
      t('SDG alignment', 'Alignement ODD'),
      t('Jobs supported', 'Emplois soutenus'),
      t('Women employed', 'Femmes employées'),
      t('CO₂ avoided', 'CO₂ évité'),
      t('Households reached', 'Ménages atteints'),
      t('Case studies', 'Études de cas'),
    ],
  },
  {
    id: 'r3',
    title: t('Risk review', 'Revue des risques'),
    period: t('Week 22', 'Semaine 22'),
    type: 'risk', generatedDays: 5, pages: 8,
    sections: [
      t('Watchlist', 'Liste de surveillance'),
      t('Risk score distribution', 'Distribution des scores de risque'),
      t('Active risk signals', 'Signaux de risque actifs'),
      t('Recommended actions', 'Actions recommandées'),
    ],
  },
  {
    id: 'r5',
    title: t('Financial deep dive - Q1', 'Analyse financière approfondie — T1'),
    period: t('Q1 2026', 'T1 2026'),
    type: 'financial', generatedDays: 30, pages: 26,
    sections: [
      t('Revenue waterfall', 'Cascade des revenus'),
      t('Profitability by sector', 'Rentabilité par secteur'),
      t('Cash-flow analysis', 'Analyse de trésorerie'),
      t('Working-capital trends', 'Tendances du fonds de roulement'),
    ],
  },
  {
    id: 'r6',
    title: t('Annual portfolio review', 'Bilan annuel du portefeuille'),
    period: t('2025', '2025'),
    type: 'portfolio', generatedDays: 120, pages: 48,
    sections: [
      t('Year-in-review', 'Rétrospective de l’année'),
      t('Cohort outcomes', 'Résultats par cohorte'),
      t('Repayment summary', 'Résumé des remboursements'),
      t('Impact summary', 'Résumé d’impact'),
      t('Lessons learned', 'Enseignements'),
    ],
  },
];

export function useReportText() {
  const { lang } = useShowcaseLang();
  return (r: Report) => ({
    title: r.title[lang],
    period: r.period[lang],
    sections: r.sections.map((s) => s[lang]),
  });
}
