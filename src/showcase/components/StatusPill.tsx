import { Status } from '../data/businesses';

const map = {
  healthy: { bg: 'hsl(142 45% 92%)', fg: 'hsl(142 45% 25%)', label: 'Healthy' },
  monitor: { bg: 'hsl(35 80% 92%)', fg: 'hsl(35 92% 28%)', label: 'Monitor' },
  attention: { bg: 'hsl(4 74% 92%)', fg: 'hsl(4 74% 32%)', label: 'Attention' },
} as const;

export default function StatusPill({ status, label }: { status: Status; label?: string }) {
  const m = map[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: m.bg, color: m.fg }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.fg }} />
      {label ?? m.label}
    </span>
  );
}
