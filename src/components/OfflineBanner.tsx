import { useEffect, useState } from 'react';
import { WifiOff, CloudUpload } from 'lucide-react';
import { t } from '@/lib/i18n';
import { useSyncQueue } from '@/hooks/useSyncQueue';

export default function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  const { pending } = useSyncQueue();

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (!online) {
    return (
      <div className="bg-secondary text-secondary-foreground text-center px-3 py-2 text-sm flex flex-wrap items-center justify-center gap-2 leading-snug">
        <WifiOff className="w-4 h-4" />
        {t('offline')}
        {pending > 0 && (
          <span className="ml-1 opacity-90">· {pending} {t('pendingSync')}</span>
        )}
      </div>
    );
  }

  if (pending > 0) {
    return (
      <div className="bg-primary/10 text-primary text-center px-3 py-2 text-sm flex flex-wrap items-center justify-center gap-2 leading-snug">
        <CloudUpload className="w-4 h-4 animate-pulse" />
        {t('syncing')} · {pending}
      </div>
    );
  }

  return null;
}
