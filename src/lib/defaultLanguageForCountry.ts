// Map an ISO country code to one of our supported app languages without any hardcoded country→language map.
// Uses Intl.Locale's likely-subtags expansion to get the most common language for that region,
// then intersects with our supported set. Falls back to 'fr' (Togo default).

// Display language is 'en' | 'fr' only. Ewe is audio-only.
export type SupportedLang = 'en' | 'fr';
const SUPPORTED: SupportedLang[] = ['en', 'fr'];

export function defaultLanguageForCountry(country?: string | null): SupportedLang {
  if (!country) return 'fr'; // Togo default
  try {
    const maximized = new Intl.Locale('und', { region: country.toUpperCase() }).maximize();
    const lang = (maximized.language || '').toLowerCase();
    if (lang === 'fr') return 'fr';
    if (lang === 'en') return 'en';
    return SUPPORTED.includes(lang as SupportedLang) ? (lang as SupportedLang) : 'fr';
  } catch {
    return 'fr';
  }
}
