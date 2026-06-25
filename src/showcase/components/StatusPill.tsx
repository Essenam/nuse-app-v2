import { Status } from '../data/businesses';
import { useShowcaseLang } from '../i18n';

const map = {
  healthy: { bg: 'hsl(142 45% 92%)', fg: 'hsl(142 45% 25%)' },
  monitor: { bg: 'hsl(35 80% 92%)', fg: 'hsl(35 92% 28%)' },
  attention: { bg: 'hsl(4 74% 92%)', fg: 'hsl(4 74% 32%)' },
} as const;

export default function StatusPill({ status, label }: { status: Status; label?: string }) {
  const m = map[status];
  const { tr } = useShowcaseLang();
  const labels: Record<Status, string> = {
    healthy: tr('Healthy', 'En forme'),
    monitor: tr('Monitor', 'À surveiller'),
    attention: tr('Attention', 'Attention'),
  };
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: m.bg, color: m.fg }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.fg }} />
      {label ?? labels[status]}
    </span>
  );
}
