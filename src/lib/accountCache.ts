// A copy of the signed-in person's profile and roles on this phone, so the
// app opens straight away (and offline) with her name and the right screens,
// then refreshes in the background. Removed at sign-out (see deviceData.ts).
import type { Tables } from '@/integrations/supabase/types';

export const ACCOUNT_CACHE_PREFIX = 'nuse:account:';

export type CachedAccount = {
  profile: Tables<'profiles'> | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isMfiStaff: boolean;
  mfiOrgId: string | null;
};

export function readAccount(userId: string): CachedAccount | null {
  try {
    const v = JSON.parse(localStorage.getItem(ACCOUNT_CACHE_PREFIX + userId) || 'null');
    return v && typeof v === 'object' && v.profile?.id === userId ? v : null;
  } catch {
    return null;
  }
}

export function saveAccount(userId: string, patch: Partial<CachedAccount>) {
  const base: CachedAccount = readAccount(userId) ?? { profile: null, isAdmin: false, isSuperAdmin: false, isMfiStaff: false, mfiOrgId: null };
  const next = { ...base, ...patch };
  if (next.profile?.id !== userId) return;
  try { localStorage.setItem(ACCOUNT_CACHE_PREFIX + userId, JSON.stringify(next)); } catch { /* storage full: not critical */ }
}

export function forgetAccounts() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith(ACCOUNT_CACHE_PREFIX)) localStorage.removeItem(k);
    }
  } catch { /* ignore */ }
}
