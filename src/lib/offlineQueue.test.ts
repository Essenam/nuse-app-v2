import { describe, expect, it, vi } from 'vitest';
import type { PendingOp } from './offlineQueue';
const store = vi.hoisted(() => ({ rows: [] as PendingOp[] }));
vi.mock('idb-keyval', () => ({
  get: async () => structuredClone(store.rows),
  update: async (_key: string, fn: (rows: PendingOp[]) => PendingOp[]) => { store.rows = fn(store.rows); },
}));
import { bumpAttempts, enqueue, getQueue, removeFromQueue } from './offlineQueue';
describe('offline queue writes', () => {
  it('keeps both concurrently added operations', async () => {
    store.rows = [];
    await Promise.all(['a','b'].map(id => enqueue({ id, kind: 'delete', rowId: id, createdAt: 1 })));
    expect((await getQueue()).map(op => op.id)).toEqual(['a','b']);
  });
  it('removes only the requested operation and preserves retry counts', async () => {
    store.rows = [{ id: 'a', kind: 'delete', rowId: 'a', createdAt: 1 }, { id: 'b', kind: 'delete', rowId: 'b', createdAt: 1 }];
    await Promise.all([removeFromQueue('a'), bumpAttempts('b')]);
    expect(await getQueue()).toEqual([{ id: 'b', kind: 'delete', rowId: 'b', createdAt: 1, attempts: 1 }]);
  });
});