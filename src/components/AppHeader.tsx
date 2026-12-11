import { useLocation, useNavigate } from 'react-router-dom';
import { User } from 'lucide-react';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { useAvatar } from '@/hooks/useAvatar';
import logo from '@/assets/logo.png';

// Slim top bar inside the app column: Nuse logo + profile photo.
export default function AppHeader() {
  useLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, profile } = useAuth();
  const avatar = useAvatar(user?.id);
  const active = pathname === '/you';
  const initial = (profile?.name || '').trim().slice(0, 1).toUpperCase();
  return (
    <header className="sticky top-0 z-30 bg-background/85 backdrop-blur-md pt-[env(safe-area-inset-top)]">
      <div className="max-w-lg mx-auto px-4 h-12 flex items-center justify-between">
        <button
          onClick={() => navigate('/home')}
          aria-label="Nuse"
          className="flex h-12 w-12 items-center justify-center rounded-full"
        >
          <img src={logo} alt="Nuse" className="h-9 w-9 object-contain" draggable={false} />
        </button>
        <button
          onClick={() => navigate('/you')}
          aria-label={t('navProfile')}
          aria-current={active ? 'page' : undefined}
          className={`w-9 h-9 rounded-full overflow-hidden flex items-center justify-center text-sm font-black text-white bg-gradient-to-br from-[hsl(var(--rose))] to-[hsl(var(--plum))] ring-2 ${active ? 'ring-[hsl(var(--rose))]' : 'ring-transparent'}`}
        >
          {avatar.url ? <img src={avatar.url} alt="" className="w-full h-full object-cover" /> : initial || <User className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
