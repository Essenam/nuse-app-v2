import { Sparkles } from 'lucide-react';
import { ScoreBreakdown as SB } from '../data/scoreBreakdown';

export default function ScoreBreakdownCard({ data, compact }: { data: SB; compact?: boolean }) {
  return (
    <div
      className="sc-card p-5"
      style={{ background: 'linear-gradient(135deg, #fdfbf3, #f4ead0)' }}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-1.5">
            <Sparkles size={14} style={{ color: 'var(--sc-primary)' }} />
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--sc-primary)' }}>
              NUSE Score
            </span>
          </div>
          <div className="text-4xl font-bold mt-1" style={{ color: 'var(--sc-primary)' }}>
            {data.total}
          </div>
        </div>
        {!compact && (
          <div className="text-right text-[11px]" style={{ color: 'var(--sc-muted)' }}>
            Computed from<br />portfolio data
          </div>
        )}
      </div>
      <div className="space-y-2 pt-3 border-t" style={{ borderColor: 'rgba(9,66,58,.15)' }}>
        {data.components.map((c) => (
          <div key={c.label}>
            <div className="flex justify-between text-xs">
              <span style={{ color: 'var(--sc-ink)' }}>{c.label}</span>
              <span className="font-bold" style={{ color: 'var(--sc-primary)' }}>{c.value}%</span>
            </div>
            <div className="h-1.5 mt-1 rounded-full overflow-hidden" style={{ background: 'rgba(9,66,58,.1)' }}>
              <div
                className="h-full"
                style={{ width: `${c.value}%`, background: 'var(--sc-primary)' }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
