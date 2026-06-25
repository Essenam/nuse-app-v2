// Hardcoded fake personas shown in the investor demo. None of this data ever touches the real
// database — it's purely in-memory so investors browsing /demo/:code can never accidentally see
// or affect a real user's records.
//
// To add a 4th persona later: append to PERSONAS, add the id to the union type, and update the
// CHECK constraint in the demo_codes table migration.

export type PersonaId = 'aicha' | 'fatou' | 'mariam';

export interface DemoTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number; // CFA
  category: string;
  description: string;
  daysAgo: number; // resolved to a real date at render time
}

export interface DemoLoanPayment {
  payment_number: number;
  amount: number;
  due_date_days_from_now: number; // negative = past, positive = future
  status: 'paid' | 'pending' | 'overdue';
}

export interface DemoLoan {
  lender_name: string;
  loan_amount: number;
  loan_term_months: number;
  monthly_payment: number;
  interest_rate: number;
  status: 'active' | 'pending' | 'rejected';
  applied_days_ago: number;
  payments: DemoLoanPayment[];
}

export interface DemoPersona {
  id: PersonaId;
  name: string;
  business: string;
  city: string;
  flag: string;
  avatar: string; // emoji
  language: 'fr' | 'en' | 'ee';
  currency: string; // ISO 4217 — derived from persona's country
  daysTracked: number;
  nuseScore: number;
  nuseTier: 'learning' | 'building' | 'ready' | 'strong';
  recommendedMin: number;
  recommendedMax: number;
  transactions: DemoTransaction[];
  loans: DemoLoan[];
  story: string; // one-liner shown on persona switcher for investor context
}

// Helpers to generate realistic-looking transaction streams without writing 200 hand-crafted entries.
function genStream(
  days: number,
  dailyIncome: { min: number; max: number; categories: string[]; descriptions: string[] },
  dailyExpense: { min: number; max: number; categories: string[]; descriptions: string[] },
  seed: number,
): DemoTransaction[] {
  // Tiny seeded PRNG so personas are stable across reloads
  let s = seed;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const rng = (min: number, max: number) =>
    Math.round((min + rand() * (max - min)) / 100) * 100;

  const out: DemoTransaction[] = [];
  let id = 1;
  for (let d = 0; d < days; d++) {
    // 1-3 income entries per day, 1-2 expense entries
    const incomeCount = 1 + Math.floor(rand() * 3);
    const expenseCount = 1 + Math.floor(rand() * 2);
    for (let i = 0; i < incomeCount; i++) {
      out.push({
        id: `tx-${id++}`,
        type: 'income',
        amount: rng(dailyIncome.min, dailyIncome.max),
        category: pick(dailyIncome.categories),
        description: pick(dailyIncome.descriptions),
        daysAgo: d,
      });
    }
    for (let i = 0; i < expenseCount; i++) {
      out.push({
        id: `tx-${id++}`,
        type: 'expense',
        amount: rng(dailyExpense.min, dailyExpense.max),
        category: pick(dailyExpense.categories),
        description: pick(dailyExpense.descriptions),
        daysAgo: d,
      });
    }
  }
  return out;
}

const AICHA: DemoPersona = {
  id: 'aicha',
  name: 'Aïcha Kodjovi',
  business: 'Pagne & wax fabric stall',
  city: 'Lomé, Togo',
  flag: '🇹🇬',
  avatar: '🧕🏾',
  language: 'fr',
  currency: 'XOF',
  daysTracked: 60,
  nuseScore: 680,
  nuseTier: 'ready',
  recommendedMin: 50_000,
  recommendedMax: 250_000,
  story: 'First-time borrower, ready to apply for working capital',
  transactions: genStream(
    60,
    {
      min: 3500,
      max: 18000,
      categories: ['sales', 'sales', 'sales', 'other'],
      descriptions: ['Vente pagne wax', 'Vente tissu basin', 'Cliente régulière', 'Vente coupon', 'Vente foulard'],
    },
    {
      min: 800,
      max: 6000,
      categories: ['supplies', 'transport', 'food', 'rent'],
      descriptions: ['Achat stock Lomé-Cotonou', 'Taxi marché', 'Repas midi', 'Loyer stand', 'Sachet'],
    },
    42,
  ),
  loans: [],
};

