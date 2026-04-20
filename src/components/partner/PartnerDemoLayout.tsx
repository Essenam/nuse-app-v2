// Layout shell for the MFI partner demo. Sidebar nav (Dashboard / Clients / Loans / Impact /
// Tour), top-right language toggle + "Live demo" badge. Wraps every demo page so MFIs see a
// consistent product chrome that mirrors the real partner workspace.

import { NavLink, Outlet, useSearchParams, Link } from 'react-router-dom';
import { LayoutDashboard, Users, Building2, BarChart3, MapPin, ExternalLink, Eye } from 'lucide-react';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import PartnerDemoLanguageToggle from '@/components/partner/PartnerDemoLanguageToggle';
import { Badge } from '@/components/ui/badge';

export default function PartnerDemoLayout() {
  const [params] = useSearchParams();
  const partnerName = params.get('for')?.trim();
  const { language } = useLanguage(); // re-render on language change so labels refresh

  // preserve `?for=` across nav inside the demo
  const qs = partnerName ? `?for=${encodeURIComponent(partnerName)}` : '';

  const NAV = [
    { to: `/partner-demo${qs}`,         end: true,  label: t('pd_nav_dashboard'), icon: LayoutDashboard },
    { to: `/partner-demo/clients${qs}`,  end: false, label: t('pd_nav_clients'),   icon: Users },
    { to: `/partner-demo/loans${qs}`,    end: false, label: t('pd_nav_loans'),     icon: Building2 },
    { to: `/partner-demo/impact${qs}`,   end: false, label: t('pd_nav_impact'),    icon: BarChart3 },
    { to: `/partner-demo/tour${qs}`,         end: false, label: t('pd_nav_tour'),         icon: MapPin },
    { to: `/partner-demo/live-preview${qs}`, end: false, label: t('pd_nav_live_preview'), icon: Eye },
  ];

  return (
    <div className="min-h-screen bg-background flex" key={language /* refresh nav on lang flip */}>
      <aside className="w-60 shrink-0 border-r bg-card hidden md:flex flex-col">
        <div className="p-4 border-b">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">NUSE</p>
          <p className="font-bold truncate">{partnerName || t('pd_default_partner')}</p>
          <Badge variant="secondary" className="mt-2 text-[10px]">{t('pd_demo_badge')}</Badge>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 bg-card border-b z-30 px-3 py-2 flex items-center justify-between">
        <p className="font-semibold truncate">{partnerName || t('pd_default_partner')}</p>
        <PartnerDemoLanguageToggle />
      </div>

      <main className="flex-1 min-w-0 pt-12 md:pt-0 pb-24 md:pb-0">
        <div className="hidden md:flex justify-end px-6 pt-4">
          <PartnerDemoLanguageToggle />
        </div>
        <div className="max-w-6xl mx-auto p-4 md:p-6">
          <Outlet />
        </div>

        {/* Mobile bottom nav */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-card border-t z-30 grid grid-cols-6">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-[10px] ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </main>
    </div>
  );
}
