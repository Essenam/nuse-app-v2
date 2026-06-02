import { BUSINESSES } from '../../data/businesses';
import KpiCard from '../../components/KpiCard';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line, AreaChart, Area, Legend,
} from 'recharts';
import { Leaf } from 'lucide-react';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

const SDGS = [
  { id: 5,  label: 'Gender Equality',     color: '#ff3a21' },
  { id: 8,  label: 'Decent Work',         color: '#a21942' },
  { id: 12, label: 'Responsible Consumption', color: '#bf8b2e' },
  { id: 13, label: 'Climate Action',      color: '#3f7e44' },
];

export default function Impact() {
  const jobs = BUSINESSES.reduce((s, b) => s + b.employees, 0);
  const women = BUSINESSES.reduce((s, b) => s + b.womenEmployed, 0);
  const expanded = BUSINESSES.filter((b) => b.growthTrend > 15).length;
  const co2 = BUSINESSES.reduce((s, b) => s + (b.impact.co2AvoidedKg || 0), 0);
  const waste = BUSINESSES.reduce((s, b) => s + (b.impact.wasteDivertedKg || 0), 0);
  const households = BUSINESSES.reduce((s, b) => s + (b.impact.householdsServed || 0), 0);
  const avgGrowth = Math.round(BUSINESSES.reduce((s, b) => s + b.growthTrend, 0) / BUSINESSES.length);

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyImpact = months.map((m, i) => ({
    month: m,
    CO2: Math.round((co2 / 12) * (i + 1)),
    waste: Math.round((waste / 12) * (i + 1)),
    jobs: Math.round((jobs / 12) * (i + 1)),
  }));

  const perBiz = BUSINESSES.map((b) => ({
    name: b.name.split(' ')[0],
    Jobs: b.employees,
    Women: b.womenEmployed,
  }));

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Leaf size={22} style={{ color: 'var(--sc-success)' }} />
          <div>
            <h1 className="text-2xl font-bold">Impact Dashboard</h1>
            <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
              Aggregated social and environmental impact across the portfolio.
            </p>
          </div>
        </div>
        <button
          className="sc-btn-ghost text-xs px-3 py-1.5 inline-flex items-center gap-2"
          onClick={() => comingSoonToast('Impact data export')}
        >
          Export <ComingSoonBadge variant="soon" size="xs" />
        </button>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Jobs created" value={jobs} accent="green" />
        <KpiCard label="Women employed" value={women} accent="gold" />
        <KpiCard label="Businesses expanded" value={expanded} hint="Growth > 15%" />
        <KpiCard label="Avg. revenue growth" value={`+${avgGrowth}%`} />
        <KpiCard label="CO₂ avoided" value={`${co2.toLocaleString()} kg`} />
        <KpiCard label="Waste diverted" value={`${waste.toLocaleString()} kg`} />
        <KpiCard label="Households served" value={households} />
        <KpiCard label="Portfolio success rate" value="94%" accent="green" />
      </div>

      <div className="sc-card p-5">
        <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
          SDG alignment
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {SDGS.map((s) => (
            <div key={s.id} className="rounded-xl p-4 flex items-center gap-3 text-white" style={{ background: s.color }}>
              <div className="text-3xl font-bold">{s.id}</div>
              <div className="text-xs leading-tight">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="sc-card p-5">
          <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            Cumulative CO₂ avoided
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthlyImpact}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => `${v.toLocaleString()} kg`} />
              <Area type="monotone" dataKey="CO2" stroke="#2f9e6b" fill="#2f9e6b33" strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="sc-card p-5">
          <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            Jobs supported over time
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={monthlyImpact}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="jobs" stroke="#09423A" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="sc-card p-5">
        <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
          Jobs supported per business
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={perBiz}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Jobs" fill="#09423A" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Women" fill="#C9B271" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="sc-card p-5">
        <h2 className="text-sm font-bold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
          Communities served
        </h2>
        <p className="text-sm">
          Portfolio activity reaches <strong>{households}+ households</strong> across{' '}
          <strong>{new Set(BUSINESSES.map((b) => b.location)).size} cities in Ghana</strong>, with environmental savings
          equivalent to taking <strong>~{Math.round(co2 / 4600)} cars off the road</strong> for a year.
        </p>
      </div>
    </div>
  );
}
