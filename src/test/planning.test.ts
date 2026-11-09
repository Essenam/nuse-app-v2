import { describe, it, expect } from 'vitest';
import { dueReminders, canSubmitLoanRequest, advance, type MyLoan } from '@/lib/planningApi';

const loan = (o: Partial<MyLoan>): MyLoan => ({
  id: '1', user_id: 'u', lender_name: 'IMF', amount: 100000, monthly_payment: 10000,
  next_due_date: '2026-11-10', frequency: 'monthly', reminder_offset_days: 1, status: 'active',
  term_months: null, created_at: '', ...o,
});

describe('loan request rule', () => {
  const base = { registered_at: '', waiting_days: 90, eligible_from: '', partner_name: null };
  it('blocks before 90 days even with a partner', () => {
    expect(canSubmitLoanRequest({ ...base, waiting_done: false, partner_confirmed: true })).toBe(false);
  });
  it('blocks after 90 days with no confirmed partner', () => {
    expect(canSubmitLoanRequest({ ...base, waiting_done: true, partner_confirmed: false })).toBe(false);
  });
  it('allows after 90 days with a confirmed partner', () => {
    expect(canSubmitLoanRequest({ ...base, waiting_done: true, partner_confirmed: true })).toBe(true);
  });
});

describe('repayment reminders', () => {
  it('"the day before" shows one day ahead, not two', () => {
    expect(dueReminders('2026-11-09', [loan({})], [], [])).toHaveLength(1);
    expect(dueReminders('2026-11-08', [loan({})], [], [])).toHaveLength(0);
  });
  it('no reminder or closed loan shows nothing', () => {
    expect(dueReminders('2026-11-10', [loan({ reminder_offset_days: null })], [], [])).toHaveLength(0);
    expect(dueReminders('2026-11-10', [loan({ status: 'closed' })], [], [])).toHaveLength(0);
  });
  it('monthly repayment moves one month ahead', () => {
    expect(advance('2026-11-10', 'monthly')).toBe('2026-12-10');
    expect(advance('2026-11-10', 'weekly')).toBe('2026-11-17');
  });
});
