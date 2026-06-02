// Activity feed across the portfolio. Deterministic, newest-first.
export type AlertType = 'payment' | 'lesson' | 'insight' | 'risk' | 'onboarding' | 'milestone';

export type Alert = {
  id: string;
  businessId: string;
  type: AlertType;
  text: string;
  hoursAgo: number;
  severity?: 'low' | 'medium' | 'high';
};

export const ALERTS: Alert[] = [
  { id: 'a01', businessId: 'shebuild',     type: 'risk',       text: '6 weeks of negative cash flow detected', hoursAgo: 1,  severity: 'high' },
  { id: 'a02', businessId: 'solar-sisters',type: 'payment',    text: 'Loan payment received — GHS 11,800',     hoursAgo: 3 },
  { id: 'a03', businessId: 'ecopack',      type: 'lesson',     text: 'Owner completed "Pricing fundamentals"', hoursAgo: 5 },
  { id: 'a04', businessId: 'green-harvest',type: 'insight',    text: 'Profit margin reached 32% (vs 25% benchmark)', hoursAgo: 7 },
  { id: 'a05', businessId: 'fresh-foods',  type: 'risk',       text: 'Inventory growing 1.5× faster than sales', hoursAgo: 9,  severity: 'medium' },
  { id: 'a06', businessId: 'shebuild',     type: 'risk',       text: 'Next payment due in 2 days',             hoursAgo: 14, severity: 'high' },
  { id: 'a07', businessId: 'ecopack',      type: 'payment',    text: 'Loan payment received — GHS 9,500',      hoursAgo: 18 },
  { id: 'a08', businessId: 'green-harvest',type: 'milestone',  text: 'Reached 320 households served',          hoursAgo: 22 },
  { id: 'a09', businessId: 'solar-sisters',type: 'lesson',     text: 'Team completed "Cash-flow management"',  hoursAgo: 28 },
  { id: 'a10', businessId: 'fresh-foods',  type: 'risk',       text: '3 missed daily bookkeeping entries',     hoursAgo: 30, severity: 'medium' },
  { id: 'a11', businessId: 'ecopack',      type: 'insight',    text: 'Transportation costs up 10% this month', hoursAgo: 36, severity: 'low' },
  { id: 'a12', businessId: 'green-harvest',type: 'payment',    text: 'Loan payment received — GHS 13,500',     hoursAgo: 44 },
  { id: 'a13', businessId: 'shebuild',     type: 'lesson',     text: 'Owner started "Cash-flow recovery" path',hoursAgo: 50 },
  { id: 'a14', businessId: 'solar-sisters',type: 'milestone',  text: '540 households now served with solar',   hoursAgo: 60 },
  { id: 'a15', businessId: 'ecopack',      type: 'insight',    text: 'Repeat-customer share rose to 41%',      hoursAgo: 70 },
  { id: 'a16', businessId: 'fresh-foods',  type: 'payment',    text: 'Loan payment received — GHS 6,400',      hoursAgo: 78 },
  { id: 'a17', businessId: 'green-harvest',type: 'lesson',     text: 'Owner completed "Inventory planning"',   hoursAgo: 90 },
  { id: 'a18', businessId: 'ecopack',      type: 'onboarding', text: 'New supplier added to records',          hoursAgo: 100 },
  { id: 'a19', businessId: 'shebuild',     type: 'insight',    text: 'Margins below sector benchmark',         hoursAgo: 110, severity: 'medium' },
  { id: 'a20', businessId: 'solar-sisters',type: 'milestone',  text: '18,900 kg CO₂ avoided to date',          hoursAgo: 130 },
];
