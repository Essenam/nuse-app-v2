import { NavLink } from 'react-router-dom';
import { Home, BookOpen, BarChart3, Wallet, GraduationCap, Shield } from 'lucide-react';

const items = [
  { to: '/showcase/app', label: 'Home', icon: Home, end: true },
  { to: '/showcase/app/bookkeeping', label: 'Books', icon: BookOpen },
  { to: '/showcase/app/insights', label: 'Insights', icon: BarChart3 },
  { to: '/showcase/app/financing', label: 'Loan', icon: Wallet },
  { to: '/showcase/app/learn', label: 'Learn', icon: GraduationCap },
  { to: '/showcase/app/transparency', label: 'Share', icon: Shield },
];

export default function BottomNavEntrepreneur() {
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
