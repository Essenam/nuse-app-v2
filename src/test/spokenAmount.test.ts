import { describe, it, expect } from 'vitest';
import { parseSpokenAmount } from '@/lib/spokenAmount';

describe('parseSpokenAmount', () => {
  it('reads French words', () => {
    expect(parseSpokenAmount('Dix mille francs')).toBe(10000);
    expect(parseSpokenAmount('deux mille cinq cents')).toBe(2500);
    expect(parseSpokenAmount('quatre-vingt-dix mille')).toBe(90000);
    expect(parseSpokenAmount('soixante-quinze mille francs CFA')).toBe(75000);
    expect(parseSpokenAmount('un million deux cent mille')).toBe(1200000);
    expect(parseSpokenAmount('mille francs')).toBe(1000);
  });

  it('reads digits, including grouped digits', () => {
    expect(parseSpokenAmount('5 000 CFA')).toBe(5000);
    expect(parseSpokenAmount('10.000 francs')).toBe(10000);
    expect(parseSpokenAmount('10 mille')).toBe(10000);
  });

  it('reads English words', () => {
    expect(parseSpokenAmount('ten thousand francs')).toBe(10000);
    expect(parseSpokenAmount('two hundred and fifty')).toBe(250);
  });

  it('ignores articles un/une/one before the real price', () => {
    expect(parseSpokenAmount("J'ai vendu un sac de riz à cinq mille francs")).toBe(5000);
    expect(parseSpokenAmount('une cliente a payé 2 500 CFA')).toBe(2500);
    expect(parseSpokenAmount('sold one bag for ten thousand')).toBe(10000);
  });

  it('returns null when there is no amount', () => {
    expect(parseSpokenAmount('poisson au marché')).toBeNull();
    expect(parseSpokenAmount('')).toBeNull();
  });
});
