import { describe, it, expect, vi } from 'vitest';
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { stockTotals, isLow } from './stockApi';

describe('stock', () => {
  it('counts items and value, missing price counts 0', () => {
    expect(stockTotals([{ quantity: 4, price: 500 }, { quantity: 2, price: null }])).toEqual({ items: 6, value: 2000 });
  });
  it('3 or fewer is low', () => { expect(isLow(3)).toBe(true); expect(isLow(4)).toBe(false); });
});
