// Resolve ISO 4217 currency code from an ISO country code.
//
// Primary path: Intl.Locale.prototype.getCurrencies() (Stage 3, supported in modern Chrome/Safari/Node 22+).
// Fallback: small map covering our West-African user base + a few common ones, so older browsers still work.
// Final fallback: 'XOF' (CFA franc) — matches our current user base.

const REGION_FALLBACK: Record<string, string> = {
  // West Africa CFA (XOF)
  BJ: 'XOF', BF: 'XOF', CI: 'XOF', GW: 'XOF', ML: 'XOF', NE: 'XOF', SN: 'XOF', TG: 'XOF',
  // Central Africa CFA (XAF)
  CM: 'XAF', CF: 'XAF', TD: 'XAF', CG: 'XAF', GQ: 'XAF', GA: 'XAF',
  // Other African
  GH: 'GHS', NG: 'NGN', KE: 'KES', ZA: 'ZAR', EG: 'EGP', MA: 'MAD', TN: 'TND', DZ: 'DZD',
  ET: 'ETB', UG: 'UGX', TZ: 'TZS', RW: 'RWF', SL: 'SLE', LR: 'LRD', GM: 'GMD', GN: 'GNF',
  CV: 'CVE', MR: 'MRU', AO: 'AOA', MZ: 'MZN', ZM: 'ZMW', ZW: 'ZWL',
  // Common others
  US: 'USD', CA: 'CAD', GB: 'GBP', FR: 'EUR', DE: 'EUR', ES: 'EUR', IT: 'EUR', PT: 'EUR',
  BE: 'EUR', NL: 'EUR', IE: 'EUR', CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK',
  CN: 'CNY', JP: 'JPY', IN: 'INR', BR: 'BRL', MX: 'MXN', AU: 'AUD', NZ: 'NZD',
  AE: 'AED', SA: 'SAR', TR: 'TRY',
};

export function defaultCurrencyForCountry(country?: string | null): string {
  if (!country) return 'XOF';
  const region = country.toUpperCase();

  // Modern browsers: ask Intl directly (no hardcoded map needed).
  try {
    const locale = new Intl.Locale('und', { region }).maximize() as Intl.Locale & {
      getCurrencies?: () => string[];
    };
    if (typeof locale.getCurrencies === 'function') {
      const [first] = locale.getCurrencies();
      if (first) return first.toUpperCase();
    }
  } catch {
    /* fall through */
  }

  return REGION_FALLBACK[region] ?? 'XOF';
}
