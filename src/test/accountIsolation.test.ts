import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { PendingOp } from '@/lib/offlineQueue';

const store = vi.hoisted(() => ({ rows: [] as PendingOp[], me: 'B' as string | null, sent: [] as string[] }));
vi.mock('idb-keyval', () => ({
  get: async () => structuredClone(store.rows),
  update: async (_k: string, fn: (r: PendingOp[]) => PendingOp[]) => { store.rows = fn(store.rows); },
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: store.me ? { user: { id: store.me } } : null } }) },
    from: () => ({ delete: () => ({ eq: async (_c: string, id: string) => { store.sent.push(id); return { error: null }; } }) }),
  },
}));

import { enqueue, setQueueOwner, getQueue } from '@/lib/offlineQueue';
import { flush } from '@/hooks/useSyncQueue';
import { forgetAccountData, QUERY_CACHE_KEY } from '@/lib/deviceData';

beforeEach(() => { store.rows = []; store.sent = []; setQueueOwner(null); });

describe('shared phone: one account never sends another account\'s offline data', () => {
  it('tags each offline operation with the signed-in person', async () => {
    setQueueOwner('A');
    await enqueue({ id: 'a1', kind: 'delete', rowId: 'a1', createdAt: 1 });
    expect((await getQueue())[0].ownerId).toBe('A');
  });

  it('sends only the current person\'s operations and keeps the others', async () => {
    store.rows = [
      { id: 'a1', kind: 'delete', rowId: 'a1', createdAt: 1, ownerId: 'A' },
      { id: 'b1', kind: 'delete', rowId: 'b1', createdAt: 2, ownerId: 'B' },
      { id: 'old', kind: 'delete', rowId: 'old', createdAt: 0 },
    ];
    store.me = 'B';
    await flush(() => {}, () => {});
    expect(store.sent).toEqual(['b1', 'old']);
    expect((await getQueue()).map(o => o.id)).toEqual(['a1']);

    store.me = 'A';
    await flush(() => {}, () => {});
    expect(store.sent).toEqual(['b1', 'old', 'a1']);
    expect(await getQueue()).toEqual([]);
  });

  it('sends nothing when nobody is signed in', async () => {
    store.rows = [{ id: 'x', kind: 'delete', rowId: 'x', createdAt: 1 }];
    store.me = null;
    await flush(() => {}, () => {});
    expect(store.sent).toEqual([]);
    expect(await getQueue()).toHaveLength(1);
  });

  it('forgets cached account data on sign-out', async () => {
    localStorage.setItem(QUERY_CACHE_KEY, '{"debts":["Akosua 90 00 00 00"]}');
    const del = vi.fn(async () => true);
    vi.stubGlobal('caches', { delete: del });
    await forgetAccountData();
    expect(localStorage.getItem(QUERY_CACHE_KEY)).toBeNull();
    expect(del).toHaveBeenCalledWith('nuse-supabase-get');
  });
});
