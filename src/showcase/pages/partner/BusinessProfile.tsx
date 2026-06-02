import { useParams, Link } from 'react-router-dom';
import { getBusiness } from '../../data/businesses';
import { formatGHS } from '../../store/useShowcaseStore';
import StatusPill from '../../components/StatusPill';
import KpiCard from '../../components/KpiCard';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';
import { ArrowLeft, MapPin, Users, Calendar } from 'lucide-react';

export default function BusinessProfile() {
  const { businessId } = useParams();
  const b = getBusiness(businessId || '');
  if (!b) return <div className="p-8">Not found.</div>;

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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Financing" value={formatGHS(b.financingAmount)} hint={`${formatGHS(b.financingOutstanding)} outstanding`} />
        <KpiCard label="Repayment compliance" value={`${b.repaymentCompliance}%`} accent="green" />
        <KpiCard label="Health score" value={`${b.healthScore}/100`} accent="gold" />
        <KpiCard label="Growth (YoY)" value={`${b.growthTrend >= 0 ? '+' : ''}${b.growthTrend}%`} />
      </div>

      <div className="sc-card p-5">
        <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
          Revenue · Expenses · Profit · Cash flow — 12 months
        </div>
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart data={b.monthly}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => formatGHS(v)} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="revenue" fill="#09423A" radius={[3, 3, 0, 0]} />
            <Bar dataKey="expenses" fill="#C9B271" radius={[3, 3, 0, 0]} />
            <Line type="monotone" dataKey="profit" stroke="#0b574c" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="cashflow" stroke="#c14a3a" strokeWidth={2} strokeDasharray="4 4" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="sc-card p-5">
          <h3 className="text-xs font-bold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            Repayment
          </h3>
          <div className="text-2xl font-bold">{formatGHS(b.financingOutstanding)}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--sc-muted)' }}>
            of {formatGHS(b.financingAmount)} financed
          </div>
          <div className="mt-3 h-2 rounded-full" style={{ background: 'var(--sc-primary-50)' }}>
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.round(((b.financingAmount - b.financingOutstanding) / b.financingAmount) * 100)}%`,
                background: 'var(--sc-primary)',
              }}
            />
          </div>
          <div className="mt-3 text-sm">
            Next payment <strong>{formatGHS(b.monthlyPayment)}</strong> in {b.nextPaymentDays} days.
          </div>
        </div>
        <div className="sc-card p-5">
          <h3 className="text-xs font-bold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            Impact
          </h3>
          <div className="space-y-2 text-sm">
            <ImpactRow label="Jobs supported" value={b.impact.jobsCreated.toString()} />
            <ImpactRow label="Women employed" value={b.womenEmployed.toString()} />
            {b.impact.co2AvoidedKg && <ImpactRow label="CO₂ avoided" value={`${b.impact.co2AvoidedKg.toLocaleString()} kg`} />}
            {b.impact.wasteDivertedKg && <ImpactRow label="Waste diverted" value={`${b.impact.wasteDivertedKg.toLocaleString()} kg`} />}
            {b.impact.householdsServed && <ImpactRow label="Households served" value={b.impact.householdsServed.toString()} />}
          </div>
        </div>
      </div>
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
