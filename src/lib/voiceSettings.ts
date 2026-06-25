// Per-user opt-in for sharing voice corrections to improve Ewe recognition.
const KEY = 'nuse:helpImproveEwe';

export function getHelpImproveEwe(userId?: string): boolean {
  if (!userId) return false;
  try {
    return localStorage.getItem(`${KEY}:${userId}`) === '1';
  } catch {
    return false;
  }
}

export function setHelpImproveEwe(userId: string, enabled: boolean): void {
  try {
    if (enabled) localStorage.setItem(`${KEY}:${userId}`, '1');
    else localStorage.removeItem(`${KEY}:${userId}`);
  } catch {
    /* ignore */
  }
}

/* ── Audio Guide settings ── */

const AUDIO_ENABLED_KEY = 'nuse:audioGuideEnabled';
const AUDIO_LANG_KEY    = 'nuse:audioGuideLang';

/** Languages available for the audio guide. Extend this list as new voices are added. */
export const AUDIO_LANGUAGES: { id: string; label: string }[] = [
  { id: 'ewe',  label: 'Eʋegbe (Ewe)' },
  // { id: 'mina',  label: 'Mina (Gẽ)' },   // coming soon
  // { id: 'kabye', label: 'Kabiyè' },        // coming soon
];

export function getAudioGuideEnabled(userId?: string): boolean {
  if (!userId) return false;
  try {
    return localStorage.getItem(`${AUDIO_ENABLED_KEY}:${userId}`) === '1';
  } catch {
    return false;
  }
}

export function setAudioGuideEnabled(userId: string, enabled: boolean): void {
  try {
    if (enabled) localStorage.setItem(`${AUDIO_ENABLED_KEY}:${userId}`, '1');
    else localStorage.removeItem(`${AUDIO_ENABLED_KEY}:${userId}`);
  } catch {
    /* ignore */
  }
}

export function getAudioGuideLanguage(userId?: string): string {
  if (!userId) return 'ewe';
  try {
    return localStorage.getItem(`${AUDIO_LANG_KEY}:${userId}`) ?? 'ewe';
  } catch {
    return 'ewe';
  }
}

export function setAudioGuideLanguage(userId: string, lang: string): void {
  try {
    localStorage.setItem(`${AUDIO_LANG_KEY}:${userId}`, lang);
  } catch {
    /* ignore */
  }
}
