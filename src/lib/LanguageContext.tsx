import { createContext, useState, useCallback, type ReactNode } from 'react';
import { setLanguage as setLangStorage, getLanguage } from '@/lib/i18n';
export { useLanguage } from '@/lib/useLanguage';

type Lang = 'en' | 'fr' | 'ewe';

export interface LanguageContextType {
  language: Lang;
  changeLanguage: (lang: Lang) => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  changeLanguage: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Lang>(getLanguage());

  const changeLanguage = useCallback((lang: Lang) => {
    setLangStorage(lang);
    setLanguage(lang);
  }, []);

  return (
    <LanguageContext.Provider value={{ language, changeLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
