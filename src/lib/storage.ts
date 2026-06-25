export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  category: string;
  date: string; // ISO date string
  createdAt: string;
  synced: boolean;
}

export interface UserProfile {
  name: string;
  phone: string;
  businessType: string; // backward compat
  businessTypes: string[];
  workLocation: string;
  onboardingComplete: boolean;
  language: 'en' | 'fr' | 'ewe';
  pin: string;
}

export interface LessonProgress {
  lessonId: string;
  completed: boolean;
  quizScore?: number;
}

const KEYS = {
  USER: 'nuse_user',
  TRANSACTIONS: 'nuse_transactions',
  LESSONS: 'nuse_lessons',
  AUTH: 'nuse_auth',
};

export function getUser(): UserProfile | null {
  const data = localStorage.getItem(KEYS.USER);
  if (!data) return null;
  const parsed = JSON.parse(data);
  // backward compat: add missing fields
  return {
    businessTypes: [],
    workLocation: '',
    onboardingComplete: false,
    ...parsed,
  };
}

export function saveUser(user: UserProfile) {
  localStorage.setItem(KEYS.USER, JSON.stringify(user));
}

export function hasCompletedOnboarding(): boolean {
  const user = getUser();
  return !!user?.onboardingComplete;
}

export function getTransactions(): Transaction[] {
  const data = localStorage.getItem(KEYS.TRANSACTIONS);
  return data ? JSON.parse(data) : [];
}

export function saveTransaction(tx: Transaction) {
  const txs = getTransactions();
  txs.unshift(tx);
  localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(txs));
}

export function updateTransaction(tx: Transaction) {
  const txs = getTransactions().map(t => t.id === tx.id ? tx : t);
  localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(txs));
}

export function deleteTransaction(id: string) {
  const txs = getTransactions().filter(t => t.id !== id);
  localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(txs));
}

export function getLessonProgress(): LessonProgress[] {
  const data = localStorage.getItem(KEYS.LESSONS);
  return data ? JSON.parse(data) : [];
}

export function saveLessonProgress(progress: LessonProgress) {
  const all = getLessonProgress();
  const idx = all.findIndex(p => p.lessonId === progress.lessonId);
  if (idx >= 0) all[idx] = progress;
  else all.push(progress);
  localStorage.setItem(KEYS.LESSONS, JSON.stringify(all));
}

export function isLoggedIn(): boolean {
  const auth = localStorage.getItem(KEYS.AUTH);
  if (!auth) return false;
  const { expiry } = JSON.parse(auth);
  if (Date.now() > expiry) {
    localStorage.removeItem(KEYS.AUTH);
    return false;
  }
  return true;
}

export function login() {
  localStorage.setItem(KEYS.AUTH, JSON.stringify({
    loggedIn: true,
    expiry: Date.now() + 30 * 24 * 60 * 60 * 1000,
  }));
}

export function logout() {
  localStorage.removeItem(KEYS.AUTH);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function getTodayTransactions(): Transaction[] {
  const today = new Date().toISOString().slice(0, 10);
  return getTransactions().filter(t => t.date.slice(0, 10) === today);
}

export function getDaysTracked(): number {
  const txs = getTransactions();
  const uniqueDays = new Set(txs.map(t => t.date.slice(0, 10)));
  return uniqueDays.size;
}

export function getWeekData() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));

  const txs = getTransactions();

  return days.map((name, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    const dateStr = date.toISOString().slice(0, 10);
    const dayTxs = txs.filter(t => t.date.slice(0, 10) === dateStr);
    const income = dayTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = dayTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { name, income, expenses };
  });
}

export function exportToCSV(): string {
  const txs = getTransactions();
  const header = 'Date,Type,Category,Amount (CFA),Description\n';
  const rows = txs.map(t =>
    `${t.date},${t.type},${t.category},${t.amount},"${t.description}"`
  ).join('\n');
  return header + rows;
}
