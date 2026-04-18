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
