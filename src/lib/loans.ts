// Loan math + types. No external dependencies.

export type LoanStatus =
  | 'draft' | 'submitted' | 'pending' | 'approved' | 'rejected'
  | 'accepted' | 'funding' | 'active' | 'completed' | 'defaulted';

export type Lender = {
  id: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  phone: string | null;
  email: string | null;
  whatsapp_number: string | null;
  min_loan_amount: number;
  max_loan_amount: number;
  interest_rate: number; // % APR
  available_terms: number[];
  approval_time_min_days: number;
  approval_time_max_days: number;
  average_rating: number;
  review_count: number;
  status: string;
};

export type LoanApplication = {
  id: string;
  user_id: string;
  lender_id: string;
  loan_amount: number;
  loan_term_months: number;
  loan_purpose: string | null;
  loan_purpose_details: string | null;
  monthly_payment: number;
  total_interest: number;
  total_repayment: number;
  status: LoanStatus;
  rejection_reason: string | null;
  applied_at: string | null;
  approved_at: string | null;
  funded_at: string | null;
  expected_funding_date: string | null;
  created_at: string;
  updated_at: string;
};

// Standard amortization. Rate is APR percent (e.g. 18 for 18%).
export function calcMonthlyPayment(principal: number, aprPercent: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = aprPercent / 100 / 12;
  if (r === 0) return principal / months;
  const m = (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  return Math.round(m);
}

export function calcLoanSummary(principal: number, aprPercent: number, months: number) {
  const monthly = calcMonthlyPayment(principal, aprPercent, months);
  const totalRepayment = monthly * months;
  const totalInterest = totalRepayment - principal;
  return { monthly, totalRepayment, totalInterest };
}

export type Affordability = 'very_affordable' | 'affordable' | 'tight' | 'risky';

export function affordabilityFromIncome(monthlyPayment: number, monthlyIncome: number): {
  pct: number;
  level: Affordability;
} {
  if (monthlyIncome <= 0) return { pct: 0, level: 'risky' };
  const pct = (monthlyPayment / monthlyIncome) * 100;
  let level: Affordability = 'very_affordable';
  if (pct >= 30) level = 'risky';
  else if (pct >= 20) level = 'tight';
  else if (pct >= 10) level = 'affordable';
  return { pct, level };
}

export function affordabilityColor(level: Affordability): string {
  switch (level) {
    case 'very_affordable': return 'text-success';
    case 'affordable': return 'text-primary';
    case 'tight': return 'text-warning';
    case 'risky': return 'text-destructive';
  }
}

// Generate a payment schedule (just dates + amount; principal/interest split is best-effort).
export function buildSchedule(
  principal: number,
  aprPercent: number,
  months: number,
  startDate: Date = new Date(),
): { paymentNumber: number; dueDate: string; amount: number }[] {
  const monthly = calcMonthlyPayment(principal, aprPercent, months);
  const out: { paymentNumber: number; dueDate: string; amount: number }[] = [];
  for (let i = 1; i <= months; i++) {
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + i);
    out.push({
      paymentNumber: i,
      dueDate: d.toISOString().slice(0, 10),
      amount: monthly,
    });
  }
  return out;
}

export function statusColor(status: LoanStatus): string {
  switch (status) {
    case 'draft': return 'bg-muted text-muted-foreground';
    case 'submitted':
    case 'pending': return 'bg-primary/10 text-primary';
    case 'approved':
    case 'accepted':
    case 'funding': return 'bg-success/10 text-success';
    case 'active': return 'bg-success/15 text-success';
    case 'rejected':
    case 'defaulted': return 'bg-destructive/10 text-destructive';
    case 'completed': return 'bg-muted text-foreground';
  }
}
