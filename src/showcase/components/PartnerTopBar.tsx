import { Search, Filter } from 'lucide-react';
import ComingSoonBadge from './ComingSoonBadge';

export type Period = '30d' | '90d' | '12mo';

export default function PartnerTopBar({
  period,
  onPeriodChange,
  search,
  onSearchChange,
  rightSlot,
}: {
  period?: Period;
  onPeriodChange?: (p: Period) => void;
  search?: string;
  onSearchChange?: (s: string) => void;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div
      className="sticky top-0 z-10 flex flex-wrap items-center gap-3 px-6 lg:px-8 py-3 border-b backdrop-blur"
      style={{ borderColor: 'var(--sc-line)', background: 'rgba(244,243,238,.85)' }}
    >
      {onSearchChange && (
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border min-w-[220px]"
          style={{ borderColor: 'var(--sc-line)' }}
        >
          <Search size={14} style={{ color: 'var(--sc-muted)' }} />
          <input
            value={search || ''}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search businesses, owners…"
            className="bg-transparent outline-none text-sm flex-1"
          />
        </div>
      )}

      <button
        className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border"
        style={{ borderColor: 'var(--sc-line)', color: 'var(--sc-ink)' }}
        title="Filtering is in development"
      >
        <Filter size={13} /> All sectors
      </button>
      <button
        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border"
        style={{ borderColor: 'var(--sc-line)', color: 'var(--sc-ink)' }}
        title="Filtering is in development"
      >
        All regions
      </button>
      <ComingSoonBadge variant="preview" size="xs" label="Filters preview" />

      {onPeriodChange && (
        <div
          className="ml-auto inline-flex rounded-lg p-1 border bg-white"
          style={{ borderColor: 'var(--sc-line)' }}
        >
          {(['30d', '90d', '12mo'] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => onPeriodChange(p)}
              className="px-3 py-1 text-xs font-semibold rounded-md transition-colors"
              style={{
                background: period === p ? 'var(--sc-primary)' : 'transparent',
                color: period === p ? '#fff' : 'var(--sc-ink)',
              }}
            >
              {p}
            </button>
          ))}
        </div>
      )}
      {rightSlot}
    </div>
  );
}
