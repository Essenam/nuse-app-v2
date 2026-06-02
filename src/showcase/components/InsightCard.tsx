export default function InsightCard({
  title,
  body,
  metric,
  tone,
  action,
}: {
  title: string;
  body: string;
  metric?: string;
  tone: 'positive' | 'warning' | 'neutral';
  action?: string;
}) {
  const toneColor =
    tone === 'positive' ? 'var(--sc-success)' : tone === 'warning' ? 'var(--sc-warning)' : 'var(--sc-primary)';
  return (
    <div className="sc-card p-5 flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <h4 className="font-semibold text-base" style={{ color: 'var(--sc-ink)' }}>
          {title}
        </h4>
        {metric && (
          <span
            className="px-2 py-1 rounded-md text-xs font-bold whitespace-nowrap"
            style={{ background: 'var(--sc-primary-50)', color: toneColor }}
          >
            {metric}
          </span>
        )}
      </div>
      <p className="text-sm leading-relaxed" style={{ color: 'var(--sc-muted)' }}>
        {body}
      </p>
      {action && (
        <div
          className="text-xs font-semibold mt-1 pt-2 border-t"
          style={{ color: 'var(--sc-primary)', borderColor: 'var(--sc-line)' }}
        >
          → {action}
        </div>
      )}
    </div>
  );
}
