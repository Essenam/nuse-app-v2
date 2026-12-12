import { Home, Users, Package, BarChart3, Headphones } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';

// Bottom bar from the mockups: Accueil · Qui me doit · (Inventaire, raised in the centre) · Mes chiffres · Apprendre.
// Noting a sale or an expense starts from the two big tiles on the home screen.
// Prêts and Épargne moved to small « Mes services » icons on the home screen (still toggled in navPrefs).
export default function BottomNav() {
  useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  const side = (path: string, Icon: typeof Home, label: string) => {
    const active = isActive(path);
    return (
      <button
        key={path}
        onClick={() => navigate(path)}
        aria-current={active ? 'page' : undefined}
        className={`flex min-w-0 flex-col items-center justify-end gap-0.5 min-h-[56px] pb-1 ${active ? 'text-primary font-black' : 'text-muted-foreground font-extrabold'}`}
      >
        <Icon className="w-[26px] h-[26px]" strokeWidth={2.2} fill={active && path === '/home' ? '#F7DDE3' : 'none'} />
        <span className="w-full truncate text-center text-[12px] leading-tight">{t(label)}</span>
      </button>
    );
  };

  return (
    <nav aria-label="Menu" className="fixed bottom-0 left-0 right-0 bg-card border-t border-[#E9E0EC] z-50 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 items-end max-w-lg mx-auto px-1.5 pt-1 pb-1.5">
        {side('/home', Home, 'home')}
        {side('/debts', Users, 'navWhoOwesMe')}
        <button
          onClick={() => navigate('/stock')}
          aria-current={isActive('/stock') ? 'page' : undefined}
          className="flex flex-col items-center gap-0.5 text-primary text-[12px] font-black"
        >
          <span className="w-[60px] h-[60px] -mt-[26px] rounded-full border-[5px] border-white flex items-center justify-center shadow-[0_10px_22px_-10px_rgba(61,26,82,0.9)] bg-[linear-gradient(145deg,#8E2C99_0%,#3D1A52_100%)]">
            <Package className="w-7 h-7 text-[#F6D77A]" strokeWidth={2.2} />
          </span>
          {t('navInventory')}
        </button>
        {side('/history', BarChart3, 'navMyNumbers')}
        {side('/learn', Headphones, 'learn')}
      </div>
    </nav>
  );
}
