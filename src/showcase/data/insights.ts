export const ENTREPRENEUR_INSIGHTS = [
  {
    id: 'i1',
    title: 'Revenue is accelerating',
    body: 'Revenue increased 15% over the last quarter, driven by repeat wholesale orders.',
    metric: '+15%',
    tone: 'positive' as const,
  },
  {
    id: 'i2',
    title: 'Transportation costs are rising',
    body: 'Transportation expenses are up 10% this month. Consider grouping deliveries by zone.',
    metric: '+10%',
    tone: 'warning' as const,
  },
  {
    id: 'i3',
    title: 'Profit margin remains healthy',
    body: 'Your margin sits at 38%, well above the 25% benchmark for your sector.',
    metric: '38%',
    tone: 'positive' as const,
  },
  {
    id: 'i4',
    title: 'Inventory aligned with demand',
    body: 'Inventory purchases this month match your sales growth — no over-stock risk.',
    metric: 'On track',
    tone: 'neutral' as const,
  },
  {
    id: 'i5',
    title: 'Customer demand is increasing',
    body: 'Average order size grew 8% week-over-week. A small price test may be possible.',
    metric: '+8% AOV',
    tone: 'positive' as const,
  },
];

export const PORTFOLIO_INSIGHTS = [
  {
    id: 'p1',
    title: 'Portfolio revenue is up',
    body: 'Revenue increased 18% across the portfolio this quarter.',
    action: 'Share success patterns at the next cohort session.',
    tone: 'positive' as const,
  },
  {
    id: 'p2',
    title: 'Three businesses may qualify for expansion financing',
    body: 'EcoPack Solutions, Green Harvest Farms, and Solar Sisters Energy meet expansion readiness criteria.',
    action: 'Open a follow-on financing conversation.',
    tone: 'positive' as const,
  },
  {
    id: 'p3',
    title: 'One business shows declining cash flow',
    body: 'SheBuild Construction has had negative cash flow for 6 weeks.',
    action: 'Schedule a financial review and cash-flow coaching.',
    tone: 'warning' as const,
  },
  {
    id: 'p4',
    title: 'Two businesses have rising inventory costs',
    body: 'Fresh Foods Processing and SheBuild Construction show inventory growing faster than sales.',
    action: 'Recommend inventory optimization training.',
    tone: 'warning' as const,
  },
  {
    id: 'p5',
    title: 'Repayment performance remains strong',
    body: 'Portfolio repayment rate is 94% — above sector average.',
    action: 'Continue current monitoring cadence.',
    tone: 'positive' as const,
  },
];

export const SUPPORT_RECOMMENDATIONS = [
  { businessId: 'fresh-foods', topic: 'Bookkeeping training', reason: 'Inconsistent daily entries over the last 3 weeks.' },
  { businessId: 'fresh-foods', topic: 'Inventory optimization', reason: 'Inventory growing 1.5× faster than sales.' },
  { businessId: 'shebuild', topic: 'Cash-flow coaching', reason: '6 weeks of negative cash flow.' },
  { businessId: 'shebuild', topic: 'Pricing review', reason: 'Margins below sector benchmark.' },
  { businessId: 'ecopack', topic: 'Growth planning', reason: 'On track for 20% YoY — ready for next stage.' },
  { businessId: 'green-harvest', topic: 'Expansion financing discussion', reason: 'Meets follow-on financing criteria.' },
  { businessId: 'solar-sisters', topic: 'Expansion financing discussion', reason: 'Highest growth trend in portfolio.' },
];
