import { useMemo, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, Area, AreaChart, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { ENTREPRENEUR_INSIGHTS_I18N, useInsightText } from '../../data/insights';
import InsightCard from '../../components/InsightCard';
import { BUSINESSES } from '../../data/businesses';
import { ENTREPRENEUR } from '../../data/entrepreneur';
import { useShowcaseLang } from '../../i18n';

type Period = '1M' | '3M' | '6M' | '12M' | 'YTD';
const PERIODS: Period[] = ['1M', '3M', '6M', '12M', 'YTD'];

const formatCfa = (n: number, lang: 'en' | 'fr') =>
  new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' CFA';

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
  const { tr, lang } = useShowcaseLang();
  const fmt = (n: number) => formatCfa(n, lang);
  const insightText = useInsightText();

  const SALES_CATEGORIES = [
    { key: tr('Wholesale', 'Gros'),       share: 0.42, trend: 0.08 },
    { key: tr('Retail', 'Détail'),         share: 0.28, trend: 0.03 },
    { key: tr('Custom orders', 'Sur mesure'), share: 0.18, trend: 0.14 },
    { key: tr('Online', 'En ligne'),       share: 0.12, trend: 0.22 },
  ];

  const EXPENSE_CATEGORIES = [
    { key: tr('Inventory', 'Stock'),               share: 0.38, trend: 0.04 },
    { key: tr('Transportation', 'Transport'),      share: 0.18, trend: 0.10 },
    { key: tr('Salaries', 'Salaires'),             share: 0.20, trend: 0.01 },
    { key: tr('Rent', 'Loyer'),                    share: 0.09, trend: 0.0 },
    { key: tr('Utilities', 'Services'),            share: 0.06, trend: 0.02 },
    { key: tr('Marketing', 'Marketing'),           share: 0.05, trend: -0.05 },
    { key: tr('Other', 'Autre'),                   share: 0.04, trend: 0.0 },
  ];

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
    () => SALES_CATEGORIES.map((c) => ({ ...c, amount: totals.revenue.value * c.share, delta: c.trend * 100 })),
    [totals.revenue.value, lang]
  );

  const expenseBreakdown = useMemo(
    () => EXPENSE_CATEGORIES.map((c) => ({ ...c, amount: totals.expenses.value * c.share, delta: c.trend * 100 })),
    [totals.expenses.value, lang]
  );

  const watchExpense = useMemo(() => [...expenseBreakdown].sort((a, b) => b.delta - a.delta)[0], [expenseBreakdown]);

  return (
    <div className="p-4 space-y-4 pb-6">
      <header className="space-y-2">
        <div>
          <h1 className="text-xl font-bold">{tr('Business Insights', 'Analyses business')}</h1>
          <p className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            {tr('Plain-language summaries from your daily activity.', 'Résumés en langage simple à partir de votre activité quotidienne.')}
          </p>
        </div>
        <div
          className="inline-flex rounded-lg p-1 gap-1"
          style={{ background: 'var(--sc-ivory)', border: '1px solid var(--sc-line)' }}
        >
          {PERIODS.map((p) => {
            const active = p === period;
            const label = p === 'YTD' ? tr('YTD', 'ADJ') : p === '1M' ? tr('1M', '1M') : p === '3M' ? tr('3M', '3M') : p === '6M' ? tr('6M', '6M') : tr('12M', '12M');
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
                {label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <KpiCard label={tr('Revenue', 'Revenu')} value={fmt(totals.revenue.value)} delta={totals.revenue.delta} positiveIsGood />
        <KpiCard label={tr('Expenses', 'Dépenses')} value={fmt(totals.expenses.value)} delta={totals.expenses.delta} positiveIsGood={false} />
        <KpiCard label={tr('Profit', 'Profit')} value={fmt(totals.profit.value)} delta={totals.profit.delta} positiveIsGood />
        <KpiCard label={tr('Margin', 'Marge')} value={totals.margin.value.toFixed(0) + '%'} delta={totals.margin.delta} positiveIsGood />
      </div>

      <div className="sc-card p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
            {tr('Revenue vs expenses', 'Revenus vs dépenses')}
          </div>
          <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--sc-muted)' }}>
            <LegendDot color="var(--sc-primary)" /> {tr('Revenue', 'Revenu')}
            <LegendDot color="var(--sc-danger)" /> {tr('Expenses', 'Dépenses')}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={current} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={formatCompact} width={48} />
            <Tooltip formatter={(v: number) => fmt(v)} />
            <Line type="monotone" dataKey="revenue" stroke="var(--sc-primary)" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            <Line type="monotone" dataKey="expenses" stroke="var(--sc-danger)" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="sc-card p-4">
        <div className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--sc-muted)' }}>
          {tr('Profit trend', 'Tendance du profit')}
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
            <Tooltip formatter={(v: number) => fmt(v)} />
            <Area type="monotone" dataKey="profit" stroke="var(--sc-gold)" strokeWidth={2} fill="url(#profitFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <BreakdownCard
        title={tr("What's driving your sales", 'Ce qui porte vos ventes')}
        subtitle={tr('Which channels brought money in this period', 'Quels canaux ont rapporté sur la période')}
        rows={salesBreakdown}
        total={totals.revenue.value}
        barColor="var(--sc-primary)"
        fmt={fmt}
      />

      <BreakdownCard
        title={tr('Where your money is going', 'Où va votre argent')}
        subtitle={tr(
          `Biggest area: ${expenseBreakdown[0].key}. Watch: ${watchExpense.key} (${watchExpense.delta > 0 ? '+' : ''}${watchExpense.delta.toFixed(0)}%)`,
          `Plus gros poste : ${expenseBreakdown[0].key}. À surveiller : ${watchExpense.key} (${watchExpense.delta > 0 ? '+' : ''}${watchExpense.delta.toFixed(0)} %)`,
        )}
        rows={expenseBreakdown}
        total={totals.expenses.value}
        barColor="var(--sc-danger)"
        fmt={fmt}
      />

      <div className="sc-card p-4 space-y-2">
        <div className="text-xs font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
          {tr('Rhythm of your week', 'Rythme de votre semaine')}
        </div>
        <div className="flex items-start gap-3">
          <div
            className="px-2 py-1 rounded-md text-xs font-bold"
            style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-success)' }}
          >
            {tr('Best', 'Meilleur')}
          </div>
          <p className="text-sm" style={{ color: 'var(--sc-ink)' }}>
            {tr(
              'Fridays are your strongest sales day — about 14,500 CFA on average.',
              'Le vendredi est votre meilleur jour — environ 14 500 CFA en moyenne.',
            )}
          </p>
        </div>
        <div className="flex items-start gap-3">
          <div
            className="px-2 py-1 rounded-md text-xs font-bold"
            style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-warning)' }}
          >
            {tr('Slow', 'Calme')}
          </div>
          <p className="text-sm" style={{ color: 'var(--sc-ink)' }}>
            {tr('Tuesdays are quietest. A small promo or market visit could lift the day.', 'Le mardi est le plus calme. Une petite promo ou un passage au marché pourrait relancer la journée.')}
          </p>
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <div className="text-xs font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
          {tr('AI takeaways', 'Points clés IA')}
        </div>
        {ENTREPRENEUR_INSIGHTS_I18N.map((i) => {
          const t = insightText(i);
          return <InsightCard key={i.id} title={t.title} body={t.body} metric={t.metric} tone={t.tone} action={t.action} />;
        })}
      </div>
    </div>
  );
}

