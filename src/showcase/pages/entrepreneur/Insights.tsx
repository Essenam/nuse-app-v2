import { ENTREPRENEUR_INSIGHTS } from '../../data/insights';
import InsightCard from '../../components/InsightCard';
import { BUSINESSES } from '../../data/businesses';
import { ENTREPRENEUR } from '../../data/entrepreneur';
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, CartesianGrid } from 'recharts';

export default function Insights() {
  const me = BUSINESSES.find((b) => b.id === ENTREPRENEUR.businessId)!;
  return (
    <div className="p-4 space-y-4 pb-6">
      <header>
        <h1 className="text-xl font-bold">Business Insights</h1>
        <p className="text-xs" style={{ color: 'var(--sc-muted)' }}>
          Plain-language summaries from your daily activity.
        </p>
      </header>

      <div className="sc-card p-4">
        <div className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--sc-muted)' }}>
          Revenue vs expenses — 12 months
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={me.monthly}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip />
            <Bar dataKey="revenue" fill="#09423A" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expenses" fill="#C9B271" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {ENTREPRENEUR_INSIGHTS.map((i) => (
        <InsightCard key={i.id} {...i} />
      ))}
    </div>
  );
}
