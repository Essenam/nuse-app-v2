import { supabase } from '@/integrations/supabase/client';
import type { Lender, LoanApplication, LoanStatus } from '@/lib/loans';

export async function getLenders(): Promise<Lender[]> {
  // Use the safe RPC that excludes sensitive contact details (email, phone).
  const { data, error } = await supabase.rpc('get_lenders_public');
  if (error) throw error;
  return (data || []) as unknown as Lender[];
}

export async function getMyApplications(userId: string): Promise<LoanApplication[]> {
  const { data, error } = await supabase
    .from('loan_applications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as LoanApplication[];
}

export async function getAllApplications(): Promise<(LoanApplication & { lender_name?: string; user_name?: string; user_phone?: string })[]> {
  const { data, error } = await supabase
    .from('loan_applications')
    .select('*, lenders(name)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  // Best effort join with profiles
  const userIds = Array.from(new Set((data || []).map((a) => a.user_id)));
  const profilesMap: Record<string, { name: string; phone: string }> = {};
  if (userIds.length > 0) {
    const { data: profs } = await supabase.from('profiles').select('id, name, phone').in('id', userIds);
    (profs || []).forEach((p) => { profilesMap[p.id] = { name: p.name, phone: p.phone }; });
  }
  return (data || []).map((a) => ({
    ...a,
    status: a.status as LoanStatus,
    lender_name: a.lenders?.name,
    user_name: profilesMap[a.user_id]?.name,
    user_phone: profilesMap[a.user_id]?.phone,
  }));
}

export type NewApplication = {
  user_id: string;
  lender_id: string;
  loan_amount: number;
  loan_term_months: number;
  loan_purpose: string;
  loan_purpose_details: string;
  monthly_payment: number;
  total_interest: number;
  total_repayment: number;
};

export async function createApplication(app: NewApplication): Promise<string> {
  const { data, error } = await supabase
    .from('loan_applications')
    .insert({ ...app, status: 'pending', applied_at: new Date().toISOString() })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

export async function updateApplicationStatus(
  id: string,
  status: LoanStatus,
  extra: Partial<{ rejection_reason: string; expected_funding_date: string }> = {},
) {
  const patch: import('@/integrations/supabase/types').TablesUpdate<'loan_applications'> = { status, ...extra };
  if (status === 'approved') patch.approved_at = new Date().toISOString();
  if (status === 'active') patch.funded_at = new Date().toISOString();
  const { error } = await supabase.from('loan_applications').update(patch).eq('id', id);
  if (error) throw error;
}

export async function withdrawApplication(id: string) {
  const { error } = await supabase.rpc('withdraw_loan_application', {
    _application_id: id,
  });
  if (error) throw error;
}

// Payments
export async function getPayments(applicationId: string) {
  const { data, error } = await supabase
    .from('loan_payments')
    .select('*')
    .eq('loan_application_id', applicationId)
    .order('payment_number', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createSchedule(
  applicationId: string,
  userId: string,
  schedule: { paymentNumber: number; dueDate: string; amount: number }[],
) {
  if (schedule.length === 0) return;
  const rows = schedule.map(s => ({
    loan_application_id: applicationId,
    user_id: userId,
    payment_number: s.paymentNumber,
    amount: s.amount,
    due_date: s.dueDate,
    status: 'pending',
  }));
  const { error } = await supabase.from('loan_payments').insert(rows);
  if (error) throw error;
}

/** Borrower says she paid. It stays "reported" until an admin confirms it. */
export async function reportPaymentPaid(paymentId: string, method: string) {
  const today = new Date().toISOString().slice(0, 10);
  const { error } = await supabase
    .from('loan_payments')
    .update({ status: 'reported', paid_date: today, payment_method: method })
    .eq('id', paymentId);
  if (error) throw error;
}

/** Admin: payments borrowers have reported as paid, waiting for confirmation. */
export async function getReportedPayments() {
  const { data, error } = await supabase
    .from('loan_payments')
    .select('id, user_id, loan_application_id, payment_number, amount, due_date, paid_date, payment_method, loan_applications(loan_term_months, lenders(name))')
    .eq('status', 'reported')
    .order('paid_date', { ascending: true });
  if (error) throw error;
  const userIds = Array.from(new Set((data || []).map((p) => p.user_id)));
  const profilesMap: Record<string, { name: string; phone: string }> = {};
  if (userIds.length > 0) {
    const { data: profs } = await supabase.from('profiles').select('id, name, phone').in('id', userIds);
    (profs || []).forEach((p) => { profilesMap[p.id] = { name: p.name, phone: p.phone }; });
  }
  return (data || []).map((p) => ({
    ...p,
    lender_name: p.loan_applications?.lenders?.name as string | undefined,
    term_months: p.loan_applications?.loan_term_months as number | undefined,
    user_name: profilesMap[p.user_id]?.name,
    user_phone: profilesMap[p.user_id]?.phone,
  }));
}

/** Admin only (enforced in the database): confirm a reported payment. */
export async function confirmPaymentPaid(paymentId: string) {
  const { data: row, error: fetchErr } = await supabase
    .from('loan_payments').select('amount, paid_date').eq('id', paymentId).single();
  if (fetchErr) throw fetchErr;
  const { error } = await supabase
    .from('loan_payments')
    .update({
      status: 'paid',
      paid_date: row.paid_date ?? new Date().toISOString().slice(0, 10),
      paid_amount: row.amount,
    })
    .eq('id', paymentId);
  if (error) throw error;
}

// Deferments
export async function requestDeferment(args: {
  applicationId: string;
  userId: string;
  paymentNumber: number | null;
  reason: string;
  reasonDetails: string;
  months: number;
}) {
  const { error } = await supabase.from('loan_deferments').insert({
    loan_application_id: args.applicationId,
    user_id: args.userId,
    payment_number: args.paymentNumber,
    reason: args.reason,
    reason_details: args.reasonDetails,
    requested_deferment_months: args.months,
    status: 'requested',
  });
  if (error) throw error;
}

// Cached score — computed and persisted server-side via the
// `compute-nuse-score` edge function. Clients no longer write to nuse_scores
// directly (RLS blocks it) to prevent creditworthiness manipulation.
export async function recomputeNuseScore() {
  const { data, error } = await supabase.functions.invoke('compute-nuse-score');
  if (error) throw error;
  return data;
}
