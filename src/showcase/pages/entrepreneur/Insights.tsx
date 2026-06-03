import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  Area,
  AreaChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { ENTREPRENEUR_INSIGHTS } from '../../data/insights';
import InsightCard from '../../components/InsightCard';
import { BUSINESSES } from '../../data/businesses';
import { ENTREPRENEUR } from '../../data/entrepreneur';

type Period = '1M' | '3M' | '6M' | '12M' | 'YTD';
const PERIODS: Period[] = ['1M', '3M', '6M', '12M', 'YTD'];
const MONTH_IDX: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

const SALES_CATEGORIES = [
  { key: 'Wholesale', share: 0.42, trend: 0.08 },
  { key: 'Retail', share: 0.28, trend: 0.03 },
  { key: 'Custom orders', share: 0.18, trend: 0.14 },
  { key: 'Online', share: 0.12, trend: 0.22 },
];

const EXPENSE_CATEGORIES = [
  { key: 'Inventory', share: 0.38, trend: 0.04 },
  { key: 'Transportation', share: 0.18, trend: 0.10 },
  { key: 'Salaries', share: 0.20, trend: 0.01 },
  { key: 'Rent', share: 0.09, trend: 0.0 },
  { key: 'Utilities', share: 0.06, trend: 0.02 },
  { key: 'Marketing', share: 0.05, trend: -0.05 },
  { key: 'Other', share: 0.04, trend: 0.0 },
];

const formatCfa = (n: number) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' CFA';

const formatCompact = (n: number) => {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (Math.abs(n) >= 1_000) return Math.round(n / 1_000) + 'k';
  return String(Math.round(n));
};

function sliceMonths<T extends { month: string }>(data: T[], period: Period): T[] {
  if (period === '12M') return data;
  if (period === 'YTD') {
    const nowMonth = new Date().getMonth();
    return data.slice(0, nowMonth + 1);
  }
  const n = period === '1M' ? 1 : period === '3M' ? 3 : 6;
  return data.slice(-n);
}

export default function Insights() {
  const me = BUSINESSES.find((b) => b.id === ENTREPRENEUR.businessId)!;
  const [period, setPeriod] = useState<Period>('3M');

  const { current, previous } = useMemo(() => {
    const cur = sliceMonths(me.monthly, period);
    const len = cur.length;
    const all = me.monthly;
    const curStart = all.length - cur.length;
    const prev = all.slice(Math.max(0, curStart - len), curStart);
    return { current: cur, previous: prev };
  }, [me.monthly, period]);

  const totals = useMemo(() => {
    const sum = (arr: typeof current, key: 'revenue' | 'expenses' | 'profit') =>
      arr.reduce((a, b) => a + (b as any)[key], 0);
    const cRev = sum(current, 'revenue');
    const cExp = sum(current, 'expenses');
    const cPro = sum(current, 'profit');
    const pRev = sum(previous, 'revenue') || cRev;
    const pExp = sum(previous, 'expenses') || cExp;
    const pPro = sum(previous, 'profit') || cPro;
    const pct = (c: number, p: number) => (p === 0 ? 0 : ((c - p) / Math.abs(p)) * 100);
    return {
      revenue: { value: cRev, delta: pct(cRev, pRev) },
      expenses: { value: cExp, delta: pct(cExp, pExp) },
      profit: { value: cPro, delta: pct(cPro, pPro) },
      margin: { value: cRev ? (cPro / cRev) * 100 : 0, delta: pct(cPro / (cRev || 1), pPro / (pRev || 1)) },
    };
  }, [current, previous]);

  const salesBreakdown = useMemo(
    () =>
      SALES_CATEGORIES.map((c) => ({
        ...c,
        amount: totals.revenue.value * c.share,
        delta: c.trend * 100,
      })),
    [totals.revenue.value]
  );

  const expenseBreakdown = useMemo(
    () =>
      EXPENSE_CATEGORIES.map((c) => ({
        ...c,
        amount: totals.expenses.value * c.share,
        delta: c.trend * 100,
      })),
    [totals.expenses.value]
  );

  const watchExpense = useMemo(
    () => [...expenseBreakdown].sort((a, b) => b.delta - a.delta)[0],
    [expenseBreakdown]
  );

  return (
    <div className="p-4 space-y-4 pb-6">
      <header className="space-y-2">
        <div>
          <h1 className="text-xl font-bold">Business Insights</h1>
          <p className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            Plain-language summaries from your daily activity.
          </p>
        </div>
        <div
          className="inline-flex rounded-lg p-1 gap-1"
          style={{ background: 'var(--sc-ivory)', border: '1px solid var(--sc-line)' }}
        >
          {PERIODS.map((p) => {
            const active = p === period;
            return (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className="px-3 py-1 text-xs font-semibold rounded-md transition"
                style={{
                  background: active ? 'var(--sc-primary)' : 'transparent',
                  color: active ? '#fff' : 'var(--sc-muted)',
                }}
              >
                {p}
              </button>
            );
          })}
        </div>
      </header>

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3">
        <KpiCard label="Revenue" value={formatCfa(totals.revenue.value)} delta={totals.revenue.delta} positiveIsGood />
        <KpiCard label="Expenses" value={formatCfa(totals.expenses.value)} delta={totals.expenses.delta} positiveIsGood={false} />
        <KpiCard label="Profit" value={formatCfa(totals.profit.value)} delta={totals.profit.delta} positiveIsGood />
        <KpiCard label="Margin" value={totals.margin.value.toFixed(0) + '%'} delta={totals.margin.delta} positiveIsGood />
      </div>

      {/* Trend chart */}
      <div className="sc-card p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
            Revenue vs expenses
          </div>
          <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--sc-muted)' }}>
            <LegendDot color="var(--sc-primary)" /> Revenue
            <LegendDot color="var(--sc-danger)" /> Expenses
          </div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={current} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={formatCompact} width={48} />
            <Tooltip formatter={(v: number) => formatCfa(v)} />
            <Line type="monotone" dataKey="revenue" stroke="var(--sc-primary)" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            <Line type="monotone" dataKey="expenses" stroke="var(--sc-danger)" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Profit area */}
      <div className="sc-card p-4">
        <div className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--sc-muted)' }}>
          Profit trend
        </div>
        <ResponsiveContainer width="100%" height={120}>
          <AreaChart data={current} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--sc-gold)" stopOpacity={0.55} />
                <stop offset="100%" stopColor="var(--sc-gold)" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={formatCompact} width={48} />
            <Tooltip formatter={(v: number) => formatCfa(v)} />
            <Area type="monotone" dataKey="profit" stroke="var(--sc-gold)" strokeWidth={2} fill="url(#profitFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Sales by category */}
      <BreakdownCard
        title="What's driving your sales"
        subtitle="Which channels brought money in this period"
        rows={salesBreakdown}
        total={totals.revenue.value}
        barColor="var(--sc-primary)"
      />

      {/* Expenses by category */}
      <BreakdownCard
        title="Where your money is going"
        subtitle={`Biggest area: ${expenseBreakdown[0].key}. Watch: ${watchExpense.key} (${watchExpense.delta > 0 ? '+' : ''}${watchExpense.delta.toFixed(0)}%)`}
        rows={expenseBreakdown}
        total={totals.expenses.value}
        barColor="var(--sc-danger)"
      />

      {/* Best / worst */}
      <div className="sc-card p-4 space-y-2">
        <div className="text-xs font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
          Rhythm of your week
        </div>
        <div className="flex items-start gap-3">
          <div
            className="px-2 py-1 rounded-md text-xs font-bold"
            style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-success)' }}
          >
            Best
          </div>
          <p className="text-sm" style={{ color: 'var(--sc-ink)' }}>
            Fridays are your strongest sales day — about <strong>14,500 CFA</strong> on average.
          </p>
        </div>
        <div className="flex items-start gap-3">
          <div
            className="px-2 py-1 rounded-md text-xs font-bold"
            style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-warning)' }}
          >
            Slow
          </div>
          <p className="text-sm" style={{ color: 'var(--sc-ink)' }}>
            Tuesdays are quietest. A small promo or market visit could lift the day.
          </p>
        </div>
      </div>

      {/* AI insight cards */}
      <div className="space-y-3 pt-2">
        <div className="text-xs font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
          AI takeaways
        </div>
        {ENTREPRENEUR_INSIGHTS.map((i) => (
          <InsightCard key={i.id} {...i} />
        ))}
      </div>
    </div>
  );
}

