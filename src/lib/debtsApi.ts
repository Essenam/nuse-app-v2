// "Qui me doit": credit sales and the part payments received on them.
// A credit sale is NOT money in yet; each repayment is saved as a sale
// (income) on the day the money is actually received.
import { supabase } from '@/integrations/supabase/client';
import { saveTransaction } from '@/lib/api';

export type Debt = {
  id: string; user_id: string; customer_name: string; customer_phone: string | null;
  what: string | null; amount: number; date: string; created_at: string;
};
export type Repayment = { id: string; debt_id: string; amount: number; date: string };
export type DebtWithBalance = Debt & { repaid: number; remaining: number; repayments: Repayment[] };

export function withBalances(debts: Debt[], reps: Repayment[]): DebtWithBalance[] {
  return debts.map(d => {
    const mine = reps.filter(r => r.debt_id === d.id);
    const repaid = mine.reduce((s, r) => s + Number(r.amount), 0);
    return { ...d, amount: Number(d.amount), repaid, remaining: Math.max(0, Number(d.amount) - repaid), repayments: mine };
  });
}

export function totalOwed(list: DebtWithBalance[]): number {
  return list.reduce((s, d) => s + d.remaining, 0);
}

// Local numbers (8 digits) are treated as Togo numbers for WhatsApp.
export function waNumber(phone: string | null): string {
  const d = (phone || '').replace(/\D/g, '');
  return d.length === 8 ? `228${d}` : d;
}

export async function listDebts(userId: string): Promise<DebtWithBalance[]> {
  const [{ data: debts, error: e1 }, { data: reps, error: e2 }] = await Promise.all([
    supabase.from('customer_debts').select('*').eq('user_id', userId).order('date', { ascending: false }),
    supabase.from('debt_repayments').select('id, debt_id, amount, date').eq('user_id', userId),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  return withBalances((debts ?? []) as Debt[], (reps ?? []) as Repayment[]);
}

export async function addDebt(d: { user_id: string; customer_name: string; customer_phone?: string; what?: string; amount: number }) {
  const { error } = await supabase.from('customer_debts').insert({
    user_id: d.user_id,
    customer_name: d.customer_name.trim().slice(0, 80),
    customer_phone: d.customer_phone?.trim() || null,
    what: d.what?.trim() || null,
    amount: d.amount,
  });
  if (error) throw error;
}

export async function deleteDebt(id: string) {
  const { error } = await supabase.from('customer_debts').delete().eq('id', id);
  if (error) throw error;
}

export async function addRepayment(userId: string, debt: DebtWithBalance, amount: number, label: string) {
  const amt = Math.min(amount, debt.remaining);
  if (!(amt > 0)) return;
  const today = new Date().toISOString().slice(0, 10);
  const txId = crypto.randomUUID();
  const { error } = await supabase.from('debt_repayments').insert({
    debt_id: debt.id, user_id: userId, amount: amt, date: today, transaction_id: txId,
  });
  if (error) throw error;
  await saveTransaction({
    id: txId, user_id: userId, type: 'income', amount: amt, category: 'sales', date: today,
    description: `${label} · ${debt.customer_name}`,
  });
}

// Evening savings offer: the health goal's own amount when it fits,
// otherwise 10% of what's left, rounded down to 100 F, between 100 and 1,000 F.
export function suggestedSaving(left: number, goalAmount?: number | null): number {
  if (left < 100) return 0;
  if (goalAmount && goalAmount > 0 && goalAmount <= left) return goalAmount;
  const tenth = Math.floor((left * 0.1) / 100) * 100;
  return Math.min(1000, Math.max(100, tenth), left);
}
