import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getQueue, removeFromQueue, subscribeQueue, queueLength, bumpAttempts, belongsTo } from '@/lib/offlineQueue';
import { isNetworkError } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { t } from '@/lib/i18n';
import { recordStockSale } from '@/lib/stockApi';
import { recordFinancialWrite } from '@/lib/financialWrites';

// Drains the offline queue when the browser is online.
// Safe to call multiple times — only one flush runs at a time.
let flushing = false;

// How many times a transient server failure may be retried before we give up.
const MAX_ATTEMPTS = 20;

// A permanent rejection is one that retrying can never fix: PostgREST data
// errors (constraint violations, bad types, invalid input). Anything else
// (5xx, expired session, RLS while the token is being refreshed, unknown)
// is treated as transient and kept in the queue for a later attempt.
function isPermanentRejection(error: unknown): boolean {
  const e = error && typeof error === 'object' ? error as { code?: unknown; status?: unknown } : {};
  const code = String(e?.code ?? '');
  if (/^(22|23|42)/.test(code)) return true; // data exception, integrity, syntax/access
  const status = Number(e?.status ?? 0);
  if (status === 400 || status === 404 || status === 409 || status === 422) return true;
  return false;
}

export async function flush(
  onProgress: (count: number) => void,
  onRejected: (count: number) => void,
): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const me = session?.user?.id;
    if (!me) return;
    let queue = await getQueue();
    let index = 0;
    let rejected = 0;
    while (index < queue.length && navigator.onLine) {
      const op = queue[index];
      if (!belongsTo(op, me)) { index++; continue; } // another account's op: keep it for her
      try {
        if (op.kind === 'insert') {
          const { error } = await supabase.from('transactions').insert(op.payload);
          // Duplicate primary key = this row already landed on an earlier attempt
          if (error && error.code !== '23505') throw error;
          if (op.stockSale) await recordStockSale(op.stockSale);
        } else if (op.kind === 'financial_write') {
          await recordFinancialWrite(op.write);
        } else if (op.kind === 'stock_sale') {
          await recordStockSale(op.sale);
        } else if (op.kind === 'update') {
          const { error } = await supabase.from('transactions').update(op.payload).eq('id', op.rowId);
          if (error) throw error;
        } else if (op.kind === 'delete') {
          const { error } = await supabase.from('transactions').delete().eq('id', op.rowId);
          if (error) throw error;
        }
        await removeFromQueue(op.id);
      } catch (e) {
        if (isNetworkError(e)) {
          // Connectivity problem — stop and try the whole queue again later
          break;
        }
        if (isPermanentRejection(e)) {
          // Retrying can never succeed: drop it so it stops blocking the queue
          console.error('Sync op permanently rejected, dropping', op, e);
          await removeFromQueue(op.id);
          rejected++;
        } else {
          // Transient server-side failure (5xx, expired session, ...): keep the
          // entry on the phone and try again later, up to a bounded number of times.
          const attempts = await bumpAttempts(op.id);
          console.warn('Sync op failed, will retry', op, attempts, e);
          if (attempts >= MAX_ATTEMPTS) {
            await removeFromQueue(op.id);
            rejected++;
          } else {
            // Skip it for now so later entries still sync this pass
            index++;
            onProgress((await getQueue()).length);
            continue;
          }
        }
      }
      queue = await getQueue();
      onProgress(queue.length);
    }
    if (rejected > 0) onRejected(rejected);
  } finally {
    flushing = false;
  }
}

export function useSyncQueue() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    let mounted = true;

    queueLength().then(n => mounted && setPending(n));
    const unsub = subscribeQueue(n => mounted && setPending(n));

    const tryFlush = async () => {
      if (!navigator.onLine) return;
      await flush(
        n => mounted && setPending(n),
        count => {
          if (!mounted) return;
          toast({ title: t('syncRejected', { count: String(count) }), variant: 'destructive' });
        },
      );
      // Refresh data so the UI reflects synced rows with their real ids,
      // including stock and margins applied after an offline sale.
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['product-sales'] });
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['goals'] });
      qc.invalidateQueries({ queryKey: ['contribs'] });
    };

    // Flush on load, on regaining connectivity, and when the tab becomes visible
    tryFlush();
    window.addEventListener('online', tryFlush);
    document.addEventListener('visibilitychange', tryFlush);

    // Periodic backup retry (every 60s)
    const interval = window.setInterval(tryFlush, 60_000);

    return () => {
      mounted = false;
      unsub();
      window.removeEventListener('online', tryFlush);
      document.removeEventListener('visibilitychange', tryFlush);
      window.clearInterval(interval);
    };
  }, [qc, toast]);

  return { pending };
}
