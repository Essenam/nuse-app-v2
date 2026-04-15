import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { t } from '@/lib/i18n';

export default function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);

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

  if (online) return null;

  return (
    <div className="bg-secondary text-secondary-foreground text-center py-2 text-sm flex items-center justify-center gap-2">
      <WifiOff className="w-4 h-4" />
      {t('offline')}
    </div>
  );
}
