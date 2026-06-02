import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, AlertTriangle, Leaf, FileText, Network,
} from 'lucide-react';

type Item = { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean };

const ITEMS: Item[] = [
  { to: '/showcase/partner',             label: 'Overview',         icon: LayoutDashboard, end: true },
  { to: '/showcase/partner/portfolio',   label: 'Portfolio',        icon: Briefcase },
  { to: '/showcase/partner/risk-alerts', label: 'Risk & Alerts',    icon: AlertTriangle },
  { to: '/showcase/partner/growth',      label: 'Impact & Learning', icon: Leaf },
  { to: '/showcase/partner/reports',     label: 'Reports',          icon: FileText },
];

export default function SidebarPartner() {
  return (
    <aside
      className="w-64 shrink-0 hidden md:flex flex-col p-4 border-r overflow-y-auto"
      style={{ background: '#fff', borderColor: 'var(--sc-line)', minHeight: '100vh', maxHeight: '100vh' }}
    >
      <Link to="/showcase" className="flex items-center gap-2 px-2 py-2 mb-3">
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

      <div className="flex flex-col gap-0.5">
        {ITEMS.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
            style={({ isActive }) => ({
              background: isActive ? 'var(--sc-primary-50)' : 'transparent',
              color: isActive ? 'var(--sc-primary)' : 'var(--sc-ink)',
            })}
          >
            <it.icon size={16} />
            {it.label}
          </NavLink>
        ))}

        <div className="mt-2 pt-2 border-t" style={{ borderColor: 'var(--sc-line)' }}>
          <NavLink
            to="/showcase/ecosystem"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium"
            style={({ isActive }) => ({
              background: isActive ? 'var(--sc-primary-50)' : 'transparent',
              color: isActive ? 'var(--sc-primary)' : 'var(--sc-muted)',
            })}
          >
            <Network size={16} />
            Ecosystem
          </NavLink>
        </div>
      </div>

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
