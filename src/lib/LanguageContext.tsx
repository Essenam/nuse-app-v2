import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { setLanguage as setLangStorage, getLanguage } from '@/lib/i18n';

type Lang = 'en' | 'fr' | 'ewe';

interface LanguageContextType {
  language: Lang;
  changeLanguage: (lang: Lang) => void;
}

const LanguageContext = createContext<LanguageContextType>({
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

export function useLanguage() {
  return useContext(LanguageContext);
}
