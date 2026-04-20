import { useContext } from 'react';
import { LanguageContext } from '@/lib/LanguageContext';

export function useLanguage() {
  return useContext(LanguageContext);
}
