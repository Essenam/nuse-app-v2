import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getQueue, removeFromQueue, subscribeQueue, queueLength } from '@/lib/offlineQueue';
import { isNetworkError } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { t } from '@/lib/i18n';

// Drains the offline queue when the browser is online.
// Safe to call multiple times — only one flush runs at a time.
let flushing = false;

async function flush(
  onProgress: (count: number) => void,
  onRejected: (count: number) => void,
): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    let queue = await getQueue();
    let index = 0;
    let rejected = 0;
    while (index < queue.length && navigator.onLine) {
      const op = queue[index];
      try {
        if (op.kind === 'insert') {
          const { error } = await supabase.from('transactions').insert(op.payload);
          // Duplicate primary key = this row already landed on an earlier attempt
          if (error && error.code !== '23505') throw error;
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
        // Permanent rejection: drop it so it stops blocking (and stops showing as pending)
        console.error('Sync op rejected, dropping', op, e);
        await removeFromQueue(op.id);
        rejected++;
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
  const { t } = useLanguage();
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
          toast({ title: t('syncRejected'), description: String(count), variant: 'destructive' });
        },
      );
      // Refresh data so the UI reflects synced rows with their real ids
      qc.invalidateQueries({ queryKey: ['transactions'] });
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
  }, [qc]);

  return { pending };
}
