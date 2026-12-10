import { describe, it, expect } from 'vitest';
import { withBalances, totalOwed, waNumber, type Debt } from './debtsApi';

const d = (id: string, amount: number): Debt => ({ id, user_id: 'u', customer_name: 'A', customer_phone: null, what: null, amount, date: '2026-12-10', created_at: '' });

describe('Qui me doit', () => {
  it('part payments reduce what is still owed', () => {
    const [x] = withBalances([d('1', 5000)], [{ id: 'r', debt_id: '1', amount: 2000, date: '' }]);
    expect(x.remaining).toBe(3000);
  });
  it('remaining never goes below zero', () => {
    const [x] = withBalances([d('1', 1000)], [{ id: 'r', debt_id: '1', amount: 1500, date: '' }]);
    expect(x.remaining).toBe(0);
  });
  it('total owed sums all customers', () => {
    expect(totalOwed(withBalances([d('1', 1000), d('2', 2500)], []))).toBe(3500);
  });
  it('8-digit local numbers get the Togo code', () => {
    expect(waNumber('90 47 10 67')).toBe('22890471067');
  });
});

import { suggestedSaving } from './debtsApi';
describe('evening savings offer', () => {
  it('uses the health goal amount when it fits', () => expect(suggestedSaving(5000, 500)).toBe(500));
  it('10% of what is left, rounded to 100 F', () => expect(suggestedSaving(4350, null)).toBe(400));
  it('never below 100 F or above 1,000 F', () => { expect(suggestedSaving(300, null)).toBe(100); expect(suggestedSaving(50000, null)).toBe(1000); });
  it('no offer when less than 100 F is left', () => expect(suggestedSaving(80, null)).toBe(0));
});
