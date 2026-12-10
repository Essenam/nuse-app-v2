import { describe, it, expect } from 'vitest';
import { unitMargin, saleMargin, bestSellers } from './stockApi';

describe('margin (marge)', () => {
  it('is selling price minus buying price', () => {
    expect(unitMargin({ price: 5000, cost_price: 4000 })).toBe(1000);
  });
  it('is unknown without a buying price', () => {
    expect(unitMargin({ price: 5000, cost_price: null })).toBeNull();
  });
  it('on a sale uses the amount received minus buying price × qty', () => {
    expect(saleMargin({ amount: 9000, qty: 2, unit_cost: 3500 })).toBe(2000);
  });
});

describe('best sellers', () => {
  it('ranks by quantity sold and sums margin only where known', () => {
    const r = bestSellers([
      { product_id: 'a', qty: 1, amount: 5000, unit_cost: 4000, on_credit: false, date: '2026-12-01' },
      { product_id: 'b', qty: 3, amount: 3000, unit_cost: null, on_credit: false, date: '2026-12-02' },
      { product_id: 'a', qty: 1, amount: 5000, unit_cost: 4000, on_credit: true, date: '2026-12-03' },
    ], 3);
    expect(r.map(x => x.product_id)).toEqual(['b', 'a']);
    expect(r[1]).toMatchObject({ qty: 2, amount: 10000, margin: 2000 });
    expect(r[0].margin).toBeNull();
  });
});
