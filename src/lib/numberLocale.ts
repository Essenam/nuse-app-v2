// Amounts follow the app language, not the phone language.
// Many Togolese phones are set to English while the app is in French, which
// showed "17,500" next to French text. Calls that pass an explicit locale
// are left untouched.
import { getLanguage } from '@/lib/i18n';

const original = Number.prototype.toLocaleString;

export function installNumberLocale(): void {
  if ((Number.prototype.toLocaleString as { __nuse?: boolean }).__nuse) return;
  const patched = function (this: number, locales?: string | string[], options?: Intl.NumberFormatOptions) {
    const loc = locales ?? (getLanguage() === 'en' ? 'en-US' : 'fr-FR');
    return original.call(this, loc, options);
  };
  (patched as { __nuse?: boolean }).__nuse = true;
  Number.prototype.toLocaleString = patched;
}
