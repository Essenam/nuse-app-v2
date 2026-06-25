import { useState } from 'react';
import { BUSINESSES } from '../../data/businesses';
import { ALERTS } from '../../data/alerts';
import ActivityFeed from '../../components/ActivityFeed';
import StatusPill from '../../components/StatusPill';
import KpiCard from '../../components/KpiCard';
import { formatGHS } from '../../store/useShowcaseStore';
import { AlertTriangle, Bell, Filter } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';
import { useShowcaseLang } from '../../i18n';

const TYPES = ['all', 'risk', 'payment', 'lesson', 'insight', 'milestone', 'onboarding'] as const;

export default function RiskAlerts() {
  const [type, setType] = useState<typeof TYPES[number]>('all');
  const { tr } = useShowcaseLang();
  const list = type === 'all' ? ALERTS : ALERTS.filter((a) => a.type === type);

  const TYPE_LABELS: Record<typeof TYPES[number], string> = {
    all: tr('all', 'tous'),
    risk: tr('risk', 'risque'),
    payment: tr('payment', 'paiement'),
    lesson: tr('lesson', 'leçon'),
    insight: tr('insight', 'analyse'),
    milestone: tr('milestone', 'jalon'),
    onboarding: tr('onboarding', 'intégration'),
  };

  const sorted = [...BUSINESSES].sort((a, b) => a.healthScore - b.healthScore);
  const buckets = [
    { range: '0-40', count: 0 },
    { range: '40-60', count: 0 },
    { range: '60-75', count: 0 },
    { range: '75-90', count: 0 },
    { range: '90-100', count: 0 },
  ];
  BUSINESSES.forEach((b) => {
    const h = b.healthScore;
    const idx = h < 40 ? 0 : h < 60 ? 1 : h < 75 ? 2 : h < 90 ? 3 : 4;
    buckets[idx].count++;
  });

  const signals = [
    { level: 'high' as const,   text: tr('SheBuild Construction · 6 weeks of negative cash flow · payment due in 2 days', 'SheBuild Construction · 6 semaines de trésorerie négative · paiement dans 2 jours') },
    { level: 'medium' as const, text: tr('Fresh Foods Processing · Inventory growing 1.5× faster than sales', 'Fresh Foods Processing · stock croît 1,5× plus vite que les ventes') },
    { level: 'medium' as const, text: tr('Fresh Foods Processing · 3 missed daily bookkeeping entries this week', 'Fresh Foods Processing · 3 saisies comptables quotidiennes manquées cette semaine') },
    { level: 'low' as const,    text: tr('EcoPack Solutions · Transportation costs up 10% this month', 'EcoPack Solutions · coûts de transport +10 % ce mois-ci') },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <AlertTriangle size={22} style={{ color: 'var(--sc-warning)' }} />
          <div>
            <h1 className="text-2xl font-bold">{tr('Risk & Alerts', 'Risques et alertes')}</h1>
            <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
              {tr('Early-warning signals and the live activity feed across your portfolio.', 'Signaux précoces et flux d’activité en direct sur votre portefeuille.')}
            </p>
          </div>
        </div>
        <button
          className="sc-btn-ghost text-xs px-3 py-1.5 inline-flex items-center gap-2"
          onClick={() => comingSoonToast(tr('Bulk alert actions', 'Actions groupées sur alertes'))}
        >
          {tr('Bulk actions', 'Actions groupées')} <ComingSoonBadge variant="soon" size="xs" />
        </button>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label={tr('High severity', 'Sévérité haute')} value={signals.filter((s) => s.level === 'high').length} accent="green" />
        <KpiCard label={tr('Medium severity', 'Sévérité moyenne')} value={signals.filter((s) => s.level === 'medium').length} accent="gold" />
        <KpiCard label={tr('Low severity', 'Sévérité basse')} value={signals.filter((s) => s.level === 'low').length} />
        <KpiCard label={tr('Healthy', 'En forme')} value={BUSINESSES.filter((b) => b.status === 'healthy').length} hint={tr(`Of ${BUSINESSES.length}`, `Sur ${BUSINESSES.length}`)} />
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="sc-card p-5">
          <div className="text-xs font-semibold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>
            {tr('Risk score distribution', 'Distribution des scores de risque')}
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={buckets}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
              <XAxis dataKey="range" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="hsl(276 52% 22%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="sc-card p-5">
          <h2 className="text-sm font-bold uppercase mb-3 flex items-center gap-2" style={{ color: 'var(--sc-warning)' }}>
            <AlertTriangle size={16} /> {tr('Active risk signals', 'Signaux actifs')}
          </h2>
          <div className="space-y-2 text-sm">
            {signals.map((s, i) => (
              <div key={i} className="flex items-start gap-2 p-2 rounded-lg" style={{ background: 'var(--sc-ivory)' }}>
                <span
                  className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                  style={{
                    background:
                      s.level === 'high' ? 'var(--sc-danger)' :
                      s.level === 'medium' ? 'var(--sc-warning)' : 'var(--sc-muted)',
                  }}
                />
                <span>{s.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-sm font-bold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>{tr('Watchlist', 'Liste de surveillance')}</h2>
        <div className="grid md:grid-cols-3 gap-3">
          {sorted.slice(0, 3).map((b) => (
            <div key={b.id} className="sc-card p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-bold">{b.name}</div>
                <StatusPill status={b.status} />
              </div>
              <div className="text-xs mb-3" style={{ color: 'var(--sc-muted)' }}>
                {b.owner} · {b.sector}
              </div>
              <Row label={tr('Outstanding', 'Encours')} value={formatGHS(b.financingOutstanding)} />
              <Row label={tr('Next payment', 'Prochain paiement')} value={tr(`in ${b.nextPaymentDays} days`, `dans ${b.nextPaymentDays} jours`)} />
              <Row label={tr('Repayment compliance', 'Ponctualité')} value={`${b.repaymentCompliance}%`} />
              <Row label={tr('Health score', 'Score de santé')} value={`${b.healthScore}/100`} />
              <Row label={tr('Last activity', 'Dernière activité')} value={tr(`${b.lastActivityDays} day(s) ago`, `il y a ${b.lastActivityDays} j`)} />
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Bell size={18} style={{ color: 'var(--sc-primary)' }} />
          <h2 className="text-lg font-bold">{tr('Activity feed', 'Flux d’activité')}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Filter size={14} style={{ color: 'var(--sc-muted)' }} />
          {TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className="px-3 py-1.5 text-xs font-semibold rounded-full capitalize border"
              style={{
                background: type === t ? 'var(--sc-primary)' : '#fff',
                color: type === t ? '#fff' : 'var(--sc-ink)',
                borderColor: 'var(--sc-line)',
              }}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
        <ActivityFeed alerts={list} />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm py-1.5 border-b last:border-0" style={{ borderColor: 'var(--sc-line)' }}>
      <span style={{ color: 'var(--sc-muted)' }}>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
