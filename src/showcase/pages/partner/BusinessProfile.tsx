import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getBusiness } from '../../data/businesses';
import { formatGHS } from '../../store/useShowcaseStore';
import StatusPill from '../../components/StatusPill';
import KpiCard from '../../components/KpiCard';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  LineChart, AreaChart, Area,
} from 'recharts';
import { ArrowLeft, MapPin, Users, Calendar, Check, X, Leaf } from 'lucide-react';
import ScoreBreakdownCard from '../../components/ScoreBreakdown';
import { getScoreBreakdown } from '../../data/scoreBreakdown';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';
import { useShowcaseLang } from '../../i18n';

type Tab = 'financials' | 'repayment' | 'impact';

export default function BusinessProfile() {
  const { businessId } = useParams();
  const b = getBusiness(businessId || '');
  const [tab, setTab] = useState<Tab>('financials');
  const { tr } = useShowcaseLang();
  if (!b) return <div className="p-8">{tr('Not found.', 'Introuvable.')}</div>;

  const score = getScoreBreakdown(b.id);

  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthsFr = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
  const monthsArr = monthsEn;
  const monthLabel = (m: string) => {
    const idx = monthsEn.indexOf(m);
    return idx >= 0 ? tr(monthsEn[idx], monthsFr[idx]) : m;
  };
  const schedule = monthsArr.map((m, i) => {
    const due = b.monthlyPayment;
    const paid = i < 7 ? (b.repaymentCompliance < 75 && i % 3 === 0 ? 0 : due) : i === 7 ? Math.round(due * 0.6) : 0;
    const status: 'paid' | 'partial' | 'missed' | 'upcoming' = i > 7 ? 'upcoming' : paid === 0 ? 'missed' : paid < due ? 'partial' : 'paid';
    return { month: monthLabel(m), due, paid, status };
  });

  const tabLabels: Record<Tab, string> = {
    financials: tr('financials', 'finances'),
    repayment: tr('repayment', 'remboursement'),
    impact: tr('impact', 'impact'),
  };

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <Link to="/showcase/partner/portfolio" className="text-sm font-semibold flex items-center gap-1" style={{ color: 'var(--sc-primary)' }}>
        <ArrowLeft size={14} /> {tr('Back to portfolio', 'Retour au portefeuille')}
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{b.name}</h1>
          <div className="text-sm mt-1" style={{ color: 'var(--sc-muted)' }}>
            {b.owner} · {b.industry}
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs" style={{ color: 'var(--sc-muted)' }}>
            <span className="flex items-center gap-1"><MapPin size={12} /> {b.location}</span>
            <span className="flex items-center gap-1"><Calendar size={12} /> {tr(`${b.yearsOperating} yrs operating`, `${b.yearsOperating} ans d’activité`)}</span>
            <span className="flex items-center gap-1"><Users size={12} /> {tr(`${b.employees} employees (${b.womenEmployed} women)`, `${b.employees} salarié·e·s (${b.womenEmployed} femmes)`)}</span>
          </div>
        </div>
        <StatusPill status={b.status} />
      </header>

      <div className="grid lg:grid-cols-[1fr_280px] gap-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 h-fit">
          <KpiCard label={tr('Financing', 'Financement')} value={formatGHS(b.financingAmount)} hint={tr(`${formatGHS(b.financingOutstanding)} outstanding`, `${formatGHS(b.financingOutstanding)} en cours`)} />
          <KpiCard label={tr('Repayment compliance', 'Ponctualité')} value={`${b.repaymentCompliance}%`} accent="green" />
          <KpiCard label={tr('Health score', 'Score de santé')} value={`${b.healthScore}/100`} accent="gold" />
          <KpiCard label={tr('Growth (YoY)', 'Croissance (a/a)')} value={`${b.growthTrend >= 0 ? '+' : ''}${b.growthTrend}%`} />
        </div>
        <ScoreBreakdownCard data={score} compact />
      </div>

      <div className="flex gap-1 border-b" style={{ borderColor: 'var(--sc-line)' }}>
        {(['financials', 'repayment', 'impact'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-4 py-2.5 text-sm font-semibold capitalize relative"
            style={{ color: tab === t ? 'var(--sc-primary)' : 'var(--sc-muted)' }}
          >
            {tabLabels[t]}
            {tab === t && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-t" style={{ background: 'var(--sc-primary)' }} />
            )}
          </button>
        ))}
      </div>

      {tab === 'financials' && (
        <div className="sc-card p-5">
          <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            {tr('Revenue · Expenses · Profit · Cash flow - 12 months', 'Revenus · Dépenses · Profit · Trésorerie — 12 mois')}
          </div>
          <ResponsiveContainer width="100%" height={340}>
            <ComposedChart data={b.monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => formatGHS(v)} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="revenue" fill="hsl(276 52% 22%)" radius={[3, 3, 0, 0]} name={tr('Revenue', 'Revenu')} />
              <Bar dataKey="expenses" fill="hsl(8 45% 70%)" radius={[3, 3, 0, 0]} name={tr('Expenses', 'Dépenses')} />
              <Line type="monotone" dataKey="profit" stroke="hsl(276 52% 32%)" strokeWidth={2.5} dot={false} name={tr('Profit', 'Profit')} />
              <Line type="monotone" dataKey="cashflow" stroke="hsl(4 74% 52%)" strokeWidth={2} strokeDasharray="4 4" dot={false} name={tr('Cash flow', 'Trésorerie')} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {tab === 'repayment' && (
        <div className="grid lg:grid-cols-[1fr_360px] gap-4">
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              {tr('12-month repayment schedule', 'Échéancier sur 12 mois')}
            </div>
            <div className="grid grid-cols-[60px_1fr_1fr_90px] text-xs font-bold uppercase pb-2 border-b" style={{ color: 'var(--sc-muted)', borderColor: 'var(--sc-line)' }}>
              <div>{tr('Month', 'Mois')}</div><div>{tr('Due', 'Dû')}</div><div>{tr('Paid', 'Payé')}</div><div className="text-right">{tr('Status', 'Statut')}</div>
            </div>
            {schedule.map((r, i) => (
              <div key={i} className="grid grid-cols-[60px_1fr_1fr_90px] text-sm py-2 border-b items-center" style={{ borderColor: 'var(--sc-line)' }}>
                <div className="font-semibold">{r.month}</div>
                <div>{formatGHS(r.due)}</div>
                <div>{r.paid > 0 ? formatGHS(r.paid) : '-'}</div>
                <div className="text-right">
                  <StatusBadge status={r.status} />
                </div>
              </div>
            ))}
          </div>
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              {tr('On-time payment rate (rolling)', 'Taux de ponctualité (glissant)')}
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={schedule.map((r, i) => ({ m: r.month, rate: Math.max(50, b.repaymentCompliance - (i % 3) * 4) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="m" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} domain={[40, 100]} />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Line type="monotone" dataKey="rate" stroke="hsl(276 52% 22%)" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
            <div className="mt-3 text-sm">
              {tr('Next payment', 'Prochain paiement')} <strong>{formatGHS(b.monthlyPayment)}</strong> {tr(`in ${b.nextPaymentDays} days`, `dans ${b.nextPaymentDays} jours`)}.
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button
                className="sc-btn-ghost text-xs px-3 py-1.5"
                onClick={() => comingSoonToast(tr('Recording payments', 'Enregistrement des paiements'))}
              >
                {tr('Record payment', 'Enregistrer un paiement')}
              </button>
              <ComingSoonBadge variant="soon" size="xs" />
            </div>
          </div>
        </div>
      )}

      {tab === 'impact' && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="sc-card p-5">
            <div className="flex items-center gap-1.5 mb-3">
              <Leaf size={16} style={{ color: 'var(--sc-success)' }} />
              <h3 className="text-xs font-bold uppercase" style={{ color: 'var(--sc-muted)' }}>{tr('Impact', 'Impact')}</h3>
            </div>
            <div className="space-y-2 text-sm">
              <ImpactRow label={tr('Jobs supported', 'Emplois soutenus')} value={b.impact.jobsCreated.toString()} />
              <ImpactRow label={tr('Women employed', 'Femmes employées')} value={b.womenEmployed.toString()} />
              {b.impact.co2AvoidedKg && <ImpactRow label={tr('CO₂ avoided', 'CO₂ évité')} value={`${b.impact.co2AvoidedKg.toLocaleString()} kg`} />}
              {b.impact.wasteDivertedKg && <ImpactRow label={tr('Waste diverted', 'Déchets détournés')} value={`${b.impact.wasteDivertedKg.toLocaleString()} kg`} />}
              {b.impact.householdsServed && <ImpactRow label={tr('Households served', 'Ménages servis')} value={b.impact.householdsServed.toString()} />}
            </div>
            <div className="flex gap-2 mt-4">
              {['SDG 5', 'SDG 8', 'SDG 12', 'SDG 13'].map((s) => (
                <span key={s} className="text-[10px] font-bold px-2 py-1 rounded" style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)' }}>
                  {tr(s, s.replace('SDG', 'ODD'))}
                </span>
              ))}
            </div>
          </div>
          <div className="sc-card p-5">
            <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
              {tr('Cumulative impact over time', 'Impact cumulé dans le temps')}
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart
                data={monthsArr.map((m, i) => ({
                  m: monthLabel(m),
                  CO2: Math.round(((b.impact.co2AvoidedKg || 0) / 12) * (i + 1)),
                  jobs: Math.round((b.employees / 12) * (i + 1)),
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
                <XAxis dataKey="m" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area type="monotone" dataKey="CO2" stroke="hsl(142 45% 42%)" fill="hsl(142 45% 42%)22" strokeWidth={2} name={tr('CO₂ kg', 'CO₂ kg')} />
                <Area type="monotone" dataKey="jobs" stroke="hsl(276 52% 22%)" fill="hsl(276 52% 22%)22" strokeWidth={2} name={tr('Jobs', 'Emplois')} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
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

function StatusBadge({ status }: { status: 'paid' | 'partial' | 'missed' | 'upcoming' }) {
  const { tr } = useShowcaseLang();
  const m = {
    paid:     { bg: 'hsl(142 45% 92%)', fg: 'hsl(142 45% 25%)', icon: Check, label: tr('Paid', 'Payé') },
    partial:  { bg: 'hsl(35 80% 92%)', fg: 'hsl(35 92% 28%)', icon: Check, label: tr('Partial', 'Partiel') },
    missed:   { bg: 'hsl(4 74% 92%)', fg: 'hsl(4 74% 32%)', icon: X,     label: tr('Missed', 'Manqué') },
    upcoming: { bg: 'hsl(276 15% 94%)', fg: 'hsl(276 12% 42%)', icon: Calendar, label: tr('Upcoming', 'À venir') },
  }[status];
  const Icon = m.icon;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold" style={{ background: m.bg, color: m.fg }}>
      <Icon size={10} /> {m.label}
    </span>
  );
}
