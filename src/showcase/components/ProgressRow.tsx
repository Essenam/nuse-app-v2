export default function ProgressRow({ value, color }: { value: number; color?: string }) {
  return (
    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--sc-primary-50)' }}>
      <div
        className="h-full rounded-full"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color || 'var(--sc-primary)' }}
      />
    </div>
  );
}
