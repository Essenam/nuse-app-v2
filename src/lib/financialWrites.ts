import { supabase } from '@/integrations/supabase/client';
import { enqueue, isOffline, makePendingId, type PendingFinancialWrite } from './offlineQueue';
import { isNetworkError } from './networkErrors';

export async function recordFinancialWrite(write: PendingFinancialWrite): Promise<void> {
  const { error } = await supabase.rpc('record_financial_operation', {
    _operation_id: write.operationId,
    _kind: write.kind,
    _payload: write.payload,
  });
  if (error) throw error;
}

export async function saveFinancialWrite(write: PendingFinancialWrite): Promise<{ queued: boolean }> {
  const queue = async () => {
    await enqueue({ id: makePendingId(), kind: 'financial_write', write, createdAt: Date.now() });
    return { queued: true };
  };
  if (isOffline()) return queue();
  try {
    await recordFinancialWrite(write);
    return { queued: false };
  } catch (error) {
    if (isNetworkError(error)) return queue();
    throw error;
  }
}