// Static, illustrative data for the MFI partner sales demo.
// All numbers are fake — used to show capabilities to prospective MFI partners.
// Labels are translation keys (resolved with t()) so the demo is bilingual EN/FR.

export interface DemoClient {
  id: string;
  name: string;
  businessKey: string; // i18n key like 'pd_business_commerce'
  neighborhoodKey: string; // i18n key like 'pd_neighborhood_lome'
  daysTracked: number;
  monthlyRevenue: number; // CFA
  revenueLiftPct: number; // % lift since joining NUSE
  lessonsCompleted: number;
  nuseScore: number;
  loanStatus: 'active' | 'eligible' | 'building'; // pd_impact_loan_*
}

export const demoClients: DemoClient[] = [
  { id: 'c1', name: 'Akossiwa M.', businessKey: 'pd_business_commerce',     neighborhoodKey: 'pd_neighborhood_lome',   daysTracked: 142, monthlyRevenue: 285000, revenueLiftPct: 22, lessonsCompleted: 6, nuseScore: 720, loanStatus: 'active' },
  { id: 'c2', name: 'Adzo K.',     businessKey: 'pd_business_food',         neighborhoodKey: 'pd_neighborhood_agoe',   daysTracked: 118, monthlyRevenue: 195000, revenueLiftPct: 18, lessonsCompleted: 5, nuseScore: 685, loanStatus: 'eligible' },
  { id: 'c3', name: 'Mawunyo D.',  businessKey: 'pd_business_tailoring',    neighborhoodKey: 'pd_neighborhood_lome',   daysTracked: 96,  monthlyRevenue: 165000, revenueLiftPct: 14, lessonsCompleted: 4, nuseScore: 640, loanStatus: 'eligible' },
  { id: 'c4', name: 'Esi A.',      businessKey: 'pd_business_beauty',       neighborhoodKey: 'pd_neighborhood_kara',   daysTracked: 87,  monthlyRevenue: 220000, revenueLiftPct: 25, lessonsCompleted: 6, nuseScore: 705, loanStatus: 'active' },
  { id: 'c5', name: 'Yawa T.',     businessKey: 'pd_business_mobile_money', neighborhoodKey: 'pd_neighborhood_sokode', daysTracked: 64,  monthlyRevenue: 135000, revenueLiftPct: 9,  lessonsCompleted: 3, nuseScore: 590, loanStatus: 'building' },
  { id: 'c6', name: 'Komla F.',    businessKey: 'pd_business_commerce',     neighborhoodKey: 'pd_neighborhood_agoe',   daysTracked: 54,  monthlyRevenue: 110000, revenueLiftPct: 7,  lessonsCompleted: 2, nuseScore: 555, loanStatus: 'building' },
];

// Pre-qualified borrowers NOT yet linked to any MFI — the "pipeline" pitch.
export interface ReadyBorrower {
  id: string;
  name: string;
  businessKey: string;
  neighborhoodKey: string;
  nuseScore: number;
  daysTracked: number;
}

export const readyBorrowers: ReadyBorrower[] = [
  { id: 'r1', name: 'Afiwa S.',  businessKey: 'pd_business_commerce',     neighborhoodKey: 'pd_neighborhood_lome',   nuseScore: 712, daysTracked: 124 },
  { id: 'r2', name: 'Délali H.', businessKey: 'pd_business_food',         neighborhoodKey: 'pd_neighborhood_agoe',   nuseScore: 680, daysTracked: 108 },
  { id: 'r3', name: 'Sika P.',   businessKey: 'pd_business_tailoring',    neighborhoodKey: 'pd_neighborhood_kara',   nuseScore: 695, daysTracked: 116 },
  { id: 'r4', name: 'Edem N.',   businessKey: 'pd_business_beauty',       neighborhoodKey: 'pd_neighborhood_lome',   nuseScore: 660, daysTracked: 95 },
  { id: 'r5', name: 'Tété W.',   businessKey: 'pd_business_mobile_money', neighborhoodKey: 'pd_neighborhood_sokode', nuseScore: 650, daysTracked: 92 },
  { id: 'r6', name: 'Akouvi B.', businessKey: 'pd_business_commerce',     neighborhoodKey: 'pd_neighborhood_agoe',   nuseScore: 705, daysTracked: 121 },
];

export const demoStats = {
  clientsTracking: demoClients.length,
  txLogged30d: 1284,
  avgDaysVerified: Math.round(demoClients.reduce((s, c) => s + c.daysTracked, 0) / demoClients.length),
  lessonsThisMonth: 312,
  activeLearners: 38,
  avgScore: Math.round(demoClients.reduce((s, c) => s + c.nuseScore, 0) / demoClients.length),
  activeLoans: demoClients.filter((c) => c.loanStatus === 'active').length,
  onTimeRate: 96,
  avgRevenueLift: 18,
  positiveCashflowPct: 84,
  womenLed: demoClients.length,
};

// 90-day cash-flow series for a client (deterministic based on id seed).
export function generateCashflow(client: DemoClient): { day: number; income: number; expense: number }[] {
  const days = 90;
  const seed = client.id.charCodeAt(1) || 1;
  const series: { day: number; income: number; expense: number }[] = [];
  for (let i = 0; i < days; i++) {
    const wobble = Math.sin((i + seed) * 0.4) * 0.25 + 1;
    const trend = 0.85 + (i / days) * 0.3; // grows over time = NUSE effect
    const baseIncome = client.monthlyRevenue / 30;
    const income = Math.round(baseIncome * wobble * trend);
    const expense = Math.round(income * (0.55 + Math.cos((i + seed) * 0.3) * 0.08));
    series.push({ day: i + 1, income, expense });
  }
  return series;
}
