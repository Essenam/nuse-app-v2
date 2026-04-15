import { Home, PenSquare, GraduationCap, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';

const tabs = [
  { path: '/', icon: Home, label: 'home' },
  { path: '/record', icon: PenSquare, label: 'record' },
  { path: '/learn', icon: GraduationCap, label: 'learn' },
  { path: '/you', icon: User, label: 'you' },
];

export default function BottomNav() {
  const { language: _ } = useLanguage(); // subscribe to language changes
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {tabs.map(({ path, icon: Icon, label }) => {
          const active = location.pathname === path;
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center justify-center min-w-[64px] min-h-[48px] gap-0.5 transition-colors ${
                active ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <Icon className="w-6 h-6" />
              <span className="text-xs font-medium">{t(label)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
