export type Report = {
  id: string;
  title: string;
  period: string;
  type: 'portfolio' | 'impact' | 'risk' | 'coaching' | 'financial';
  generatedDays: number;
  pages: number;
  sections: string[];
};

export const REPORTS: Report[] = [
  {
    id: 'r1', title: 'Monthly portfolio report', period: 'May 2026', type: 'portfolio', generatedDays: 2, pages: 14,
    sections: ['Executive summary', 'Portfolio KPIs', 'Revenue & profit trends', 'Repayment performance', 'Top movers'],
  },
  {
    id: 'r2', title: 'Quarterly impact report', period: 'Q1 2026', type: 'impact', generatedDays: 18, pages: 22,
    sections: ['SDG alignment', 'Jobs supported', 'Women employed', 'CO₂ avoided', 'Households reached', 'Case studies'],
  },
  {
    id: 'r3', title: 'Risk review', period: 'Week 22', type: 'risk', generatedDays: 5, pages: 8,
    sections: ['Watchlist', 'Risk score distribution', 'Active risk signals', 'Recommended actions'],
  },
  {
    id: 'r4', title: 'Coaching & support summary', period: 'May 2026', type: 'coaching', generatedDays: 4, pages: 11,
    sections: ['Sessions delivered', 'Topics covered', 'Outcomes & follow-ups', 'Upcoming sessions'],
  },
  {
    id: 'r5', title: 'Financial deep dive — Q1', period: 'Q1 2026', type: 'financial', generatedDays: 30, pages: 26,
    sections: ['Revenue waterfall', 'Profitability by sector', 'Cash-flow analysis', 'Working-capital trends'],
  },
  {
    id: 'r6', title: 'Annual portfolio review', period: '2025', type: 'portfolio', generatedDays: 120, pages: 48,
    sections: ['Year-in-review', 'Cohort outcomes', 'Repayment summary', 'Impact summary', 'Lessons learned'],
  },
];
