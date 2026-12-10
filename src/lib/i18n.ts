import { enCore } from "./translations/en-core";
import { enTracking } from "./translations/en-tracking";
import { enLoans } from "./translations/en-loans";
import { enLegacyLearning } from "./translations/en-legacyLearning";
import { enPartnerDemo } from "./translations/en-partnerDemo";
import { frCore } from "./translations/fr-core";
import { frTracking } from "./translations/fr-tracking";
import { frLoans } from "./translations/fr-loans";
import { frLegacyLearning } from "./translations/fr-legacyLearning";
import { frPartnerDemo } from "./translations/fr-partnerDemo";
import { frTalk } from "./translations/fr-talk";
import { enTalk } from "./translations/en-talk";
import { frProfile } from "./translations/fr-profile";
import { enProfile } from "./translations/en-profile";
import { eweCore } from "./translations/ewe-core";
import { eweTracking } from "./translations/ewe-tracking";
import { eweLoans } from "./translations/ewe-loans";
import { eweLegacyLearning } from "./translations/ewe-legacyLearning";

export const translations: Record<string, Record<string, string>> = {
  en: { ...enCore, ...enTracking, ...enLoans, ...enLegacyLearning, ...enPartnerDemo, ...enTalk, ...enProfile },
  fr: { ...frCore, ...frTracking, ...frLoans, ...frLegacyLearning, ...frPartnerDemo, ...frTalk, ...frProfile },
  ewe: { ...eweCore, ...eweTracking, ...eweLoans, ...eweLegacyLearning }
};

// 'ewe' is audio-only now; display language is 'en' | 'fr'.
// Guard: if a user had 'ewe' stored from a previous build, map it to 'fr'.
const LANG_KEY = 'nuse_lang';

export function getLanguage(): 'en' | 'fr' {
  const stored = localStorage.getItem(LANG_KEY);
  if (stored === 'en' || stored === 'fr') return stored;
  return 'fr'; // Togo default
}

export function setLanguage(lang: 'en' | 'fr'): void {
  localStorage.setItem(LANG_KEY, lang);
  document.documentElement.lang = lang;
}

if (typeof document !== 'undefined') document.documentElement.lang = getLanguage();

export function t(key: string, vars?: Record<string, string | number>): string {
  const lang = getLanguage();
  const langMap = translations[lang] ?? translations['fr'];
  const raw = langMap[key] ?? translations['en']?.[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}

export function catLabel(key: string, customLabels: Record<string, string> = {}): string {
  if (!key) return t('other');
  if (customLabels[key]) return customLabels[key];
  const direct = t(key);
  if (direct !== key) return direct;
  if (key.startsWith('biz_')) {
    const base = key.slice(4);
    const baseTranslated = t(base);
    if (baseTranslated !== base) return baseTranslated;
  }
  if (key.startsWith('custom_')) return key.slice(7).replace(/_/g, ' ');
  return key.replace(/_/g, ' ');
}
