import { NavLink } from 'react-router-dom';
import { Home, BookOpen, BarChart3, Wallet, GraduationCap, Shield } from 'lucide-react';
import { useShowcaseLang } from '../i18n';

export default function BottomNavEntrepreneur() {
  const { tr } = useShowcaseLang();
  const items = [
    { to: '/showcase/app', label: tr('Home', 'Accueil'), icon: Home, end: true },
    { to: '/showcase/app/bookkeeping', label: tr('Books', 'Livres'), icon: BookOpen },
    { to: '/showcase/app/insights', label: tr('Insights', 'Analyses'), icon: BarChart3 },
    { to: '/showcase/app/financing', label: tr('Loan', 'Prêt'), icon: Wallet },
    { to: '/showcase/app/learn', label: tr('Learn', 'Apprendre'), icon: GraduationCap },
    { to: '/showcase/app/transparency', label: tr('Share', 'Partage'), icon: Shield },
  ];

  return (
    <nav
      className="sticky bottom-0 z-30 grid grid-cols-6 gap-0.5 px-1 py-1.5 border-t"
      style={{ background: '#fff', borderColor: 'var(--sc-line)' }}
    >
      {items.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.end}
          className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[10px] font-semibold"
          style={({ isActive }) => ({
            color: isActive ? 'var(--sc-primary)' : 'var(--sc-muted)',
            background: isActive ? 'var(--sc-primary-50)' : 'transparent',
          })}
        >
          <it.icon size={18} />
          {it.label}
        </NavLink>
      ))}
    </nav>
  );
}
