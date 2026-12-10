import { translations } from './i18n';
for (const [language, label] of [['fr', 'Voir la suite'], ['en', 'Load more'], ['ewe', 'Voir la suite']] as const) {
  translations[language] = { ...translations[language], historyMore: label };
}