// Per-business learning engagement matrix.
import { BUSINESSES } from './businesses';

export const LESSON_TOPICS = [
  'Bookkeeping basics',
  'Pricing & margins',
  'Cash-flow planning',
  'Inventory mgmt',
  'Customer growth',
  'Digital payments',
  'Saving & reinvesting',
];

export type Engagement = {
  businessId: string;
  progress: number[]; // % per topic
  streakDays: number;
  certifications: number;
  lastLessonHoursAgo: number;
};

const seed = (i: number) => (Math.sin(i * 9.13) * 50 + 50);

export const ENGAGEMENT: Engagement[] = BUSINESSES.map((b, bi) => ({
  businessId: b.id,
  progress: LESSON_TOPICS.map((_, ti) => Math.max(0, Math.min(100, Math.round(seed(bi * 7 + ti))))),
  streakDays: [21, 34, 28, 8, 3][bi] ?? 5,
  certifications: [3, 5, 4, 1, 0][bi] ?? 0,
  lastLessonHoursAgo: [4, 8, 2, 72, 168][bi] ?? 24,
}));

export const LEARNING_KPIS = {
  lessonsCompletedThisMonth: 47,
  activeLearners: ENGAGEMENT.filter((e) => e.lastLessonHoursAgo < 72).length,
  avgStreak: Math.round(ENGAGEMENT.reduce((s, e) => s + e.streakDays, 0) / ENGAGEMENT.length),
  certifications: ENGAGEMENT.reduce((s, e) => s + e.certifications, 0),
};
