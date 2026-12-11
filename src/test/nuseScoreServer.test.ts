// Audit M3: the server score must use every transaction, not the first 1,000.
import { describe, expect, it } from 'vitest';
import { readAllPages } from '../../supabase/functions/_shared/pages';
import { compute, type Tx } from '../../supabase/functions/compute-nuse-score/score';
import { computeNuseScore } from '@/lib/nuseScore';

// 2,500 entries over ~14 months: a steady first year, then much bigger sales.
function history(): Tx[] {
  const rows: Tx[] = [];
  const start = new Date('2025-10-01T00:00:00Z').getTime();
  for (let i = 0; i < 2500; i++) {
    const date = new Date(start + Math.floor(i / 6) * 86400000).toISOString().slice(0, 10);
    const late = i >= 1000;
    rows.push(i % 3 === 2
      ? { type: 'expense', amount: late ? 4000 : 2500, date }
      : { type: 'income', amount: late ? 12000 : 3000, date });
  }
  return rows;
}

// Mimics the API: rows in order, never more than 1,000 per request.
const api = (rows: Tx[]) => async (from: number, to: number) =>
  ({ data: rows.slice(from, Math.min(to, from + 999) + 1), error: null });

describe('server score reads every page', () => {
  it('collects all 2,500 rows in three requests', async () => {
    const rows = history();
    let calls = 0;
    const all = await readAllPages(async (f, t) => { calls++; return api(rows)(f, t); });
    expect(all).toEqual(rows);
    expect(calls).toBe(3);
  });

  it('stops after one request for a small history', async () => {
    let calls = 0;
    await readAllPages(async (f, t) => { calls++; return api(history().slice(0, 40))(f, t); });
    expect(calls).toBe(1);
  });

  it('fails instead of scoring a partial history when a later page fails', async () => {
    const boom = new Error('page 2 failed');
    await expect(readAllPages(async from => (from ? { data: null, error: boom } : api(history())(0, 999)))).rejects.toBe(boom);
  });

  it('gives a different score than the old 1,000-row read, and the full one is used', async () => {
    const rows = history();
    const old = compute(rows.slice(0, 1000));
    const full = compute(await readAllPages(api(rows)));
    expect(full).toEqual(compute(rows));
    expect(full.avgMonthlyIncome).toBeGreaterThan(old.avgMonthlyIncome);
    expect(full.daysTracked).toBeGreaterThan(old.daysTracked);
  });

  it('server and app agree on the score for the same history', () => {
    const rows = history();
    const s = compute(rows), c = computeNuseScore(rows);
    expect({ score: s.score, tier: s.tier, days: s.daysTracked }).toEqual({ score: c.score, tier: c.tier, days: c.daysTracked });
  });
});
