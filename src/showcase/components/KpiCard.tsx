import { ReactNode } from 'react';

export default function KpiCard({
  label,
  value,
  hint,
  icon,
  accent,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  accent?: 'gold' | 'green' | 'neutral';
}) {
  const bg =
    accent === 'gold'
      ? 'linear-gradient(135deg,hsl(8 50% 92%),hsl(8 50% 86%))'
      : accent === 'green'
      ? 'linear-gradient(135deg,hsl(276 52% 22%),hsl(276 52% 32%))'
      : '#fff';
  const fg = accent === 'green' ? '#fff' : 'var(--sc-ink)';
  const mutedFg = accent === 'green' ? 'rgba(255,255,255,.7)' : 'var(--sc-muted)';

  return (
    <div
      className="p-4 rounded-2xl flex flex-col gap-1"
      style={{
        background: bg,
        border: accent === 'neutral' || !accent ? '1px solid var(--sc-line)' : 'none',
        color: fg,
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide" style={{ color: mutedFg }}>
          {label}
        </span>
        {icon}
      </div>
      <div className="text-2xl font-bold" style={{ color: fg }}>
        {value}
      </div>
      {hint && (
        <div className="text-xs" style={{ color: mutedFg }}>
          {hint}
        </div>
      )}
    </div>
  );
}
