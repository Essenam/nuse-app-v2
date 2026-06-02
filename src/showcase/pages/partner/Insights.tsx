import { PORTFOLIO_INSIGHTS } from '../../data/insights';
import InsightCard from '../../components/InsightCard';
import { Sparkles } from 'lucide-react';

export default function Insights() {
  return (
    <div className="p-6 lg:p-8 space-y-4">
      <header className="flex items-center gap-2">
        <Sparkles size={22} style={{ color: 'var(--sc-gold)' }} />
        <div>
          <h1 className="text-2xl font-bold">AI Portfolio Insights</h1>
          <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
            Patterns and recommendations from your portfolio's daily activity.
          </p>
        </div>
      </header>
      <div className="grid md:grid-cols-2 gap-4">
        {PORTFOLIO_INSIGHTS.map((i) => (
          <InsightCard key={i.id} {...i} />
        ))}
      </div>
    </div>
  );
}
