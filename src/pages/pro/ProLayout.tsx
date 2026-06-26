import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, BookOpen, FileBarChart, Package, User, LogOut, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const NAV = [
  { to: '/pro', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/pro/learn', label: 'Apprendre', icon: BookOpen },
  { to: '/pro/reports', label: 'Rapports', icon: FileBarChart },
  { to: '/pro/inventory', label: 'Stock', icon: Package },
  { to: '/pro/profile', label: 'Profil', icon: User },
];

export default function ProLayout() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 shrink-0 border-r bg-card flex-col fixed inset-y-0 left-0 z-20">
        <div className="p-4 border-b flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <div>
            <p className="font-bold text-sm">Nuse Pro</p>
            <p className="text-xs text-muted-foreground truncate max-w-[140px]">{profile?.name}</p>
          </div>
        </div>
        <nav className="flex-1 p-2 space-y-0.5">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent'
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-2 border-t">
          <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start gap-2 text-muted-foreground">
            <LogOut className="w-4 h-4" /> Se deconnecter
          </Button>
        </div>
      </aside>

      {/* Content area */}
      <div className="md:ml-56 pb-20 md:pb-0">
        {/* Mobile header */}
        <div className="md:hidden sticky top-0 z-10 bg-card border-b px-4 py-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="font-bold text-sm">Nuse Pro</span>
        </div>
        {/* Desktop/tablet top bar */}
        <div className="hidden md:flex items-center justify-between border-b bg-card px-6 py-3 sticky top-0 z-10">
          <p className="text-sm text-muted-foreground">
            Bonjour, <span className="font-medium text-foreground">{profile?.name?.split(' ')[0]}</span>
          </p>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1.5 text-muted-foreground">
            <LogOut className="w-3.5 h-3.5" /> Se deconnecter
          </Button>
        </div>
        <main className="p-4 md:p-6 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-card border-t z-30 flex">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 flex-1 py-2 text-[10px] transition-colors ${
                isActive ? 'text-primary' : 'text-muted-foreground'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