const FATOU: DemoPersona = {
  id: 'fatou',
  name: 'Fatou Diallo',
  business: 'Food stall — riz au gras & poisson',
  city: 'Cotonou, Benin',
  flag: '🇧🇯',
  avatar: '👩🏾‍🍳',
  language: 'fr',
  currency: 'XOF',
  daysTracked: 95,
  nuseScore: 740,
  nuseTier: 'strong',
  recommendedMin: 150_000,
  recommendedMax: 600_000,
  story: 'Repeat borrower with active loan, 3 of 6 payments made on time',
  transactions: genStream(
    95,
    {
      min: 5000,
      max: 25000,
      categories: ['sales', 'sales', 'sales'],
      descriptions: ['Plats vendus midi', 'Service du soir', 'Commande bureau', 'Plat à emporter'],
    },
    {
      min: 1500,
      max: 9000,
      categories: ['supplies', 'transport', 'rent', 'other'],
      descriptions: ['Marché Dantokpa', 'Riz et huile', 'Charbon', 'Gaz', 'Loyer cuisine'],
    },
    77,
  ),
  loans: [
    {
      lender_name: 'COFINA Microfinance',
      loan_amount: 400_000,
      loan_term_months: 6,
      monthly_payment: 73_500,
      interest_rate: 12,
      status: 'active',
      applied_days_ago: 95,
      payments: [
        { payment_number: 1, amount: 73_500, due_date_days_from_now: -65, status: 'paid' },
        { payment_number: 2, amount: 73_500, due_date_days_from_now: -35, status: 'paid' },
        { payment_number: 3, amount: 73_500, due_date_days_from_now: -5, status: 'paid' },
        { payment_number: 4, amount: 73_500, due_date_days_from_now: 25, status: 'pending' },
        { payment_number: 5, amount: 73_500, due_date_days_from_now: 55, status: 'pending' },
        { payment_number: 6, amount: 73_500, due_date_days_from_now: 85, status: 'pending' },
      ],
    },
  ],
};

const MARIAM: DemoPersona = {
  id: 'mariam',
  name: 'Mariam Asante',
  business: 'Hairdresser — tresses & extensions',
  city: 'Accra, Ghana',
  flag: '🇬🇭',
  avatar: '💇🏾‍♀️',
  language: 'en',
  currency: 'GHS',
  daysTracked: 28,
  nuseScore: 580,
  nuseTier: 'building',
  recommendedMin: 0,
  recommendedMax: 0,
  story: 'New user still building eligibility — gated from loans for ~60 more days',
  transactions: genStream(
    28,
    {
      min: 2500,
      max: 15000,
      categories: ['sales', 'sales', 'other'],
      descriptions: ['Braiding service', 'Hair wash', 'Extensions install', 'Wig styling'],
    },
    {
      min: 600,
      max: 4500,
      categories: ['supplies', 'transport', 'rent'],
      descriptions: ['Hair extensions', 'Trotro to market', 'Shampoo', 'Salon rent'],
    },
    13,
  ),
  loans: [],
};

export const PERSONAS: Record<PersonaId, DemoPersona> = {
  aicha: AICHA,
  fatou: FATOU,
  mariam: MARIAM,
};

export const PERSONA_LIST: DemoPersona[] = [AICHA, FATOU, MARIAM];

export function getPersona(id: string): DemoPersona | null {
  return (PERSONAS as Record<string, DemoPersona>)[id] ?? null;
}

// Resolve daysAgo offsets into ISO dates (relative to "now") so charts and date labels work.
export function resolvedTransactions(p: DemoPersona) {
  const now = new Date();
  return p.transactions.map((tx) => {
    const d = new Date(now);
    d.setDate(now.getDate() - tx.daysAgo);
    return { ...tx, date: d.toISOString().slice(0, 10) };
  });
}
