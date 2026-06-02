import { BUSINESSES } from '../../data/businesses';
import KpiCard from '../../components/KpiCard';
import { formatGHS } from '../../store/useShowcaseStore';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Briefcase, TrendingUp, Wallet, Users, HandHeart, Sparkles } from 'lucide-react';
import InsightCard from '../../components/InsightCard';
import { PORTFOLIO_INSIGHTS } from '../../data/insights';

export default function Overview() {
  const totalPortfolio = BUSINESSES.reduce((s, b) => s + b.financingAmount, 0);
  const outstanding = BUSINESSES.reduce((s, b) => s + b.financingOutstanding, 0);
  const avgGrowth = Math.round(BUSINESSES.reduce((s, b) => s + b.growthTrend, 0) / BUSINESSES.length);
  const repaymentRate = Math.round(BUSINESSES.reduce((s, b) => s + b.repaymentCompliance, 0) / BUSINESSES.length);
  const needsAttention = BUSINESSES.filter((b) => b.status !== 'healthy').length;
  const jobs = BUSINESSES.reduce((s, b) => s + b.employees, 0);
  const women = BUSINESSES.reduce((s, b) => s + b.womenEmployed, 0);

  // monthly portfolio revenue
  const months = BUSINESSES[0].monthly.map((m, i) => ({
    month: m.month,
    revenue: BUSINESSES.reduce((s, b) => s + b.monthly[i].revenue, 0),
    profit: BUSINESSES.reduce((s, b) => s + b.monthly[i].profit, 0),
  }));

  const sectorAgg = Object.entries(
    BUSINESSES.reduce<Record<string, number>>((acc, b) => {
      acc[b.sector] = (acc[b.sector] || 0) + b.financingOutstanding;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const sectorColors = ['#09423A', '#C9B271', '#0b574c', '#a6924f', '#d7c89a'];

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Portfolio Overview</h1>
        <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
          Live view of the businesses you support and their performance.
        </p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Businesses supported" value={BUSINESSES.length} icon={<Briefcase size={16} />} />
        <KpiCard label="Portfolio value" value={formatGHS(totalPortfolio)} accent="green" />
        <KpiCard label="Outstanding" value={formatGHS(outstanding)} icon={<Wallet size={16} />} />
        <KpiCard label="Avg. revenue growth" value={`+${avgGrowth}%`} accent="gold" icon={<TrendingUp size={16} />} />
        <KpiCard label="Repayment rate" value={`${repaymentRate}%`} hint="Last 12 months" />
        <KpiCard label="Needs attention" value={needsAttention} hint="Of 5 businesses" />
        <KpiCard label="Jobs supported" value={jobs} icon={<Users size={16} />} />
        <KpiCard label="Women employed" value={women} icon={<HandHeart size={16} />} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="sc-card p-5 lg:col-span-2">
          <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            Portfolio revenue — last 12 months
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={months}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => formatGHS(v)} />
              <Line type="monotone" dataKey="revenue" stroke="#09423A" strokeWidth={2.5} dot={false} name="Revenue" />
              <Line type="monotone" dataKey="profit" stroke="#C9B271" strokeWidth={2.5} dot={false} name="Profit" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="sc-card p-5">
          <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            Sector allocation
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={sectorAgg} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={3}>
                {sectorAgg.map((_, i) => (
                  <Cell key={i} fill={sectorColors[i % sectorColors.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v: number) => formatGHS(v)} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={18} style={{ color: 'var(--sc-gold)' }} />
          <h2 className="text-lg font-bold">AI portfolio insights</h2>
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          {PORTFOLIO_INSIGHTS.slice(0, 4).map((i) => (
            <InsightCard key={i.id} {...i} />
          ))}
        </div>
      </div>
    </div>
  );
}
