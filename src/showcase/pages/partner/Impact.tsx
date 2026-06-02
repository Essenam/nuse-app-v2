import { BUSINESSES } from '../../data/businesses';
import KpiCard from '../../components/KpiCard';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Leaf } from 'lucide-react';

export default function Impact() {
  const jobs = BUSINESSES.reduce((s, b) => s + b.employees, 0);
  const women = BUSINESSES.reduce((s, b) => s + b.womenEmployed, 0);
  const expanded = BUSINESSES.filter((b) => b.growthTrend > 15).length;
  const co2 = BUSINESSES.reduce((s, b) => s + (b.impact.co2AvoidedKg || 0), 0);
  const waste = BUSINESSES.reduce((s, b) => s + (b.impact.wasteDivertedKg || 0), 0);
  const households = BUSINESSES.reduce((s, b) => s + (b.impact.householdsServed || 0), 0);
  const avgGrowth = Math.round(BUSINESSES.reduce((s, b) => s + b.growthTrend, 0) / BUSINESSES.length);

  const perBiz = BUSINESSES.map((b) => ({
    name: b.name.split(' ')[0],
    Jobs: b.employees,
    Women: b.womenEmployed,
  }));

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header className="flex items-center gap-2">
        <Leaf size={22} style={{ color: 'var(--sc-success)' }} />
        <div>
          <h1 className="text-2xl font-bold">Impact Dashboard</h1>
          <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
            Aggregated social and environmental impact across the portfolio.
          </p>
        </div>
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
          Jobs supported per business
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={perBiz}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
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
