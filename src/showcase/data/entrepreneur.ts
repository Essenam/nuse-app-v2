export const ENTREPRENEUR = {
  name: 'Ama Mensah',
  businessId: 'ecopack',
  business: 'EcoPack Solutions',
  location: 'Accra, Ghana',
  industry: 'Sustainable Packaging',
  todaySales: 1240,
  monthlyRevenue: 46800,
  monthlyExpenses: 28900,
  monthlyProfit: 17900,
  cashPosition: 32450,
  cashFlowStatus: 'Healthy' as 'Healthy' | 'Tight' | 'Critical',
  healthScore: 82,
  financingBalance: 142000,
  financingOriginal: 220000,
  nextPaymentAmount: 9500,
  nextPaymentDays: 7,
  growthTrend: 12, // % vs prev month
};

export const AI_HOME_MESSAGES = [
  'Your sales increased 12% this month — your best month so far.',
  'Profit margin improved by 3 points compared to last month.',
  'Cash flow remains healthy. You can cover the next 6 weeks comfortably.',
  'You are on track to achieve your quarterly growth goal.',
];

export const GOALS = [
  { id: 'g1', title: 'Hire one new employee', target: 18000, current: 11200, type: 'Business' },
  { id: 'g2', title: 'Purchase sealing machine', target: 24000, current: 19500, type: 'Equipment' },
  { id: 'g3', title: 'Open a second location', target: 80000, current: 22000, type: 'Expansion' },
  { id: 'g4', title: 'Grow revenue +20% this quarter', target: 20, current: 12, type: 'Growth' },
];

export const SHARED_WITH_PARTNER = [
  { label: 'Revenue trends', detail: 'Monthly totals — no individual customer data' },
  { label: 'Expense trends', detail: 'Category-level summaries' },
  { label: 'Repayment status', detail: 'On-time payment record' },
  { label: 'Business growth indicators', detail: 'Health score, growth trend' },
  { label: 'Impact metrics', detail: 'Jobs supported, environmental impact' },
];
