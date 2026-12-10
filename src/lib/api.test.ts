import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ result: { error: null as unknown }, enqueue: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({
  update: () => ({ eq: async () => mocks.result }), delete: () => ({ eq: async () => mocks.result }),
}) } }));
vi.mock('./offlineQueue', () => ({ enqueue: mocks.enqueue, makePendingId: () => 'pending_test', isOffline: () => false, isPending: () => false }));
import { updateTransaction, deleteTransaction } from './api';

beforeEach(() => { mocks.enqueue.mockReset(); mocks.result.error = null; });
describe('transaction rejection handling', () => {
  it('rejects a permanent edit failure instead of queueing success', async () => {
    const error = { code: '23514', message: 'Invalid amount' }; mocks.result.error = error;
    await expect(updateTransaction('tx', { amount: -5 })).rejects.toEqual(error);
    expect(mocks.enqueue).not.toHaveBeenCalled();
  });
  it('rejects a permanent delete failure instead of queueing success', async () => {
    const error = { code: '42501', message: 'Denied' }; mocks.result.error = error;
    await expect(deleteTransaction('tx')).rejects.toEqual(error);
    expect(mocks.enqueue).not.toHaveBeenCalled();
  });
  it('queues a network-failed edit with its real row ID', async () => {
    mocks.result.error = new TypeError('Failed to fetch');
    await updateTransaction('tx', { amount: 500 });
    expect(mocks.enqueue).toHaveBeenCalledWith(expect.objectContaining({ kind: 'update', rowId: 'tx', payload: { amount: 500 } }));
  });
  it('queues a network-failed delete with its real row ID', async () => {
    mocks.result.error = new TypeError('Failed to fetch'); await deleteTransaction('tx');
    expect(mocks.enqueue).toHaveBeenCalledWith(expect.objectContaining({ kind: 'delete', rowId: 'tx' }));
  });
});