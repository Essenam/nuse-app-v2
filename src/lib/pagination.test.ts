import { describe, expect, it } from 'vitest';
import { countEntries, readAllPages } from './pagination';
import { computeNuseScore } from './nuseScore';
import { computeBadges } from './gamification';

describe('complete exports', () => {
  it('collects every page, including entries beyond the first 900', async () => {
    const rows = Array.from({ length: 1805 }, (_, id) => ({ id }));
    expect(await readAllPages(async (from, to) => ({ data: rows.slice(from, to + 1), error: null }))).toEqual(rows);
  });
  it('rejects an export when a later page fails instead of returning partial success', async () => {
    const error = new Error('second page failed');
    await expect(readAllPages(async from => ({ data: from ? null : Array(900).fill(1), error: from ? error : null }))).rejects.toBe(error);
  });
});

describe('daily summaries preserve transaction rules', () => {
  const full = Array.from({ length: 12 }, () => ({ type: 'income', amount: 500, date: '2026-12-10' }));
  const compact = [{ type: 'income', amount: 6000, date: '2026-12-10', entry_count: 12 }];
  it('counts twelve original entries rather than one summary row', () => expect(countEntries(compact)).toBe(12));
  it('keeps the score, activity count, and money figures identical', () => expect(computeNuseScore(compact)).toEqual(computeNuseScore(full)));
  it('keeps badges identical after grouping transactions', () => expect(computeBadges(compact, [])).toEqual(computeBadges(full, [])));
});