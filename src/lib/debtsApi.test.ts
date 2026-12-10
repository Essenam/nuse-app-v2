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
