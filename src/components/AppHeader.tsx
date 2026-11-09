import { User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';

// Thin top bar: the profile button is reachable from every main screen.
export default function AppHeader() {
  useLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const active = pathname === '/you';
  return (
    <div className="max-w-lg mx-auto px-4 pt-3 flex justify-end">
      <button
        onClick={() => navigate('/you')}
        aria-current={active ? 'page' : undefined}
        className={`inline-flex items-center gap-2 min-h-11 px-3 rounded-full border text-sm font-semibold transition-colors ${
          active ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-foreground'
        }`}
      >
        <User className="w-4 h-4" /> {t('navProfile')}
      </button>
    </div>
  );
}
