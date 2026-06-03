import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Menu, X, LayoutDashboard, Briefcase, AlertTriangle, Leaf, FileText, Network,
} from 'lucide-react';
import logo from '@/assets/logo.png';
import { useShowcaseLang } from '../i18n';

export default function PartnerMobileNav() {
  const [open, setOpen] = useState(false);
  const { tr } = useShowcaseLang();

  const ITEMS = [
    { to: '/showcase/partner',             label: tr('Overview', 'Vue d’ensemble'),         icon: LayoutDashboard, end: true },
    { to: '/showcase/partner/portfolio',   label: tr('Portfolio', 'Portefeuille'),           icon: Briefcase },
    { to: '/showcase/partner/risk-alerts', label: tr('Risk & Alerts', 'Risques et alertes'), icon: AlertTriangle },
    { to: '/showcase/partner/growth',      label: tr('Impact & Learning', 'Impact et formation'), icon: Leaf },
    { to: '/showcase/partner/reports',     label: tr('Reports', 'Rapports'),                 icon: FileText },
    { to: '/showcase/ecosystem',           label: tr('Ecosystem', 'Écosystème'),             icon: Network },
  ];

  return (
    <>
      <div
        className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b"
        style={{ background: '#fff', borderColor: 'var(--sc-line)' }}
      >
        <Link to="/showcase" className="flex items-center gap-2">
          <img src={logo} alt="Nuse" className="w-7 h-7 object-contain rounded-md" draggable={false} />
          <div>
            <div className="font-bold text-sm leading-none">Nuse</div>
            <div className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--sc-muted)' }}>
              {tr('Partner', 'Partenaire')}
            </div>
          </div>
        </Link>
        <button
          onClick={() => setOpen(true)}
          className="p-2 rounded-lg border"
          style={{ borderColor: 'var(--sc-line)' }}
          aria-label={tr('Open menu', 'Ouvrir le menu')}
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
              <div className="font-bold">{tr('Partner menu', 'Menu partenaire')}</div>
              <button
                onClick={() => setOpen(false)}
                className="p-2 rounded-lg border"
                style={{ borderColor: 'var(--sc-line)' }}
                aria-label={tr('Close menu', 'Fermer le menu')}
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-0.5">
              {ITEMS.map((it) => (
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
          </aside>
        </div>
      )}
    </>
  );
}
