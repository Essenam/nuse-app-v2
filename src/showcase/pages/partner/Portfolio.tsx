import { useMemo, useState } from 'react';
import { BUSINESSES } from '../../data/businesses';
import { PIPELINE, usePipelineSector, useReadinessLabel } from '../../data/pipeline';
import StatusPill from '../../components/StatusPill';
import { formatGHS } from '../../store/useShowcaseStore';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line } from 'recharts';
import PartnerTopBar from '../../components/PartnerTopBar';
import KpiCard from '../../components/KpiCard';
import { ChevronDown, ChevronUp, Sparkles, MapPin } from 'lucide-react';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';
import { useShowcaseLang } from '../../i18n';

type SortKey = 'name' | 'financing' | 'growth' | 'health' | 'repayment';
type Tab = 'portfolio' | 'pipeline';

const READINESS_STYLE = {
  ready:    { bg: 'hsl(142 45% 92%)', fg: 'hsl(142 45% 25%)' },
  almost:   { bg: 'hsl(35 80% 92%)', fg: 'hsl(35 92% 28%)' },
  building: { bg: 'hsl(276 15% 94%)', fg: 'hsl(276 12% 42%)' },
};

export default function Portfolio() {
  const [tab, setTab] = useState<Tab>('portfolio');
  const { tr } = useShowcaseLang();

  return (
    <>
      <PartnerTopBar />
      <div className="p-6 lg:p-8 space-y-4">
        <header>
          <h1 className="text-2xl font-bold">{tr('Portfolio', 'Portefeuille')}</h1>
          <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
            {tr('Businesses you support today, and pre-qualified candidates in the pipeline.', 'Les entreprises que vous soutenez et les candidates pré-qualifiées du pipeline.')}
          </p>
        </header>

        <div className="flex gap-1.5 bg-white p-1 rounded-lg border w-fit" style={{ borderColor: 'var(--sc-line)' }}>
          {(['portfolio', 'pipeline'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-1.5 text-sm font-semibold rounded-md"
              style={{
                background: tab === t ? 'var(--sc-primary)' : 'transparent',
                color: tab === t ? '#fff' : 'var(--sc-ink)',
              }}
            >
              {t === 'portfolio'
                ? `${tr('Portfolio', 'Portefeuille')} (${BUSINESSES.length})`
                : `${tr('Pipeline', 'Pipeline')} (${PIPELINE.length})`}
            </button>
          ))}
        </div>

        {tab === 'portfolio' ? <PortfolioTab /> : <PipelineTab />}
      </div>
    </>
  );
}

