import { ENTREPRENEUR, AI_HOME_MESSAGES } from '../../data/entrepreneur';
import KpiCard from '../../components/KpiCard';
import AiMessageStrip from '../../components/AiMessageStrip';
import { formatGHS } from '../../store/useShowcaseStore';
import { TrendingUp, Wallet, Activity, Heart } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, Tooltip } from 'recharts';
import { BUSINESSES } from '../../data/businesses';

export default function Home() {
  const me = BUSINESSES.find((b) => b.id === ENTREPRENEUR.businessId)!;
  return (
    <div className="p-4 space-y-4 pb-6">
      <header className="flex items-center justify-between">
        <div>
          <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            Welcome back
          </div>
          <h1 className="text-xl font-bold">{ENTREPRENEUR.name}</h1>
          <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            {ENTREPRENEUR.business} · {ENTREPRENEUR.location}
          </div>
        </div>
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-white text-sm"
          style={{ background: 'var(--sc-primary)' }}
        >
          AM
        </div>
      </header>

      <AiMessageStrip messages={AI_HOME_MESSAGES.slice(0, 2)} />

      <div className="grid grid-cols-2 gap-3">
        <KpiCard label="Today's sales" value={formatGHS(ENTREPRENEUR.todaySales)} accent="green" />
        <KpiCard label="This month" value={formatGHS(ENTREPRENEUR.monthlyRevenue)} hint={`+${ENTREPRENEUR.growthTrend}% vs last`} accent="gold" />
        <KpiCard label="Expenses" value={formatGHS(ENTREPRENEUR.monthlyExpenses)} />
        <KpiCard label="Profit" value={formatGHS(ENTREPRENEUR.monthlyProfit)} hint="38% margin" />
      </div>

      <div className="sc-card p-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--sc-muted)' }}>
              Growth trend
            </div>
            <div className="text-lg font-bold flex items-center gap-1.5" style={{ color: 'var(--sc-primary)' }}>
              <TrendingUp size={18} /> +{ENTREPRENEUR.growthTrend}%
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
              Cash flow
            </div>
            <div className="text-sm font-bold" style={{ color: 'var(--sc-success)' }}>
              {ENTREPRENEUR.cashFlowStatus}
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={120}>
          <AreaChart data={me.monthly}>
            <defs>
              <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(276 52% 22%)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="hsl(276 52% 22%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip />
            <Area type="monotone" dataKey="revenue" stroke="hsl(276 52% 22%)" strokeWidth={2} fill="url(#g1)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="sc-card p-4">
          <div className="flex items-center gap-1.5 mb-1" style={{ color: 'var(--sc-muted)' }}>
            <Heart size={14} />
            <span className="text-xs font-medium uppercase">Business health</span>
          </div>
          <div className="text-2xl font-bold">{ENTREPRENEUR.healthScore}/100</div>
          <div className="text-xs" style={{ color: 'var(--sc-success)' }}>
            Strong
          </div>
        </div>
        <div className="sc-card p-4">
          <div className="flex items-center gap-1.5 mb-1" style={{ color: 'var(--sc-muted)' }}>
            <Wallet size={14} />
            <span className="text-xs font-medium uppercase">Financing</span>
          </div>
          <div className="text-2xl font-bold">{formatGHS(ENTREPRENEUR.financingBalance)}</div>
          <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            Next payment in {ENTREPRENEUR.nextPaymentDays} days
          </div>
        </div>
      </div>

      <div className="sc-card p-4 flex items-center gap-3">
        <Activity size={20} style={{ color: 'var(--sc-gold)' }} />
        <p className="text-sm" style={{ color: 'var(--sc-ink)' }}>
          {AI_HOME_MESSAGES[3]}
        </p>
      </div>
    </div>
  );
}
