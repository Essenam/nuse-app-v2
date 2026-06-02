import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Briefcase, User } from 'lucide-react';

export default function ViewSwitcher() {
  const loc = useLocation();
  const nav = useNavigate();
  const isPartner = loc.pathname.startsWith('/showcase/partner');
  const isEntre = loc.pathname.startsWith('/showcase/app');
  if (!isPartner && !isEntre) return null;

  return (
    <div
      className="fixed top-4 right-4 z-50 flex items-center gap-1 p-1 rounded-full shadow-lg"
      style={{ background: '#fff', border: '1px solid var(--sc-line)' }}
    >
      <button
        onClick={() => nav('/showcase/app')}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-colors"
        style={{
          background: isEntre ? 'var(--sc-primary)' : 'transparent',
          color: isEntre ? '#fff' : 'var(--sc-ink)',
        }}
      >
        <User size={14} /> Entrepreneur
      </button>
      <button
        onClick={() => nav('/showcase/partner')}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-colors"
        style={{
          background: isPartner ? 'var(--sc-primary)' : 'transparent',
          color: isPartner ? '#fff' : 'var(--sc-ink)',
        }}
      >
        <Briefcase size={14} /> Partner
      </button>
      <Link
        to="/showcase"
        className="px-3 py-1.5 text-xs font-medium"
        style={{ color: 'var(--sc-muted)' }}
      >
        Exit
      </Link>
    </div>
  );
}