function LegendDot({ color }: { color: string }) {
  return <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full inline-block" style={{ background: color }} /></span>;
}

function KpiCard({ label, value, delta, positiveIsGood }: { label: string; value: string; delta: number; positiveIsGood: boolean }) {
  const { tr } = useShowcaseLang();
  const good = positiveIsGood ? delta >= 0 : delta <= 0;
  const flat = Math.abs(delta) < 0.5;
  const color = flat ? 'var(--sc-muted)' : good ? 'var(--sc-success)' : 'var(--sc-danger)';
  const Icon = flat ? Minus : delta >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="sc-card p-3">
      <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>{label}</div>
      <div className="text-base font-bold mt-1" style={{ color: 'var(--sc-ink)' }}>{value}</div>
      <div className="flex items-center gap-1 mt-1 text-[11px] font-semibold" style={{ color }}>
        <Icon size={12} />
        {flat ? tr('flat', 'stable') : tr(`${delta > 0 ? '+' : ''}${delta.toFixed(1)}% vs prev`, `${delta > 0 ? '+' : ''}${delta.toFixed(1)} % vs préc.`)}
      </div>
    </div>
  );
}

function BreakdownCard({
  title, subtitle, rows, total, barColor, fmt,
}: {
  title: string; subtitle: string;
  rows: { key: string; amount: number; share: number; delta: number }[];
  total: number; barColor: string; fmt: (n: number) => string;
}) {
  return (
    <div className="sc-card p-4 space-y-3">
      <div>
        <div className="text-sm font-semibold" style={{ color: 'var(--sc-ink)' }}>{title}</div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--sc-muted)' }}>{subtitle}</div>
      </div>
      <div className="space-y-2.5">
        {rows.map((r) => {
          const pct = total ? (r.amount / total) * 100 : 0;
          const Trend = r.delta > 0.5 ? TrendingUp : r.delta < -0.5 ? TrendingDown : Minus;
          const trendColor = Math.abs(r.delta) < 0.5 ? 'var(--sc-muted)' : r.delta > 0 ? 'var(--sc-success)' : 'var(--sc-danger)';
          return (
            <div key={r.key}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span style={{ color: 'var(--sc-ink)' }} className="font-medium">{r.key}</span>
                <span className="flex items-center gap-2" style={{ color: 'var(--sc-muted)' }}>
                  <span>{fmt(r.amount)}</span>
                  <span className="flex items-center gap-0.5 font-semibold" style={{ color: trendColor }}>
                    <Trend size={11} />
                    {r.delta > 0 ? '+' : ''}{r.delta.toFixed(0)}%
                  </span>
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--sc-ivory)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: barColor }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
