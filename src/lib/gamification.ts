// Pure functions to compute streaks, badges and milestones from existing data.
// No backend changes — derived from transactions[] and lessonProgress[].

export type Tx = { date: string; amount: number | string; type: string; entry_count?: number };
export type LP = { lesson_id: string; completed: boolean };

export interface Badge {
  id: string;
  icon: string;
  labelKey: string;   // i18n key for short name
  descKey: string;    // i18n key for description
  unlocked: boolean;
  progress: number;   // 0..1
  current: number;    // current value
  target: number;     // target value
}

const TOTAL_LESSONS = 6;

export function computeStreak(transactions: Tx[]): { current: number; best: number; loggedToday: boolean } {
  if (!transactions.length) return { current: 0, best: 0, loggedToday: false };
  const dates = Array.from(new Set(transactions.map(t => t.date))).sort();
  // Compute best streak overall
  let best = 1, run = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]).getTime();
    const cur = new Date(dates[i]).getTime();
    const diff = Math.round((cur - prev) / 86400000);
    if (diff === 1) run++;
    else run = 1;
    if (run > best) best = run;
  }
  // Current streak: walk back from today (or yesterday)
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().slice(0, 10);
  const set = new Set(dates);
  const loggedToday = set.has(todayStr);
  let current = 0;
  const cursor = new Date(today);
  if (!loggedToday) cursor.setDate(cursor.getDate() - 1); // streak still alive if yesterday counted
  while (set.has(cursor.toISOString().slice(0, 10))) {
    current++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { current, best: Math.max(best, current), loggedToday };
}

function pct(cur: number, target: number) {
  return Math.max(0, Math.min(1, cur / target));
}

export function computeBadges(transactions: Tx[], lessonProgress: LP[]): Badge[] {
  const txCount = transactions.reduce((count, tx) => count + (tx.entry_count ?? 1), 0);
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((s, t) => s + Number(t.amount), 0);
  const lessonsDone = lessonProgress.filter(l => l.completed).length;
  const daysTracked = new Set(transactions.map(t => t.date)).size;
  const { current: streak, best: bestStreak } = computeStreak(transactions);
  const peakStreak = Math.max(streak, bestStreak);

  const make = (id: string, icon: string, current: number, target: number): Badge => ({
    id, icon,
    labelKey: `badge_${id}`,
    descKey: `badge_${id}_desc`,
    current, target,
    unlocked: current >= target,
    progress: pct(current, target),
  });

  return [
    make('first_entry',     '🌱', txCount, 1),
    make('steady_tracker',  '📒', txCount, 10),
    make('consistent',      '💪', txCount, 30),
    make('streak_3',        '🔥', peakStreak, 3),
    make('streak_7',        '🔥', peakStreak, 7),
    make('streak_30',       '👑', peakStreak, 30),
    make('cfa_100k',        '💰', totalIncome, 100_000),
    make('cfa_1m',          '🏆', totalIncome, 1_000_000),
    make('first_lesson',    '🎓', lessonsDone, 1),
    make('all_lessons',     '🎓', lessonsDone, TOTAL_LESSONS),
    make('loan_ready',      '🏦', daysTracked, 90),
  ];
}

export function nextMilestone(badges: Badge[]): Badge | null {
  const locked = badges.filter(b => !b.unlocked);
  if (!locked.length) return null;
  // closest by progress %
  return locked.reduce((a, b) => (b.progress > a.progress ? b : a));
}

// --- celebration tracking (localStorage so we don't celebrate the same badge twice) ---

const SEEN_KEY = 'nuse_seen_badges';
const SESSION_KEY = 'nuse_welcome_shown_at';

export function getSeenBadges(): string[] {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch { return []; }
}

export function markBadgesSeen(ids: string[]) {
  const merged = Array.from(new Set([...getSeenBadges(), ...ids]));
  localStorage.setItem(SEEN_KEY, JSON.stringify(merged));
}

export function newlyUnlocked(badges: Badge[]): Badge[] {
  const seen = new Set(getSeenBadges());
  return badges.filter(b => b.unlocked && !seen.has(b.id));
}

// Welcome-back: show at most once per calendar day.
export function shouldShowWelcomeBack(): boolean {
  const last = localStorage.getItem(SESSION_KEY);
  const today = new Date().toISOString().slice(0, 10);
  return last !== today;
}

export function markWelcomeShown() {
  localStorage.setItem(SESSION_KEY, new Date().toISOString().slice(0, 10));
}
