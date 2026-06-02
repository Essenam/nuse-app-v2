import { BUSINESSES } from '../../data/businesses';
import StatusPill from '../../components/StatusPill';
import { formatGHS } from '../../store/useShowcaseStore';
import { AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import KpiCard from '../../components/KpiCard';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

export default function Risk() {
  const sorted = [...BUSINESSES].sort((a, b) => a.healthScore - b.healthScore);

  // Risk score distribution
  const buckets = [
    { range: '0-40', count: 0 },
    { range: '40-60', count: 0 },
    { range: '60-75', count: 0 },
    { range: '75-90', count: 0 },
    { range: '90-100', count: 0 },
  ];
  BUSINESSES.forEach((b) => {
    const h = b.healthScore;
    const idx = h < 40 ? 0 : h < 60 ? 1 : h < 75 ? 2 : h < 90 ? 3 : 4;
    buckets[idx].count++;
  });

  const signals = [
    { level: 'high' as const,   bizId: 'shebuild',     text: 'SheBuild Construction · 6 weeks of negative cash flow · payment due in 2 days' },
    { level: 'medium' as const, bizId: 'fresh-foods',  text: 'Fresh Foods Processing · Inventory growing 1.5× faster than sales' },
    { level: 'medium' as const, bizId: 'fresh-foods',  text: 'Fresh Foods Processing · 3 missed daily bookkeeping entries this week' },
    { level: 'low' as const,    bizId: 'ecopack',      text: 'EcoPack Solutions · Transportation costs up 10% this month' },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Risk & Performance</h1>
        <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
          Early-warning view across the portfolio.
        </p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="High severity" value={signals.filter((s) => s.level === 'high').length} accent="green" />
        <KpiCard label="Medium severity" value={signals.filter((s) => s.level === 'medium').length} accent="gold" />
        <KpiCard label="Low severity" value={signals.filter((s) => s.level === 'low').length} />
        <KpiCard label="Healthy" value={BUSINESSES.filter((b) => b.status === 'healthy').length} hint={`Of ${BUSINESSES.length}`} />
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="sc-card p-5">
          <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            Risk score distribution
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={buckets}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
              <XAxis dataKey="range" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#09423A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="sc-card p-5">
          <h2 className="text-sm font-bold uppercase mb-3 flex items-center gap-2" style={{ color: 'var(--sc-warning)' }}>
            <AlertTriangle size={16} /> Active risk signals
          </h2>
          <div className="space-y-2 text-sm">
            {signals.map((s, i) => (
              <Signal key={i} level={s.level} text={s.text} />
            ))}
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-sm font-bold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>Watchlist</h2>
        <div className="grid md:grid-cols-3 gap-3">
          {sorted.slice(0, 3).map((b) => (
            <div key={b.id} className="sc-card p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-bold">{b.name}</div>
                <StatusPill status={b.status} />
              </div>
              <div className="text-xs mb-3" style={{ color: 'var(--sc-muted)' }}>
                {b.owner} · {b.sector}
              </div>
              <Row label="Outstanding" value={formatGHS(b.financingOutstanding)} />
              <Row label="Next payment" value={`in ${b.nextPaymentDays} days`} />
              <Row label="Repayment compliance" value={`${b.repaymentCompliance}%`} />
              <Row label="Health score" value={`${b.healthScore}/100`} />
              <Row label="Last activity" value={`${b.lastActivityDays} day(s) ago`} />
              <div className="mt-3 flex items-center gap-2 flex-wrap">
                <button
                  className="sc-btn-ghost text-xs px-3 py-1.5"
                  onClick={() => comingSoonToast(`Check-in scheduling with ${b.owner}`)}
                >
                  Schedule check-in
                </button>
                <ComingSoonBadge variant="soon" size="xs" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm py-1.5 border-b last:border-0" style={{ borderColor: 'var(--sc-line)' }}>
      <span style={{ color: 'var(--sc-muted)' }}>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

function Signal({ level, text }: { level: 'low' | 'medium' | 'high'; text: string }) {
  const color = level === 'high' ? 'var(--sc-danger)' : level === 'medium' ? 'var(--sc-warning)' : 'var(--sc-muted)';
  return (
    <div className="flex items-start gap-2 p-2 rounded-lg" style={{ background: 'var(--sc-ivory)' }}>
      <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: color }} />
      <span>{text}</span>
    </div>
  );
}
