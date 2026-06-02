import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Menu, X, LayoutDashboard, Briefcase, Sparkles, AlertTriangle, Leaf, HandHeart, Network,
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

export default function PartnerMobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div
        className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b"
        style={{ background: '#fff', borderColor: 'var(--sc-line)' }}
      >
        <Link to="/showcase" className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-md flex items-center justify-center font-bold text-white text-sm"
            style={{ background: 'var(--sc-primary)' }}
          >
            N
          </div>
          <div>
            <div className="font-bold text-sm leading-none">Nuse</div>
            <div className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--sc-muted)' }}>
              Partner
            </div>
          </div>
        </Link>
        <button
          onClick={() => setOpen(true)}
          className="p-2 rounded-lg border"
          style={{ borderColor: 'var(--sc-line)' }}
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
      </div>

      {open && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0"
            style={{ background: 'rgba(0,0,0,.4)' }}
            onClick={() => setOpen(false)}
          />
          <aside
            className="relative ml-auto w-72 h-full overflow-y-auto p-4 flex flex-col"
            style={{ background: '#fff' }}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="font-bold">Partner menu</div>
              <button
                onClick={() => setOpen(false)}
                className="p-2 rounded-lg border"
                style={{ borderColor: 'var(--sc-line)' }}
                aria-label="Close menu"
              >
                <X size={16} />
              </button>
            </div>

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
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium"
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
          </aside>
        </div>
      )}
    </>
  );
}
