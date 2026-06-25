import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, CreditCard, BarChart3, Bell, Settings, HelpCircle, LogOut, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { getMyOrg } from '@/lib/mfiApi';

const NAV = [
  { to: '/partner', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/partner/clients', label: 'Clients', icon: Users },
  { to: '/partner/payments', label: 'Payments', icon: CreditCard },
  { to: '/partner/loans', label: 'Loans', icon: Building2 },
  { to: '/partner/reports', label: 'Reports', icon: BarChart3 },
  { to: '/partner/alerts', label: 'Alerts', icon: Bell },
  { to: '/partner/settings', label: 'Settings', icon: Settings },
  { to: '/partner/help', label: 'Help', icon: HelpCircle },
];

export default function PartnerLayout() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { data: org } = useQuery({ queryKey: ['my-org'], queryFn: getMyOrg });

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r bg-card hidden md:flex flex-col">
        <div className="p-4 border-b">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">MFI Partner</p>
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
          <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start gap-2">
            <LogOut className="w-4 h-4" /> Log out
          </Button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 bg-card border-b z-30 px-3 py-2 flex items-center justify-between">
        <p className="font-semibold truncate">{org?.name ?? 'Partner'}</p>
        <Button variant="ghost" size="sm" onClick={handleLogout}><LogOut className="w-4 h-4" /></Button>
      </div>

      {/* Main */}
      <main className="flex-1 min-w-0 pt-12 md:pt-0 pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto p-4 md:p-6">
          <Outlet />
        </div>
        {/* Mobile bottom nav */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-card border-t z-30 grid grid-cols-5">
          {NAV.slice(0, 5).map((item) => (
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
