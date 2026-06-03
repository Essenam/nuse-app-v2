import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getBusiness } from '../../data/businesses';
import { formatGHS } from '../../store/useShowcaseStore';
import StatusPill from '../../components/StatusPill';
import KpiCard from '../../components/KpiCard';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  BarChart, LineChart, AreaChart, Area,
} from 'recharts';
import { ArrowLeft, MapPin, Users, Calendar, Check, X, Leaf } from 'lucide-react';
import ScoreBreakdownCard from '../../components/ScoreBreakdown';
import { getScoreBreakdown } from '../../data/scoreBreakdown';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

type Tab = 'financials' | 'repayment' | 'impact';

export default function BusinessProfile() {
  const { businessId } = useParams();
  const b = getBusiness(businessId || '');
  const [tab, setTab] = useState<Tab>('financials');
  if (!b) return <div className="p-8">Not found.</div>;

  const score = getScoreBreakdown(b.id);

  // Mock 12-row amortization
  const monthsArr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const schedule = monthsArr.map((m, i) => {
    const due = b.monthlyPayment;
    const paid = i < 7 ? (b.repaymentCompliance < 75 && i % 3 === 0 ? 0 : due) : i === 7 ? Math.round(due * 0.6) : 0;
    const status: 'paid' | 'partial' | 'missed' | 'upcoming' = i > 7 ? 'upcoming' : paid === 0 ? 'missed' : paid < due ? 'partial' : 'paid';
    return { month: m, due, paid, status };
  });

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <Link to="/showcase/partner/portfolio" className="text-sm font-semibold flex items-center gap-1" style={{ color: 'var(--sc-primary)' }}>
        <ArrowLeft size={14} /> Back to portfolio
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{b.name}</h1>
          <div className="text-sm mt-1" style={{ color: 'var(--sc-muted)' }}>
            {b.owner} · {b.industry}
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs" style={{ color: 'var(--sc-muted)' }}>
            <span className="flex items-center gap-1"><MapPin size={12} /> {b.location}</span>
            <span className="flex items-center gap-1"><Calendar size={12} /> {b.yearsOperating} yrs operating</span>
            <span className="flex items-center gap-1"><Users size={12} /> {b.employees} employees ({b.womenEmployed} women)</span>
          </div>
        </div>
        <StatusPill status={b.status} />
      </header>

      <div className="grid lg:grid-cols-[1fr_280px] gap-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 h-fit">
          <KpiCard label="Financing" value={formatGHS(b.financingAmount)} hint={`${formatGHS(b.financingOutstanding)} outstanding`} />
          <KpiCard label="Repayment compliance" value={`${b.repaymentCompliance}%`} accent="green" />
          <KpiCard label="Health score" value={`${b.healthScore}/100`} accent="gold" />
          <KpiCard label="Growth (YoY)" value={`${b.growthTrend >= 0 ? '+' : ''}${b.growthTrend}%`} />
        </div>
        <ScoreBreakdownCard data={score} compact />
      </div>

      <div className="flex gap-1 border-b" style={{ borderColor: 'var(--sc-line)' }}>
        {(['financials', 'repayment', 'impact'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-4 py-2.5 text-sm font-semibold capitalize transition-colors relative"
            style={{ color: tab === t ? 'var(--sc-primary)' : 'var(--sc-muted)' }}
          >
            {t}
            {tab === t && (
              <span
                className="absolute bottom-0 left-2 right-2 h-0.5 rounded-t"
                style={{ background: 'var(--sc-primary)' }}
              />
            )}
          </button>
        ))}
      </div>

      {tab === 'financials' && (
        <div className="sc-card p-5">
          <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            Revenue · Expenses · Profit · Cash flow - 12 months
          </div>
          <ResponsiveContainer width="100%" height={340}>
            <ComposedChart data={b.monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => formatGHS(v)} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="revenue" fill="hsl(276 52% 22%)" radius={[3, 3, 0, 0]} />
              <Bar dataKey="expenses" fill="hsl(8 45% 70%)" radius={[3, 3, 0, 0]} />
              <Line type="monotone" dataKey="profit" stroke="hsl(276 52% 32%)" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="cashflow" stroke="hsl(4 74% 52%)" strokeWidth={2} strokeDasharray="4 4" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {tab === 'repayment' && (
        <div className="grid lg:grid-cols-[1fr_360px] gap-4">
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              12-month repayment schedule
            </div>
            <div className="grid grid-cols-[60px_1fr_1fr_90px] text-xs font-bold uppercase pb-2 border-b" style={{ color: 'var(--sc-muted)', borderColor: 'var(--sc-line)' }}>
              <div>Month</div><div>Due</div><div>Paid</div><div className="text-right">Status</div>
            </div>
            {schedule.map((r, i) => (
              <div key={i} className="grid grid-cols-[60px_1fr_1fr_90px] text-sm py-2 border-b items-center" style={{ borderColor: 'var(--sc-line)' }}>
                <div className="font-semibold">{r.month}</div>
                <div>{formatGHS(r.due)}</div>
                <div>{r.paid > 0 ? formatGHS(r.paid) : '-'}</div>
                <div className="text-right">
                  <StatusBadge status={r.status} />
                </div>
              </div>
            ))}
          </div>
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              On-time payment rate (rolling)
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={schedule.map((r, i) => ({ m: r.month, rate: Math.max(50, b.repaymentCompliance - (i % 3) * 4) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="m" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} domain={[40, 100]} />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Line type="monotone" dataKey="rate" stroke="hsl(276 52% 22%)" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
            <div className="mt-3 text-sm">
              Next payment <strong>{formatGHS(b.monthlyPayment)}</strong> in {b.nextPaymentDays} days.
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button
                className="sc-btn-ghost text-xs px-3 py-1.5"
                onClick={() => comingSoonToast('Recording payments')}
              >
                Record payment
              </button>
              <ComingSoonBadge variant="soon" size="xs" />
            </div>
          </div>
        </div>
      )}

      {tab === 'impact' && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="sc-card p-5">
            <div className="flex items-center gap-1.5 mb-3">
              <Leaf size={16} style={{ color: 'var(--sc-success)' }} />
              <h3 className="text-xs font-bold uppercase" style={{ color: 'var(--sc-muted)' }}>Impact</h3>
            </div>
            <div className="space-y-2 text-sm">
              <ImpactRow label="Jobs supported" value={b.impact.jobsCreated.toString()} />
              <ImpactRow label="Women employed" value={b.womenEmployed.toString()} />
              {b.impact.co2AvoidedKg && <ImpactRow label="CO₂ avoided" value={`${b.impact.co2AvoidedKg.toLocaleString()} kg`} />}
              {b.impact.wasteDivertedKg && <ImpactRow label="Waste diverted" value={`${b.impact.wasteDivertedKg.toLocaleString()} kg`} />}
              {b.impact.householdsServed && <ImpactRow label="Households served" value={b.impact.householdsServed.toString()} />}
            </div>
            <div className="flex gap-2 mt-4">
              {['SDG 5', 'SDG 8', 'SDG 12', 'SDG 13'].map((s) => (
                <span key={s} className="text-[10px] font-bold px-2 py-1 rounded" style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)' }}>{s}</span>
              ))}
            </div>
          </div>
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              Cumulative impact over time
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart
                data={monthsArr.map((m, i) => ({
                  m,
                  CO2: Math.round(((b.impact.co2AvoidedKg || 0) / 12) * (i + 1)),
                  jobs: Math.round((b.employees / 12) * (i + 1)),
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="m" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area type="monotone" dataKey="CO2" stroke="hsl(142 45% 42%)" fill="hsl(142 45% 42%)22" strokeWidth={2} name="CO₂ kg" />
                <Area type="monotone" dataKey="jobs" stroke="hsl(276 52% 22%)" fill="hsl(276 52% 22%)22" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

function ImpactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b py-2 last:border-0" style={{ borderColor: 'var(--sc-line)' }}>
      <span style={{ color: 'var(--sc-muted)' }}>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: 'paid' | 'partial' | 'missed' | 'upcoming' }) {
  const m = {
    paid:     { bg: 'hsl(142 45% 92%)', fg: 'hsl(142 45% 25%)', icon: Check, label: 'Paid' },
    partial:  { bg: 'hsl(35 80% 92%)', fg: 'hsl(35 92% 28%)', icon: Check, label: 'Partial' },
    missed:   { bg: 'hsl(4 74% 92%)', fg: 'hsl(4 74% 32%)', icon: X,     label: 'Missed' },
    upcoming: { bg: 'hsl(276 15% 94%)', fg: 'hsl(276 12% 42%)', icon: Calendar, label: 'Upcoming' },
  }[status];
  const Icon = m.icon;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold" style={{ background: m.bg, color: m.fg }}>
      <Icon size={10} /> {m.label}
    </span>
  );
}
