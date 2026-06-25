import { Home, PenSquare, GraduationCap, User, Shield } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { SpeakButton } from '@/components/SpeakButton';

export default function BottomNav() {
  useLanguage();
  const { isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const tabs = [
    { path: '/record', icon: PenSquare, label: 'record' },
    { path: '/home', icon: Home, label: 'home' },
    { path: '/learn', icon: GraduationCap, label: 'learn' },
    { path: '/you', icon: User, label: 'you' },
    ...(isAdmin ? [{ path: '/admin', icon: Shield, label: 'admin' }] : []),
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {tabs.map(({ path, icon: Icon, label }) => {
          const active = location.pathname === path;
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center justify-center min-w-[56px] min-h-[48px] gap-0.5 transition-colors ${
                active ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{t(label)}</span>
              <SpeakButton
                textKey={label}
                className="w-5 h-5 bg-transparent hover:bg-primary/10 mt-0.5"
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
