import { Link } from 'react-router-dom';
import { Wallet, GraduationCap, Sparkles, AlertTriangle, Award, UserPlus } from 'lucide-react';
import { Alert, AlertType, useAlertText } from '../data/alerts';
import { getBusiness } from '../data/businesses';
import { useShowcaseLang } from '../i18n';

const icons: Record<AlertType, typeof Wallet> = {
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

function useFmtTime() {
  const { tr } = useShowcaseLang();
  return (h: number) => {
    if (h < 1) return tr('just now', 'à l’instant');
    if (h < 24) return tr(`${h}h ago`, `il y a ${h}h`);
    const d = Math.round(h / 24);
    return tr(`${d}d ago`, `il y a ${d}j`);
  };
}

export function AlertRow({ alert }: { alert: Alert }) {
  const Icon = icons[alert.type];
  const b = getBusiness(alert.businessId);
  const fmtTime = useFmtTime();
  const alertText = useAlertText();
  const { tr } = useShowcaseLang();
  return (
    <Link
      to={`/showcase/partner/portfolio/${alert.businessId}`}
      className="flex items-start gap-3 p-3 rounded-lg hover:bg-[hsl(30_33%_95%)] transition-colors"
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
          <span style={{ color: 'var(--sc-muted)' }}>· {alertText(alert)}</span>
        </div>
        <div className="text-[11px] mt-0.5" style={{ color: 'var(--sc-muted)' }}>
          {fmtTime(alert.hoursAgo)}
          {alert.severity === 'high' && (
            <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold" style={{ background: 'hsl(4 74% 92%)', color: 'hsl(4 74% 32%)' }}>
              {tr('HIGH', 'HAUT')}
            </span>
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
