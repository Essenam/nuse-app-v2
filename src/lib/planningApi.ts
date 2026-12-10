import { supabase } from '@/integrations/supabase/client';
import { saveFinancialWrite } from './financialWrites';

const db = supabase;

export type MyLoan = {
  id: string; user_id: string; lender_name: string; amount: number;
  monthly_payment: number | null; next_due_date: string | null;
  frequency: 'daily' | 'weekly' | 'monthly'; reminder_offset_days: number | null;
  status: 'active' | 'closed'; term_months: number | null; created_at: string;
};
export type SavingsGoal = {
  id: string; user_id: string; goal_type: string; name: string; target_amount: number;
  rhythm: 'daily' | 'weekly' | 'monthly'; rhythm_amount: number | null;
  reminder_enabled: boolean; next_reminder_date: string | null; archived: boolean;
};
export type Contribution = { id: string; goal_id: string; amount: number; date: string };
export type Insurance = {
  id: string; user_id: string; insurer: string; policy_number: string | null;
  renewal_date: string | null; next_payment_date: string | null; payment_amount: number | null;
  reminder_enabled: boolean;
};
export type LoanRequestStatus = {
  registered_at: string | null; waiting_days: number; eligible_from: string | null;
  waiting_done: boolean; partner_confirmed: boolean; partner_name: string | null;
};

const ok = <T,>(r: { data: T; error: unknown }) => { if (r.error) throw r.error; return r.data; };

// ── Loans ──
export const listMyLoans = async (uid: string): Promise<MyLoan[]> =>
  (ok(await db.from('self_declared_loans').select('*').eq('user_id', uid).order('created_at', { ascending: false })) ?? []) as MyLoan[];
export const saveMyLoan = async (row: Partial<MyLoan> & { user_id: string }) => {
  if (row.id) return ok(await db.from('self_declared_loans').update(row).eq('id', row.id));
  if (!row.lender_name) throw new Error('Lender name required');
  return ok(await db.from('self_declared_loans').insert({ ...row, lender_name: row.lender_name }));
};
export const deleteMyLoan = async (id: string) => ok(await db.from('self_declared_loans').delete().eq('id', id));
export const getLoanRequestStatus = async (uid: string): Promise<LoanRequestStatus> =>
  ok(await db.rpc('loan_request_status', { _user_id: uid })) as unknown as LoanRequestStatus;

// ── Savings goals ──
export const listGoals = async (uid: string): Promise<SavingsGoal[]> =>
  (ok(await db.from('savings_goals').select('*').eq('user_id', uid).eq('archived', false).order('created_at')) ?? []) as SavingsGoal[];
export const saveGoal = async (row: Partial<SavingsGoal> & { user_id: string }) => {
  if (row.id) return ok(await db.from('savings_goals').update(row).eq('id', row.id));
  if (!row.name) throw new Error('Goal name required');
  return ok(await db.from('savings_goals').insert({ ...row, name: row.name }));
};
export const archiveGoal = async (id: string) => ok(await db.from('savings_goals').update({ archived: true }).eq('id', id));
export const listContributions = async (uid: string): Promise<Contribution[]> =>
  ok(await db.from('savings_contributions').select('id,goal_id,amount,date').eq('user_id', uid)) ?? [];

export async function addContribution(uid: string, goal: SavingsGoal, amount: number, alsoRecord: boolean, label: string) {
  return saveFinancialWrite({ operationId: crypto.randomUUID(), kind: 'contribution', payload: {
    goalId: goal.id, amount, alsoRecord, description: label, date: todayISO(),
  } });
}

// ── Insurance ──
export const listInsurance = async (uid: string): Promise<Insurance[]> =>
  ok(await db.from('insurance_records').select('*').eq('user_id', uid).order('created_at')) ?? [];
export const saveInsurance = async (row: Partial<Insurance> & { user_id: string }) => {
  if (row.id) return ok(await db.from('insurance_records').update(row).eq('id', row.id));
  if (!row.insurer) throw new Error('Insurer required');
  return ok(await db.from('insurance_records').insert({ ...row, insurer: row.insurer }));
};
export const deleteInsurance = async (id: string) => ok(await db.from('insurance_records').delete().eq('id', id));

// ── Dates & reminders (pure, tested) ──
export function todayISO(d = new Date()): string {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}
export function advance(iso: string, freq: 'daily' | 'weekly' | 'monthly'): string {
  const d = new Date(iso + 'T12:00:00');
  if (freq === 'daily') d.setDate(d.getDate() + 1);
  else if (freq === 'weekly') d.setDate(d.getDate() + 7);
  else d.setMonth(d.getMonth() + 1);
  return todayISO(d);
}
export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((new Date(toISO + 'T12:00:00').getTime() - new Date(fromISO + 'T12:00:00').getTime()) / 86400000);
}

export type Reminder =
  | { id: string; kind: 'loan'; date: string; days: number; data: MyLoan }
  | { id: string; kind: 'goal'; date: string; days: number; data: SavingsGoal }
  | { id: string; kind: 'insurance'; date: string; days: number; data: Insurance; what: 'renewal' | 'payment' };

/** Items whose reminder window has opened (and overdue loan repayments). */
export function dueReminders(today: string, loans: MyLoan[], goals: SavingsGoal[], ins: Insurance[]): Reminder[] {
  const out: Reminder[] = [];
  for (const l of loans) {
    if (l.status !== 'active' || !l.next_due_date || l.reminder_offset_days == null) continue;
    const days = daysBetween(today, l.next_due_date);
    if (days <= l.reminder_offset_days) out.push({ id: `l-${l.id}`, kind: 'loan', date: l.next_due_date, days, data: l });
  }
  for (const g of goals) {
    if (!g.reminder_enabled || !g.next_reminder_date) continue;
    const days = daysBetween(today, g.next_reminder_date);
    if (days <= 0) out.push({ id: `g-${g.id}`, kind: 'goal', date: g.next_reminder_date, days, data: g });
  }
  for (const i of ins) {
    if (!i.reminder_enabled) continue;
    for (const [what, date] of [['renewal', i.renewal_date], ['payment', i.next_payment_date]] as const) {
      if (!date) continue;
      const days = daysBetween(today, date);
      if (days >= 0 && days <= 7) out.push({ id: `i-${i.id}-${what}`, kind: 'insurance', date, days, data: i, what });
    }
  }
  return out.sort((a, b) => a.days - b.days);
}

/** Loan-request gate shown to the user; the database enforces the same rule. */
export function canSubmitLoanRequest(s: LoanRequestStatus | undefined): boolean {
  return !!s && s.waiting_done && s.partner_confirmed;
}