function LegendDot({ color }: { color: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="w-2 h-2 rounded-full inline-block" style={{ background: color }} />
    </span>
  );
}

function KpiCard({
  label,
  value,
  delta,
  positiveIsGood,
}: {
  label: string;
  value: string;
  delta: number;
  positiveIsGood: boolean;
}) {
  const good = positiveIsGood ? delta >= 0 : delta <= 0;
  const flat = Math.abs(delta) < 0.5;
  const color = flat ? 'var(--sc-muted)' : good ? 'var(--sc-success)' : 'var(--sc-danger)';
  const Icon = flat ? Minus : delta >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="sc-card p-3">
      <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
        {label}
      </div>
      <div className="text-base font-bold mt-1" style={{ color: 'var(--sc-ink)' }}>
        {value}
      </div>
      <div className="flex items-center gap-1 mt-1 text-[11px] font-semibold" style={{ color }}>
        <Icon size={12} />
        {flat ? 'flat' : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}% vs prev`}
      </div>
    </div>
  );
}

function BreakdownCard({
  title,
  subtitle,
  rows,
  total,
  barColor,
}: {
  title: string;
  subtitle: string;
  rows: { key: string; amount: number; share: number; delta: number }[];
  total: number;
  barColor: string;
}) {
  return (
    <div className="sc-card p-4 space-y-3">
      <div>
        <div className="text-sm font-semibold" style={{ color: 'var(--sc-ink)' }}>
          {title}
        </div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--sc-muted)' }}>
          {subtitle}
        </div>
      </div>
      <div className="space-y-2.5">
        {rows.map((r) => {
          const pct = total ? (r.amount / total) * 100 : 0;
          const Trend = r.delta > 0.5 ? TrendingUp : r.delta < -0.5 ? TrendingDown : Minus;
          const trendColor =
            Math.abs(r.delta) < 0.5
              ? 'var(--sc-muted)'
              : r.delta > 0
              ? 'var(--sc-success)'
              : 'var(--sc-danger)';
          return (
            <div key={r.key}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span style={{ color: 'var(--sc-ink)' }} className="font-medium">
                  {r.key}
                </span>
                <span className="flex items-center gap-2" style={{ color: 'var(--sc-muted)' }}>
                  <span>{formatCfa(r.amount)}</span>
                  <span className="flex items-center gap-0.5 font-semibold" style={{ color: trendColor }}>
                    <Trend size={11} />
                    {r.delta > 0 ? '+' : ''}
                    {r.delta.toFixed(0)}%
                  </span>
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--sc-ivory)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, background: barColor }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
