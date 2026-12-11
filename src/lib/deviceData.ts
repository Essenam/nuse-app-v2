// Audit H4: what a signed-out phone must forget.
// Phones are often shared in the family: after sign-out nobody should be able
// to read the previous account's sales, debts or customers' names and numbers.
// Unsynced offline sales are kept (each is tagged with its owner and is only
// sent once that same person signs in again).

import { forgetAccounts } from '@/lib/accountCache';

export const QUERY_CACHE_KEY = 'nuse_rq_cache';
export const SUPABASE_HTTP_CACHE = 'nuse-supabase-get';

export async function forgetAccountData(): Promise<void> {
  try { localStorage.removeItem(QUERY_CACHE_KEY); } catch { /* ignore */ }
  forgetAccounts();
  try {
    if (typeof caches !== 'undefined') await caches.delete(SUPABASE_HTTP_CACHE);
  } catch { /* ignore */ }
}
