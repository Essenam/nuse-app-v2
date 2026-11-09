// Extracts an amount from a voice transcript, e.g. "Dix mille francs" → 10000,
// "5 000 CFA" → 5000, "deux mille cinq cents" → 2500, "ten thousand" → 10000.
// Returns null when no number is found.

const SMALL: Record<string, number> = {
  // French
  zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7,
  huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14,
  quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40,
  cinquante: 50, soixante: 60, octante: 80, huitante: 80, septante: 70, nonante: 90,
  // English
  one: 1, two: 2, three: 3, four: 4, five: 5, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30,
  forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const HUNDRED = new Set(['cent', 'cents', 'hundred']);
const THOUSAND = new Set(['mille', 'mil', 'milles', 'thousand']);
const MILLION = new Set(['million', 'millions']);
const FILLER = new Set(['et', 'and']);

export function parseSpokenAmount(text: string): number | null {
  if (!text) return null;
  let s = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  // Join digit groups: "5 000", "10.000", "10,000" → "5000", "10000"
  s = s.replace(/(\d)[\s\u00a0\u202f.,](?=\d{3}\b)/g, '$1');
  // "quatre-vingt(s)" → 80
  s = s.replace(/quatre[\s-]+vingts?/g, ' 80 ');
  const tokens = s.split(/[^a-z0-9]+/).filter(Boolean);

  // Collect every number phrase and keep the largest, so articles like
  // "un sac de riz à cinq mille" don't win over the real price.
  let best: number | null = null;
  let total = 0;
  let current = 0;
  let started = false;
  const flush = () => {
    if (started) {
      const v = total + current;
      if (v > 0 && (best === null || v > best)) best = v;
    }
    total = 0; current = 0; started = false;
  };

  for (const tok of tokens) {
    let small: number | undefined;
    if (/^\d+$/.test(tok)) small = Number(tok);
    else if (tok in SMALL) small = SMALL[tok];

    if (small !== undefined) {
      current += small;
      started = true;
    } else if (HUNDRED.has(tok)) {
      current = (current || 1) * 100;
      started = true;
    } else if (THOUSAND.has(tok)) {
      total += (current || 1) * 1000;
      current = 0;
      started = true;
    } else if (MILLION.has(tok)) {
      total += (current || 1) * 1_000_000;
      current = 0;
      started = true;
    } else if (FILLER.has(tok) && started) {
      continue;
    } else if (started) {
      flush();
    }
  }
  flush();
  return best;
}
