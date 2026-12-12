// Strings for the redesigned home screen and bottom bar (mockups « Nuse – propositions visuelles »).
import { translations } from '@/lib/i18n';

const en: Record<string, string> = {
  navMyNumbers: 'My numbers',
  navInventory: 'Stock',
  navWhoOwesMe: 'Who owes me',
  homeInCash: 'In your cash box today',
  homeIn: 'In',
  homeOut: 'Out',
  homeToReceive: 'To receive',
  homeSales: 'SALES',
  homeExpenses: 'EXPENSES',
  homeDontMiss: "Don't miss",
  homeNextLesson: 'Next lesson: {title}',
  homeLessonListen: 'Listen · +3 points',
  homeNothingToMiss: 'Nothing urgent today. Well done!',
  homeMyServices: 'My services',
  homeStreakDays: '{n} days in a row',
  homeStreakOne: '1 day',
  homeVoiceOn: 'Nuse talks to me',
  homeVoiceTitle: 'Nuse talks to you',
  homeVoiceReplay: '▶ Listen again',
  homeVoiceClose: 'Close',
  homeVoiceSummary: 'Hello{name}! Today there are {cash} francs in your cash box. {in} francs came in and {out} francs went out. You are owed {owed} francs.',
};

const fr: Record<string, string> = {
  navMyNumbers: 'Mes chiffres',
  navInventory: 'Inventaire',
  navWhoOwesMe: 'Qui me doit',
  homeInCash: "Dans votre caisse aujourd'hui",
  homeIn: 'Entré',
  homeOut: 'Sorti',
  homeToReceive: 'À recevoir',
  homeSales: 'VENTES',
  homeExpenses: 'DÉPENSES',
  homeDontMiss: 'À ne pas manquer',
  homeNextLesson: 'Prochaine leçon : {title}',
  homeLessonListen: 'À écouter · +3 points',
  homeNothingToMiss: "Rien d'urgent aujourd'hui. Bravo !",
  homeMyServices: 'Mes services',
  homeStreakDays: '{n} jours de suite',
  homeStreakOne: '1 jour',
  homeVoiceOn: 'Nuse me parle',
  homeVoiceTitle: 'Nuse vous parle',
  homeVoiceReplay: '▶ Réécouter',
  homeVoiceClose: 'Fermer',
  homeVoiceSummary: "Bonjour{name} ! Aujourd'hui, il y a {cash} francs dans votre caisse. Vous avez fait entrer {in} francs et sorti {out} francs. On vous doit {owed} francs.",
};

for (const [lang, block] of [['en', en], ['fr', fr]] as const) {
  translations[lang] = { ...(translations[lang] ?? {}), ...block };
}
