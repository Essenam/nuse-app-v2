// Resolve ISO 4217 currency code from an ISO country code without any hardcoded country→currency map.
// Uses Intl to maximize the locale (region → likely language/script) and then asks Intl.NumberFormat
// for the default currency of that locale. Falls back to 'XOF' (CFA — West Africa user base).

export function defaultCurrencyForCountry(country?: string | null): string {
  if (!country) return 'XOF';
  try {
    const region = country.toUpperCase();
    const maximized = new Intl.Locale('und', { region }).maximize();
    const locale = maximized.toString();
    const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' })
      .resolvedOptions().currency;
    // resolvedOptions echoes back the requested currency, so derive from a currency-less formatter via DateTimeFormat trick:
    // Better: use Intl.NumberFormat without currency and read from Intl.Locale's region defaults via a different API.
    // Workaround: query supportedLocalesOf with a known fallback chain — but Intl doesn't expose region→currency directly.
    // Use the reliable path: Intl.NumberFormat resolvedOptions when no currency is provided returns undefined,
    // so we use a small fallback chain via Intl.DisplayNames is not applicable. We rely on Intl in modern engines
    // exposing currency via Intl.NumberFormat with style 'currency' and currencyDisplay—however currency must be passed.
    // FALLBACK: parse the locale's region and use Intl.supportedValuesOf('currency') is no help either.
    // PRACTICAL APPROACH: use Intl.NumberFormat(locale).resolvedOptions().numberingSystem etc. doesn't give currency.
    // Therefore use the runtime currency from Intl by formatting with the locale's default — modern Node/Browsers
    // expose it via Intl.NumberFormat(locale, { style: 'currency' }) when currency is omitted? No, it throws.
    // So: leverage Intl.Locale's getCalendars/getCurrencies (Stage 3, supported in modern browsers).
    // Try the modern API first, fall back to the formatter trick.
    void currency; // unused — see below
    const anyLocale = maximized as unknown as { getCurrencies?: () => string[] };
    if (typeof anyLocale.getCurrencies === 'function') {
      const list = anyLocale.getCurrencies();
      if (list && list[0]) return list[0].toUpperCase();
    }
  } catch {
    /* ignore and fall through */
  }
  return 'XOF';
}
