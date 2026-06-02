import { PIPELINE } from '../../data/pipeline';
import { ResponsiveContainer, LineChart, Line } from 'recharts';
import { Sparkles, UserPlus, MapPin } from 'lucide-react';
import KpiCard from '../../components/KpiCard';
import { formatGHS } from '../../store/useShowcaseStore';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

const READINESS_MAP = {
  ready:    { bg: '#e3f4ec', fg: '#1d6b48', label: 'Ready' },
  almost:   { bg: '#fbeed2', fg: '#8a5b14', label: 'Almost ready' },
  building: { bg: '#eef0ee', fg: '#6b766f', label: 'Building track record' },
};

export default function Pipeline() {
  const ready = PIPELINE.filter((p) => p.readiness === 'ready').length;
  const totalRequested = PIPELINE.reduce((s, p) => s + p.requestedAmount, 0);
  const avgScore = Math.round(PIPELINE.reduce((s, p) => s + p.nuseScore, 0) / PIPELINE.length);

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header className="flex items-center gap-2">
        <UserPlus size={22} style={{ color: 'var(--sc-primary)' }} />
        <div>
          <h1 className="text-2xl font-bold">Financing Pipeline</h1>
          <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
            Pre-qualified entrepreneurs ready to enter your portfolio.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="In pipeline" value={PIPELINE.length} />
        <KpiCard label="Ready now" value={ready} accent="green" />
        <KpiCard label="Total requested" value={formatGHS(totalRequested)} accent="gold" />
        <KpiCard label="Avg. NUSE Score" value={avgScore} hint="Across pipeline" />
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        {PIPELINE.map((p) => {
          const m = READINESS_MAP[p.readiness];
          return (
            <div key={p.id} className="sc-card p-5">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <div className="font-semibold">{p.business}</div>
                  <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
                    {p.name} · {p.sector}
                  </div>
                  <div className="text-[11px] mt-1 flex items-center gap-1" style={{ color: 'var(--sc-muted)' }}>
                    <MapPin size={11} /> {p.location}
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded" style={{ background: m.bg, color: m.fg }}>{m.label}</span>
              </div>

              <div className="flex items-center gap-4 mt-3">
                <div>
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--sc-primary)' }}>
                    <Sparkles size={11} /> NUSE Score
                  </div>
                  <div className="text-2xl font-bold" style={{ color: 'var(--sc-primary)' }}>{p.nuseScore}</div>
                  <div className="text-[11px]" style={{ color: 'var(--sc-muted)' }}>{p.daysTracked} days tracked</div>
                </div>
                <div className="flex-1" style={{ height: 56 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={p.spark.map((v, i) => ({ i, v }))}>
                      <Line type="monotone" dataKey="v" stroke="#09423A" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                <Stat label="Requested" value={formatGHS(p.requestedAmount)} />
                <Stat label="Monthly rev." value={formatGHS(p.monthlyRevenue)} />
                <Stat label="Growth" value={`+${p.growthTrend}%`} />
              </div>

              <div className="flex gap-2 mt-4 items-center flex-wrap">
                <button
                  className="sc-btn text-xs px-3 py-1.5"
                  onClick={() => comingSoonToast(`Pre-qualification for ${p.business}`)}
                >
                  Pre-qualify
                </button>
                <button
                  className="sc-btn-ghost text-xs px-3 py-1.5"
                  onClick={() => comingSoonToast('Full entrepreneur profile')}
                >
                  View profile
                </button>
                <ComingSoonBadge variant="soon" size="xs" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md p-2" style={{ background: 'var(--sc-ivory)' }}>
      <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--sc-muted)' }}>{label}</div>
      <div className="font-semibold text-xs">{value}</div>
    </div>
  );
}
