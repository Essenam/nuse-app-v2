import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, Sparkles, AlertTriangle, Leaf, HandHeart, Network,
  Bell, GraduationCap, FileText, UserPlus,
} from 'lucide-react';

type Item = { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Overview',
    items: [
      { to: '/showcase/partner',         label: 'Overview',          icon: LayoutDashboard, end: true },
      { to: '/showcase/partner/alerts',  label: 'Alerts & Activity', icon: Bell },
      { to: '/showcase/ecosystem',       label: 'Ecosystem',         icon: Network },
    ],
  },
  {
    title: 'Portfolio',
    items: [
      { to: '/showcase/partner/portfolio', label: 'Portfolio',   icon: Briefcase },
      { to: '/showcase/partner/pipeline',  label: 'Pipeline',    icon: UserPlus },
      { to: '/showcase/partner/insights',  label: 'Insights',    icon: Sparkles },
    ],
  },
  {
    title: 'Support & Growth',
    items: [
      { to: '/showcase/partner/support',  label: 'Coaching & Support',   icon: HandHeart },
      { to: '/showcase/partner/learning', label: 'Learning Engagement',  icon: GraduationCap },
      { to: '/showcase/partner/impact',   label: 'Impact',               icon: Leaf },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/showcase/partner/risk',    label: 'Risk & Performance', icon: AlertTriangle },
      { to: '/showcase/partner/reports', label: 'Reports',            icon: FileText },
    ],
  },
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

      <div className="flex flex-col gap-4">
        {GROUPS.map((g) => (
          <div key={g.title} className="flex flex-col gap-0.5">
            <div
              className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--sc-muted)' }}
            >
              {g.title}
            </div>
            {g.items.map((it) => (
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
          </div>
        ))}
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
