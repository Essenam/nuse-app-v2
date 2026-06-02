import { Link } from 'react-router-dom';
import { Wallet, GraduationCap, Sparkles, AlertTriangle, Award, UserPlus } from 'lucide-react';
import { Alert, AlertType } from '../data/alerts';
import { getBusiness } from '../data/businesses';

const icons: Record<AlertType, React.ComponentType<{ size?: number }>> = {
  payment: Wallet,
  lesson: GraduationCap,
  insight: Sparkles,
  risk: AlertTriangle,
  milestone: Award,
  onboarding: UserPlus,
};
const colors: Record<AlertType, string> = {
  payment: 'var(--sc-success)',
  lesson: 'var(--sc-primary)',
  insight: 'var(--sc-gold)',
  risk: 'var(--sc-danger)',
  milestone: 'var(--sc-success)',
  onboarding: 'var(--sc-primary)',
};

function fmtTime(h: number) {
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function AlertRow({ alert }: { alert: Alert }) {
  const Icon = icons[alert.type];
  const b = getBusiness(alert.businessId);
  return (
    <Link
      to={`/showcase/partner/portfolio/${alert.businessId}`}
      className="flex items-start gap-3 p-3 rounded-lg hover:bg-[#fbfaf6] transition-colors"
    >
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: 'var(--sc-primary-50)', color: colors[alert.type] }}
      >
        <Icon size={15} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm">
          <span className="font-semibold">{b?.name}</span>{' '}
          <span style={{ color: 'var(--sc-muted)' }}>· {alert.text}</span>
        </div>
        <div className="text-[11px] mt-0.5" style={{ color: 'var(--sc-muted)' }}>
          {fmtTime(alert.hoursAgo)}
          {alert.severity === 'high' && (
            <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold" style={{ background: '#f8dcd6', color: '#7d2a1d' }}>HIGH</span>
          )}
        </div>
      </div>
    </Link>
  );
}

export default function ActivityFeed({ alerts }: { alerts: Alert[] }) {
  return (
    <div className="sc-card p-2 divide-y" style={{ borderColor: 'var(--sc-line)' }}>
      {alerts.map((a) => (
        <AlertRow key={a.id} alert={a} />
      ))}
    </div>
  );
}
