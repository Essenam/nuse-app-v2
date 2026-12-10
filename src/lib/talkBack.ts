// "Talking app": Nuse says out loud what just happened (welcome, sale saved,
// expense saved, debt repaid…). Uses the phone's own text-to-speech
// (speechSynthesis): free, no network, works offline on most Android phones.
// On by default; each user can switch it off in "You".
import { t, getLanguage } from '@/lib/i18n';

const KEY = 'nuse:talkBack';

export function getTalkBack(userId?: string): boolean {
  if (!userId) return false;
  try { return localStorage.getItem(`${KEY}:${userId}`) !== '0'; } catch { return true; }
}

export function setTalkBack(userId: string, on: boolean): void {
  try {
    if (on) localStorage.removeItem(`${KEY}:${userId}`);
    else localStorage.setItem(`${KEY}:${userId}`, '0');
  } catch { /* ignore */ }
  if (!on) stopTalking();
}

export function canTalk(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

/** Amounts are passed as plain digits so the voice reads "dix-sept mille cinq cents". */
export function spokenNumber(n: number): string {
  return String(Math.round(Math.abs(n)));
}

function pickVoice(lang: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  const base = lang.slice(0, 2);
  return voices.find(v => v.lang === lang)
    ?? voices.find(v => v.lang?.toLowerCase().startsWith(base))
    ?? null;
}

export function stopTalking(): void {
  if (canTalk()) window.speechSynthesis.cancel();
}

/** Speak raw text now (replaces anything still being said). Fails silently. */
export function say(text: string): void {
  if (!canTalk() || !text.trim()) return;
  try {
    const lang = getLanguage() === 'en' ? 'en-US' : 'fr-FR';
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch { /* ignore */ }
}

/** Speak a translated phrase if this user has the talking app on. */
export function talk(userId: string | undefined, key: string, vars?: Record<string, string | number>): void {
  if (!getTalkBack(userId)) return;
  say(t(key, vars));
}

/** Welcome line, said once per day per user when the home screen opens. */
export function welcomeOnce(userId: string | undefined, name: string | undefined, moneyIn: number, hasActivityToday: boolean): void {
  if (!userId || !getTalkBack(userId)) return;
  const k = `nuse:welcomed:${userId}:${new Date().toISOString().slice(0, 10)}`;
  try {
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, '1');
  } catch { /* ignore */ }
  const who = name?.trim() ? ` ${name.trim().split(/\s+/)[0]}` : '';
  say(hasActivityToday
    ? t('talkWelcomeActive', { name: who, in: spokenNumber(moneyIn) })
    : t('talkWelcome', { name: who }));
}
