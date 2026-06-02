import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, Sparkles, AlertTriangle, Leaf, HandHeart, Network,
} from 'lucide-react';

const items = [
  { to: '/showcase/partner', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/showcase/partner/portfolio', label: 'Portfolio', icon: Briefcase },
  { to: '/showcase/partner/insights', label: 'AI Insights', icon: Sparkles },
  { to: '/showcase/partner/risk', label: 'Risk & Performance', icon: AlertTriangle },
  { to: '/showcase/partner/impact', label: 'Impact', icon: Leaf },
  { to: '/showcase/partner/support', label: 'Coaching & Support', icon: HandHeart },
  { to: '/showcase/ecosystem', label: 'Ecosystem', icon: Network },
];

export default function SidebarPartner() {
  return (
    <aside
      className="w-64 shrink-0 hidden md:flex flex-col gap-1 p-4 border-r"
      style={{ background: '#fff', borderColor: 'var(--sc-line)', minHeight: '100vh' }}
    >
      <Link to="/showcase" className="flex items-center gap-2 px-2 py-3 mb-2">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white"
          style={{ background: 'var(--sc-primary)' }}
        >
          N
        </div>
        <div>
          <div className="font-bold text-base leading-none">Nuse</div>
          <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--sc-muted)' }}>
            Partner Dashboard
          </div>
        </div>
      </Link>
      {items.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.end}
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors`
          }
          style={({ isActive }) => ({
            background: isActive ? 'var(--sc-primary-50)' : 'transparent',
            color: isActive ? 'var(--sc-primary)' : 'var(--sc-ink)',
          })}
        >
          <it.icon size={17} />
          {it.label}
        </NavLink>
      ))}
      <div className="mt-auto p-3 rounded-xl" style={{ background: 'var(--sc-primary-50)' }}>
        <div className="text-xs font-semibold" style={{ color: 'var(--sc-primary)' }}>
          Demo environment
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--sc-muted)' }}>
          Sample data — not a real portfolio.
        </p>
      </div>
    </aside>
  );
}
