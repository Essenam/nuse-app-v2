import { Home, PenSquare, GraduationCap, Target, HandCoins } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useNavModules } from '@/lib/navPrefs';

export default function BottomNav() {
  useLanguage();
  const mods = useNavModules();
  const location = useLocation();
  const navigate = useNavigate();

  const tabs = [
    { path: '/record', icon: PenSquare, label: 'navRecord' },
    { path: '/home', icon: Home, label: 'home' },
    ...(mods.savings ? [{ path: '/health', icon: Target, label: 'navSavings' }] : []),
    ...(mods.loans ? [{ path: '/loans', icon: HandCoins, label: 'navLoans' }] : []),
    { path: '/learn', icon: GraduationCap, label: 'learn' },
  ];
  const cols = ({ 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' } as Record<number, string>)[tabs.length];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-sm border-t border-border z-50 pb-[env(safe-area-inset-bottom)]">
      <div className={`grid ${cols} items-center min-h-16 max-w-lg mx-auto px-1`}>
        {tabs.map(({ path, icon: Icon, label }) => {
          const active = location.pathname === path || (path !== '/home' && location.pathname.startsWith(path + '/'));
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-w-0 flex-col items-center justify-center min-h-[56px] gap-1 rounded-lg px-0.5 transition-colors ${
                active ? 'text-primary bg-primary/10' : 'text-muted-foreground'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="w-full truncate text-center text-[11px] font-medium leading-none">{t(label)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
