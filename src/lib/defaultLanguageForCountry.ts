// Map an ISO country code to one of our supported app languages without any hardcoded country→language map.
// Uses Intl.Locale's likely-subtags expansion to get the most common language for that region,
// then intersects with our supported set. Falls back to 'en'.

export type SupportedLang = 'en' | 'fr' | 'ee';
const SUPPORTED: SupportedLang[] = ['en', 'fr', 'ee'];

export function defaultLanguageForCountry(country?: string | null): SupportedLang {
  if (!country) return 'en';
  try {
    // @ts-expect-error: maximize() is widely supported in modern browsers
    const maximized = new Intl.Locale('und', { region: country.toUpperCase() }).maximize();
    const lang = (maximized.language || '').toLowerCase() as SupportedLang;
    if (SUPPORTED.includes(lang)) return lang;
  } catch {
    /* ignore and fall through */
  }
  return 'en';
}
