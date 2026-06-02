import { Status } from '../data/businesses';

const map = {
  healthy: { bg: '#e3f4ec', fg: '#1d6b48', label: 'Healthy' },
  monitor: { bg: '#fbeed2', fg: '#8a5b14', label: 'Monitor' },
  attention: { bg: '#f8dcd6', fg: '#7d2a1d', label: 'Attention' },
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
