import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, CreditCard, BarChart3, Bell, Settings, HelpCircle, LogOut, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { getMyOrg } from '@/lib/mfiApi';
import { useState } from 'react';
import { getPartnerLang, pt } from '@/lib/partnerI18n';
import { setLanguage, t } from '@/lib/i18n';

function buildNav(_lang: 'fr' | 'en') {
  return [
    { to: '/partner', label: pt('dashboard'), icon: LayoutDashboard, end: true },
    { to: '/partner/clients', label: pt('clients'), icon: Users },
    { to: '/partner/payments', label: pt('payments'), icon: CreditCard },
    { to: '/partner/loans', label: pt('loans'), icon: Building2 },
    { to: '/partner/reports', label: pt('reports'), icon: BarChart3 },
    { to: '/partner/alerts', label: pt('alerts'), icon: Bell },
    { to: '/partner/settings', label: pt('settings'), icon: Settings },
    { to: '/partner/help', label: pt('help'), icon: HelpCircle },
  ];
}

export default function PartnerLayout() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { data: org } = useQuery({ queryKey: ['my-org'], queryFn: getMyOrg });
  const [lang, setLang] = useState<'fr' | 'en'>(getPartnerLang);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const toggleLang = () => {
    const next = lang === 'fr' ? 'en' : 'fr';
    setLanguage(next);
    setLang(next);
  };

  const NAV = buildNav(lang);

  return (
    <div className="min-h-dvh bg-background flex">
      {/* Sidebar — desktop only */}
      <aside className="w-60 shrink-0 border-r bg-card hidden md:flex flex-col">
        <div className="p-4 border-b">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">{pt('mfiPartner')}</p>
          <p className="font-bold truncate">{org?.name ?? 'Loading…'}</p>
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
        <div className="p-2 border-t space-y-1">
          <div className="px-3 py-2 text-xs text-muted-foreground truncate">{profile?.name}</div>
          <div className="flex items-center gap-1 px-3 pb-1">
            <button
              onClick={toggleLang}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
            >
              {lang === 'fr' ? 'English' : 'Français'}
            </button>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start gap-2">
            <LogOut className="w-4 h-4" /> {pt('logOut')}
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <div className="md:hidden fixed top-0 inset-x-0 bg-card border-b z-30 px-3 py-2 flex items-center justify-between">
          <p className="font-semibold truncate">{org?.name ?? 'Partner'}</p>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLang}
              className="text-xs text-muted-foreground hover:text-foreground border border-border rounded px-2 py-0.5"
            >
              {lang === 'fr' ? 'EN' : 'FR'}
            </button>
            <Button variant="ghost" size="icon" aria-label={t('logout')} onClick={handleLogout} className="h-8 w-8">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1 p-4 pt-6 md:p-6 mt-[52px] md:mt-0 pb-24 md:pb-6">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>

        {/* Mobile bottom nav — full scrollable */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-card border-t z-30 flex overflow-x-auto">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 px-3 text-[10px] flex-shrink-0 min-w-[60px] transition-colors ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span className="truncate max-w-[56px] text-center">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
