// Lightweight i18n for the showcase. EN + FR via a tr(en, fr) helper.
// Language is persisted in localStorage and shared via React context.

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Languages } from 'lucide-react';

export type ShowcaseLang = 'en' | 'fr';

type Ctx = {
  lang: ShowcaseLang;
  setLang: (l: ShowcaseLang) => void;
  tr: (en: string, fr: string) => string;
  pick: <T>(en: T, fr: T) => T;
};

const STORAGE_KEY = 'nuse_showcase_lang';

const ShowcaseLangContext = createContext<Ctx>({
  lang: 'en',
  setLang: () => {},
  tr: (en) => en,
  pick: (en) => en,
});

export function ShowcaseLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<ShowcaseLang>(() => {
    if (typeof window === 'undefined') return 'en';
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'fr' || stored === 'en' ? stored : 'en';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') localStorage.setItem(STORAGE_KEY, lang);
  }, [lang]);

  const setLang = (l: ShowcaseLang) => setLangState(l);
  const tr = (en: string, fr: string) => (lang === 'fr' ? fr : en);
  const pick = <T,>(en: T, fr: T) => (lang === 'fr' ? fr : en);

  return (
    <ShowcaseLangContext.Provider value={{ lang, setLang, tr, pick }}>
      {children}
    </ShowcaseLangContext.Provider>
  );
}

export function useShowcaseLang() {
  return useContext(ShowcaseLangContext);
}

// Currency formatter shared across showcase.
export function useFormatMoney() {
  const { lang } = useShowcaseLang();
  return (n: number) => formatMoneyFor(lang, n);
}

export function formatMoneyFor(lang: ShowcaseLang, n: number) {
  const num = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
    maximumFractionDigits: 0,
  }).format(n);
  return lang === 'fr' ? `${num} CFA` : `GHS ${num}`;
}

// Compact EN/FR pill, plain styling so it fits any showcase surface.
export function ShowcaseLangToggle({ className = '' }: { className?: string }) {
  const { lang, setLang } = useShowcaseLang();
  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex items-center rounded-full p-0.5 text-[11px] font-bold ${className}`}
      style={{ background: '#fff', border: '1px solid var(--sc-line)' }}
    >
      <Languages size={11} className="mx-1.5" style={{ color: 'var(--sc-muted)' }} />
      {(['en', 'fr'] as const).map((l) => {
        const active = l === lang;
        return (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            className="px-2 py-0.5 rounded-full uppercase tracking-wide transition-colors"
            style={{
              background: active ? 'var(--sc-primary)' : 'transparent',
              color: active ? '#fff' : 'var(--sc-muted)',
            }}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}
