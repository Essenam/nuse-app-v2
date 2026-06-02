import { BUSINESSES } from '../../data/businesses';
import StatusPill from '../../components/StatusPill';
import { formatGHS } from '../../store/useShowcaseStore';
import { AlertTriangle } from 'lucide-react';

export default function Risk() {
  const sorted = [...BUSINESSES].sort((a, b) => a.healthScore - b.healthScore);
  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Risk & Performance</h1>
        <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
          Early-warning view across the portfolio.
        </p>
      </header>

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
          </div>
        ))}
      </div>

      <div className="sc-card p-5">
        <h2 className="text-sm font-bold uppercase mb-3 flex items-center gap-2" style={{ color: 'var(--sc-warning)' }}>
          <AlertTriangle size={16} /> Active risk signals
        </h2>
        <div className="space-y-2 text-sm">
          <Signal level="high" text="SheBuild Construction · 6 weeks of negative cash flow · payment due in 2 days" />
          <Signal level="medium" text="Fresh Foods Processing · Inventory growing 1.5× faster than sales" />
          <Signal level="medium" text="Fresh Foods Processing · 3 missed daily bookkeeping entries this week" />
          <Signal level="low" text="EcoPack Solutions · Transportation costs up 10% this month" />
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
