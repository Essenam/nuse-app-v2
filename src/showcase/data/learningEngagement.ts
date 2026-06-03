// Per-business learning engagement matrix.
import { BUSINESSES } from './businesses';
import { useShowcaseLang } from '../i18n';

const t = (en: string, fr: string) => ({ en, fr });

export const LESSON_TOPICS_I18N = [
  t('Bookkeeping basics', 'Bases comptables'),
  t('Pricing & margins', 'Prix et marges'),
  t('Cash-flow planning', 'Plan de trésorerie'),
  t('Inventory mgmt', 'Gestion stock'),
  t('Customer growth', 'Croissance clients'),
  t('Digital payments', 'Paiements digitaux'),
  t('Saving & reinvesting', 'Épargne et réinvestissement'),
];

export const LESSON_TOPICS = LESSON_TOPICS_I18N.map((x) => x.en);

export function useLessonTopics() {
  const { lang } = useShowcaseLang();
  return LESSON_TOPICS_I18N.map((x) => x[lang]);
}

export type Engagement = {
  businessId: string;
  progress: number[];
  streakDays: number;
  lastLessonHoursAgo: number;
};

const seed = (i: number) => (Math.sin(i * 9.13) * 50 + 50);

export const ENGAGEMENT: Engagement[] = BUSINESSES.map((b, bi) => ({
  businessId: b.id,
  progress: LESSON_TOPICS.map((_, ti) => Math.max(0, Math.min(100, Math.round(seed(bi * 7 + ti))))),
  streakDays: [21, 34, 28, 8, 3][bi] ?? 5,
  lastLessonHoursAgo: [4, 8, 2, 72, 168][bi] ?? 24,
}));

export const LEARNING_KPIS = {
  lessonsCompletedThisMonth: 47,
  activeLearners: ENGAGEMENT.filter((e) => e.lastLessonHoursAgo < 72).length,
  avgStreak: Math.round(ENGAGEMENT.reduce((s, e) => s + e.streakDays, 0) / ENGAGEMENT.length),
};