function PortfolioTab() {
  const nav = useNavigate();
  const { tr } = useShowcaseLang();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'health', dir: 'desc' });
  const [statusFilter, setStatusFilter] = useState<'all' | 'healthy' | 'monitor' | 'attention'>('all');

  const statusLabels: Record<typeof statusFilter, string> = {
    all: tr('all', 'tous'),
    healthy: tr('healthy', 'en forme'),
    monitor: tr('monitor', 'surveille'),
    attention: tr('attention', 'attention'),
  };

  const rows = useMemo(() => {
    let r = BUSINESSES.filter((b) => statusFilter === 'all' || b.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter((b) => b.name.toLowerCase().includes(q) || b.owner.toLowerCase().includes(q) || b.sector.toLowerCase().includes(q));
    }
    const key = sort.key;
    const dir = sort.dir === 'asc' ? 1 : -1;
    r = [...r].sort((a, b) => {
      const v = (x: typeof a) => key === 'name' ? x.name : key === 'financing' ? x.financingAmount : key === 'growth' ? x.growthTrend : key === 'repayment' ? x.repaymentCompliance : x.healthScore;
      const av = v(a), bv = v(b);
      return av < bv ? -1 * dir : av > bv ? 1 * dir : 0;
    });
    return r;
  }, [search, sort, statusFilter]);

  const toggle = (key: SortKey) => setSort((s) => s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' });

  const totalFinancing = rows.reduce((s, b) => s + b.financingAmount, 0);
  const avgGrowth = rows.length ? Math.round(rows.reduce((s, b) => s + b.growthTrend, 0) / rows.length) : 0;
  const avgRepay = rows.length ? Math.round(rows.reduce((s, b) => s + b.repaymentCompliance, 0) / rows.length) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr('Search business, owner, sector…', 'Rechercher entreprise, dirigeante, secteur…')}
          className="px-3 py-2 text-sm rounded-lg border w-full md:w-80"
          style={{ borderColor: 'var(--sc-line)', background: '#fff' }}
        />
        <div className="flex gap-1.5 bg-white p-1 rounded-lg border" style={{ borderColor: 'var(--sc-line)' }}>
          {(['all', 'healthy', 'monitor', 'attention'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className="px-3 py-1 text-xs font-semibold rounded-md capitalize"
              style={{
                background: statusFilter === s ? 'var(--sc-primary)' : 'transparent',
                color: statusFilter === s ? '#fff' : 'var(--sc-ink)',
              }}
            >
              {statusLabels[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label={tr('Filtered businesses', 'Entreprises filtrées')} value={rows.length} />
        <KpiCard label={tr('Total financing', 'Financement total')} value={formatGHS(totalFinancing)} accent="green" />
        <KpiCard label={tr('Avg. growth', 'Croissance moy.')} value={`+${avgGrowth}%`} accent="gold" />
        <KpiCard label={tr('Avg. repayment', 'Remb. moy.')} value={`${avgRepay}%`} />
      </div>

      <div className="sc-card overflow-hidden">
        <div
          className="grid grid-cols-[1.6fr_1fr_1fr_1fr_1fr_0.8fr_0.8fr] gap-3 px-5 py-3 text-[11px] font-bold uppercase tracking-wider border-b sticky top-0"
          style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)', borderColor: 'var(--sc-line)' }}
        >
          <SortHead label={tr('Business', 'Entreprise')} k="name" sort={sort} onClick={toggle} />
          <div>{tr('Sector', 'Secteur')}</div>
          <SortHead label={tr('Financing', 'Financement')} k="financing" sort={sort} onClick={toggle} />
          <SortHead label={tr('Growth', 'Croissance')} k="growth" sort={sort} onClick={toggle} />
          <SortHead label={tr('Repayment', 'Remboursement')} k="repayment" sort={sort} onClick={toggle} />
          <SortHead label={tr('Health', 'Santé')} k="health" sort={sort} onClick={toggle} />
          <div>{tr('Status', 'Statut')}</div>
        </div>
        {rows.map((b) => (
          <button
            key={b.id}
            onClick={() => nav(`/showcase/partner/portfolio/${b.id}`)}
            className="grid grid-cols-[1.6fr_1fr_1fr_1fr_1fr_0.8fr_0.8fr] gap-3 px-5 py-4 text-sm w-full text-left items-center border-b hover:bg-[hsl(30_33%_95%)] transition-colors"
            style={{ borderColor: 'var(--sc-line)' }}
          >
            <div>
              <div className="font-semibold">{b.name}</div>
              <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
                {b.owner} · {b.location}
              </div>
            </div>
            <div className="text-xs">{b.sector}</div>
            <div>
              <div className="font-semibold">{formatGHS(b.financingAmount)}</div>
              <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
                {tr(`${formatGHS(b.financingOutstanding)} left`, `${formatGHS(b.financingOutstanding)} restant`)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div style={{ width: 64, height: 28 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={b.monthly}>
                    <Line type="monotone" dataKey="revenue"
                      stroke={b.growthTrend >= 0 ? 'hsl(276 52% 22%)' : 'hsl(4 74% 52%)'}
                      strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <span className="text-xs font-semibold"
                style={{ color: b.growthTrend >= 0 ? 'var(--sc-success)' : 'var(--sc-danger)' }}>
                {b.growthTrend >= 0 ? '+' : ''}{b.growthTrend}%
              </span>
            </div>
            <div>
              <div className="font-semibold">{b.repaymentCompliance}%</div>
              <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>{tr('Compliance', 'Ponctualité')}</div>
            </div>
            <div className="font-semibold">{b.healthScore}</div>
            <div>
              <StatusPill status={b.status} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function PipelineTab() {
  const { tr } = useShowcaseLang();
  const pipelineSector = usePipelineSector();
  const readinessLabel = useReadinessLabel();
  const ready = PIPELINE.filter((p) => p.readiness === 'ready').length;
  const totalRequested = PIPELINE.reduce((s, p) => s + p.requestedAmount, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label={tr('In pipeline', 'Dans le pipeline')} value={PIPELINE.length} />
        <KpiCard label={tr('Ready now', 'Prêtes maintenant')} value={ready} accent="green" />
        <KpiCard label={tr('Total requested', 'Total demandé')} value={formatGHS(totalRequested)} accent="gold" />
        <KpiCard label={tr('Avg. NUSE Score', 'Score NUSE moy.')} value={tr('Soon', 'Bientôt')} hint={tr('Launching with partners', 'Lancement avec nos partenaires')} />
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        {PIPELINE.map((p) => {
          const m = READINESS_STYLE[p.readiness];
          return (
            <div key={p.id} className="sc-card p-5">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <div className="font-semibold">{p.business}</div>
                  <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
                    {p.name} · {pipelineSector(p)}
                  </div>
                  <div className="text-[11px] mt-1 flex items-center gap-1" style={{ color: 'var(--sc-muted)' }}>
                    <MapPin size={11} /> {p.location}
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded" style={{ background: m.bg, color: m.fg }}>{readinessLabel(p.readiness)}</span>
              </div>

              <div className="flex items-center gap-4 mt-3">
                <div>
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--sc-primary)' }}>
                    <Sparkles size={11} /> {tr('NUSE Score', 'Score NUSE')}
                  </div>
                  <div className="text-2xl font-bold select-none" style={{ color: 'hsla(276, 52%, 22%, 0.35)' }}>•••</div>
                  <div className="text-[11px]" style={{ color: 'var(--sc-muted)' }}>{tr(`${p.daysTracked} days tracked`, `${p.daysTracked} jours suivis`)}</div>
                </div>
                <div className="flex-1" style={{ height: 56 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={p.spark.map((v, i) => ({ i, v }))}>
                      <Line type="monotone" dataKey="v" stroke="hsl(276 52% 22%)" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                <Stat label={tr('Requested', 'Demandé')} value={formatGHS(p.requestedAmount)} />
                <Stat label={tr('Monthly rev.', 'Rev. mensuel')} value={formatGHS(p.monthlyRevenue)} />
                <Stat label={tr('Growth', 'Croissance')} value={`+${p.growthTrend}%`} />
              </div>

              <div className="flex gap-2 mt-4 items-center flex-wrap">
                <button
                  className="sc-btn text-xs px-3 py-1.5"
                  onClick={() => comingSoonToast(tr(`Pre-qualification for ${p.business}`, `Pré-qualification de ${p.business}`))}
                >
                  {tr('Pre-qualify', 'Pré-qualifier')}
                </button>
                <ComingSoonBadge variant="soon" size="xs" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md p-2" style={{ background: 'var(--sc-ivory)' }}>
      <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--sc-muted)' }}>{label}</div>
      <div className="font-semibold text-xs">{value}</div>
    </div>
  );
}

function SortHead({
  label, k, sort, onClick,
}: { label: string; k: SortKey; sort: { key: SortKey; dir: 'asc' | 'desc' }; onClick: (k: SortKey) => void }) {
  const active = sort.key === k;
  return (
    <button onClick={() => onClick(k)} className="flex items-center gap-1 text-left">
      {label}
      {active && (sort.dir === 'asc' ? <ChevronUp size={11} /> : <ChevronDown size={11} />)}
    </button>
  );
}
