export type Status = 'healthy' | 'monitor' | 'attention';

export type Business = {
  id: string;
  name: string;
  owner: string;
  industry: string;
  sector: string;
  location: string;
  yearsOperating: number;
  employees: number;
  womenEmployed: number;
  financingAmount: number;
  financingOutstanding: number;
  monthlyPayment: number;
  nextPaymentDays: number;
  repaymentCompliance: number; // 0-100
  healthScore: number; // 0-100
  status: Status;
  growthTrend: number; // % YoY
  lastActivityDays: number;
  monthly: { month: string; revenue: number; expenses: number; profit: number; cashflow: number }[];
  impact: {
    jobsCreated: number;
    co2AvoidedKg?: number;
    wasteDivertedKg?: number;
    householdsServed?: number;
  };
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function series(base: number, growth: number, noise: number, expRatio: number) {
  return months.map((m, i) => {
    const rev = Math.round(base * (1 + (growth / 100) * (i / 11)) + Math.sin(i) * noise);
    const exp = Math.round(rev * expRatio + Math.cos(i) * noise * 0.3);
    const profit = rev - exp;
    const cashflow = Math.round(profit * 0.85);
    return { month: m, revenue: rev, expenses: exp, profit, cashflow };
  });
}

export const BUSINESSES: Business[] = [
  {
    id: 'ecopack',
    name: 'EcoPack Solutions',
    owner: 'Ama Mensah',
    industry: 'Sustainable Packaging',
    sector: 'Circular Economy',
    location: 'Accra, Ghana',
    yearsOperating: 3,
    employees: 8,
    womenEmployed: 6,
    financingAmount: 220000,
    financingOutstanding: 142000,
    monthlyPayment: 9500,
    nextPaymentDays: 7,
    repaymentCompliance: 90,
    healthScore: 82,
    status: 'healthy',
    growthTrend: 18,
    lastActivityDays: 0,
    monthly: series(38000, 22, 1800, 0.62),
    impact: { jobsCreated: 8, wasteDivertedKg: 12400, co2AvoidedKg: 5200 },
  },
  {
    id: 'green-harvest',
    name: 'Green Harvest Farms',
    owner: 'Esi Boateng',
    industry: 'Climate-smart Agriculture',
    sector: 'Agriculture',
    location: 'Kumasi, Ghana',
    yearsOperating: 5,
    employees: 14,
    womenEmployed: 9,
    financingAmount: 320000,
    financingOutstanding: 198000,
    monthlyPayment: 13500,
    nextPaymentDays: 12,
    repaymentCompliance: 96,
    healthScore: 88,
    status: 'healthy',
    growthTrend: 24,
    lastActivityDays: 1,
    monthly: series(52000, 26, 2200, 0.58),
    impact: { jobsCreated: 14, householdsServed: 320, co2AvoidedKg: 3100 },
  },
  {
    id: 'solar-sisters',
    name: 'Solar Sisters Energy',
    owner: 'Akosua Owusu',
    industry: 'Renewable Energy',
    sector: 'Energy',
    location: 'Tamale, Ghana',
    yearsOperating: 4,
    employees: 11,
    womenEmployed: 11,
    financingAmount: 280000,
    financingOutstanding: 165000,
    monthlyPayment: 11800,
    nextPaymentDays: 18,
    repaymentCompliance: 100,
    healthScore: 91,
    status: 'healthy',
    growthTrend: 31,
    lastActivityDays: 0,
    monthly: series(46000, 30, 2000, 0.55),
    impact: { jobsCreated: 11, householdsServed: 540, co2AvoidedKg: 18900 },
  },
  {
    id: 'fresh-foods',
    name: 'Fresh Foods Processing',
    owner: 'Adwoa Asante',
    industry: 'Food Processing',
    sector: 'Agro-processing',
    location: 'Takoradi, Ghana',
    yearsOperating: 2,
    employees: 6,
    womenEmployed: 4,
    financingAmount: 150000,
    financingOutstanding: 118000,
    monthlyPayment: 6400,
    nextPaymentDays: 4,
    repaymentCompliance: 78,
    healthScore: 64,
    status: 'monitor',
    growthTrend: 8,
    lastActivityDays: 3,
    monthly: series(24000, 10, 1400, 0.7),
    impact: { jobsCreated: 6, householdsServed: 90 },
  },
  {
    id: 'shebuild',
    name: 'SheBuild Construction',
    owner: 'Yaa Darko',
    industry: 'Ecological Construction',
    sector: 'Construction',
    location: 'Cape Coast, Ghana',
    yearsOperating: 3,
    employees: 9,
    womenEmployed: 5,
    financingAmount: 260000,
    financingOutstanding: 232000,
    monthlyPayment: 11000,
    nextPaymentDays: 2,
    repaymentCompliance: 62,
    healthScore: 48,
    status: 'attention',
    growthTrend: -4,
    lastActivityDays: 9,
    monthly: series(32000, -5, 2400, 0.78),
    impact: { jobsCreated: 9, co2AvoidedKg: 2100 },
  },
];

export const getBusiness = (id: string) => BUSINESSES.find((b) => b.id === id);
