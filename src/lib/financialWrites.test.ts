import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), enqueue: vi.fn(), offline: false }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock('./offlineQueue', () => ({ enqueue: mocks.enqueue, makePendingId: () => 'pending_test', isOffline: () => mocks.offline }));
import { saveFinancialWrite } from './financialWrites';
beforeEach(() => { mocks.rpc.mockReset(); mocks.enqueue.mockReset(); mocks.offline = false; mocks.rpc.mockResolvedValue({ error: null }); });
describe('grouped financial writes', () => {
  it('sends repayment and income as one retry-safe operation', async () => {
    await saveFinancialWrite({ operationId: 'stable-id', kind: 'repayment', payload: { debtId: 'debt', amount: 500 } });
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.rpc).toHaveBeenCalledWith('record_financial_operation', { _operation_id: 'stable-id', _kind: 'repayment', _payload: { debtId: 'debt', amount: 500 } });
  });
  it('queues the entire savings contribution while offline', async () => {
    mocks.offline = true;
    const write = { operationId: 'stable-id', kind: 'contribution' as const, payload: { goalId: 'goal', amount: 500, alsoRecord: true } };
    expect(await saveFinancialWrite(write)).toEqual({ queued: true });
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.enqueue).toHaveBeenCalledWith(expect.objectContaining({ kind: 'financial_write', write }));
  });
  it('keeps a credit sale and stock together after a lost response', async () => {
    mocks.rpc.mockResolvedValue({ error: new TypeError('Failed to fetch') });
    const write = { operationId: 'stable-id', kind: 'credit_sale' as const, payload: { amount: 500, stockSale: { productId: 'p', qty: 2, unitCost: 100 } } };
    await saveFinancialWrite(write);
    expect(mocks.enqueue).toHaveBeenCalledWith(expect.objectContaining({ write }));
  });
  it('surfaces a permanent rejection without queueing it', async () => {
    const error = { code: '22023', message: 'Invalid amount' }; mocks.rpc.mockResolvedValue({ error });
    await expect(saveFinancialWrite({ operationId: 'id', kind: 'repayment', payload: { amount: -1 } })).rejects.toEqual(error);
    expect(mocks.enqueue).not.toHaveBeenCalled();
  });
});