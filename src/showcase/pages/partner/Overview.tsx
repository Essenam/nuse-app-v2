import { useState } from 'react';
import { BUSINESSES } from '../../data/businesses';
import KpiCard from '../../components/KpiCard';
import PartnerTopBar, { Period } from '../../components/PartnerTopBar';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend, BarChart, Bar,
} from 'recharts';
import { Briefcase, TrendingUp, Wallet, Users, HandHeart, Sparkles, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import InsightCard from '../../components/InsightCard';
import { PORTFOLIO_INSIGHTS_I18N, useInsightText } from '../../data/insights';
import { ALERTS } from '../../data/alerts';
import { AlertRow } from '../../components/ActivityFeed';
import { formatGHS } from '../../store/useShowcaseStore';
import { Link } from 'react-router-dom';
import { useShowcaseLang } from '../../i18n';

export default function Overview() {
  const [period, setPeriod] = useState<Period>('12mo');
  const { tr } = useShowcaseLang();
  const insightText = useInsightText();

  const totalPortfolio = BUSINESSES.reduce((s, b) => s + b.financingAmount, 0);
  const outstanding = BUSINESSES.reduce((s, b) => s + b.financingOutstanding, 0);
  const avgGrowth = Math.round(BUSINESSES.reduce((s, b) => s + b.growthTrend, 0) / BUSINESSES.length);
  const repaymentRate = Math.round(BUSINESSES.reduce((s, b) => s + b.repaymentCompliance, 0) / BUSINESSES.length);
  const needsAttention = BUSINESSES.filter((b) => b.status !== 'healthy').length;
  const jobs = BUSINESSES.reduce((s, b) => s + b.employees, 0);
  const women = BUSINESSES.reduce((s, b) => s + b.womenEmployed, 0);

  const sliceCount = period === '30d' ? 1 : period === '90d' ? 3 : 12;
  const months = BUSINESSES[0].monthly.slice(-sliceCount).map((m, idx) => {
    const i = BUSINESSES[0].monthly.length - sliceCount + idx;
    return {
      month: m.month,
      revenue: BUSINESSES.reduce((s, b) => s + b.monthly[i].revenue, 0),
      profit: BUSINESSES.reduce((s, b) => s + b.monthly[i].profit, 0),
    };
  });

  const sectorAgg = Object.entries(
    BUSINESSES.reduce<Record<string, number>>((acc, b) => {
      acc[b.sector] = (acc[b.sector] || 0) + b.financingOutstanding;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));
  const sectorColors = ['hsl(276 52% 22%)', 'hsl(8 45% 70%)', 'hsl(276 52% 32%)', 'hsl(8 45% 55%)', 'hsl(8 45% 82%)'];

  const repaymentByBiz = BUSINESSES.map((b) => ({ name: b.name.split(' ')[0], rate: b.repaymentCompliance }));

  const topGrowers = [...BUSINESSES].sort((a, b) => b.growthTrend - a.growthTrend).slice(0, 3);
  const needs = [...BUSINESSES].sort((a, b) => a.healthScore - b.healthScore).slice(0, 3);

  const periodLabel = period === '30d' ? tr('last 30 days', '30 derniers jours') : period === '90d' ? tr('last 90 days', '90 derniers jours') : tr('last 12 months', '12 derniers mois');

  return (
    <>
      <PartnerTopBar period={period} onPeriodChange={setPeriod} />

      <div className="p-6 lg:p-8 space-y-6">
        <header>
          <h1 className="text-2xl font-bold">{tr('Portfolio Overview', 'Vue d’ensemble du portefeuille')}</h1>
          <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
            {tr('Live view of the businesses you support and their performance.', 'Vue en temps réel des entreprises que vous soutenez et de leur performance.')}
          </p>
        </header>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label={tr('Businesses supported', 'Entreprises soutenues')} value={BUSINESSES.length} icon={<Briefcase size={16} />} />
          <KpiCard label={tr('Portfolio value', 'Valeur du portefeuille')} value={formatGHS(totalPortfolio)} accent="green" />
          <KpiCard label={tr('Outstanding', 'Encours')} value={formatGHS(outstanding)} icon={<Wallet size={16} />} />
          <KpiCard label={tr('Avg. revenue growth', 'Croissance moy. du revenu')} value={`+${avgGrowth}%`} accent="gold" icon={<TrendingUp size={16} />} />
          <KpiCard label={tr('Repayment rate', 'Taux de remboursement')} value={`${repaymentRate}%`} hint={tr('Last 12 months', '12 derniers mois')} />
          <KpiCard label={tr('Needs attention', 'À surveiller')} value={needsAttention} hint={tr(`Of ${BUSINESSES.length} businesses`, `Sur ${BUSINESSES.length} entreprises`)} />
          <KpiCard label={tr('Jobs supported', 'Emplois soutenus')} value={jobs} icon={<Users size={16} />} />
          <KpiCard label={tr('Women employed', 'Femmes employées')} value={women} icon={<HandHeart size={16} />} />
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <div className="sc-card p-5 lg:col-span-2">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              {tr('Portfolio revenue', 'Revenu du portefeuille')} - {periodLabel}
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={months}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatGHS(v)} />
                <Line type="monotone" dataKey="revenue" stroke="hsl(276 52% 22%)" strokeWidth={2.5} dot={false} name={tr('Revenue', 'Revenu')} />
                <Line type="monotone" dataKey="profit" stroke="hsl(8 45% 70%)" strokeWidth={2.5} dot={false} name={tr('Profit', 'Profit')} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              {tr('Sector allocation', 'Répartition sectorielle')}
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

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              {tr('Repayment compliance by business', 'Ponctualité par entreprise')}
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={repaymentByBiz}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Bar dataKey="rate" fill="hsl(276 52% 22%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="sc-card p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold uppercase" style={{ color: 'var(--sc-muted)' }}>
                {tr('Latest activity', 'Dernière activité')}
              </div>
              <Link to="/showcase/partner/risk-alerts" className="text-xs font-semibold" style={{ color: 'var(--sc-primary)' }}>
                {tr('See all →', 'Voir tout →')}
              </Link>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--sc-line)' }}>
              {ALERTS.slice(0, 4).map((a) => (
                <AlertRow key={a.id} alert={a} />
              ))}
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <MoverList title={tr('Top growers', 'Meilleures croissances')} icon={<ArrowUpRight size={14} style={{ color: 'var(--sc-success)' }} />} items={topGrowers} field="growth" />
          <MoverList title={tr('Needs attention', 'À surveiller')} icon={<ArrowDownRight size={14} style={{ color: 'var(--sc-danger)' }} />} items={needs} field="health" />
        </div>

        <div>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={18} style={{ color: 'var(--sc-gold)' }} />
            <h2 className="text-lg font-bold">{tr('Portfolio insights', 'Analyses portefeuille')}</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {PORTFOLIO_INSIGHTS_I18N.slice(0, 4).map((i) => {
              const t = insightText(i);
              return <InsightCard key={i.id} title={t.title} body={t.body} metric={t.metric} tone={t.tone} action={t.action} />;
            })}
          </div>
        </div>
      </div>
    </>
  );
}

function MoverList({
  title, icon, items, field,
}: { title: string; icon: React.ReactNode; items: typeof BUSINESSES; field: 'growth' | 'health' }) {
  return (
    <div className="sc-card p-5">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h3 className="text-sm font-bold">{title}</h3>
      </div>
      <div className="space-y-2">
        {items.map((b) => (
          <Link
            key={b.id}
            to={`/showcase/partner/portfolio/${b.id}`}
            className="flex items-center justify-between text-sm py-2 px-2 rounded hover:bg-[hsl(30_33%_95%)]"
          >
            <div>
              <div className="font-semibold">{b.name}</div>
              <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>{b.owner} · {b.sector}</div>
            </div>
            <div className="font-bold" style={{ color: field === 'growth' ? 'var(--sc-success)' : 'var(--sc-danger)' }}>
              {field === 'growth' ? `+${b.growthTrend}%` : `${b.healthScore}/100`}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
