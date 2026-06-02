import { useMemo, useState } from 'react';
import { BUSINESSES } from '../../data/businesses';
import StatusPill from '../../components/StatusPill';
import { formatGHS } from '../../store/useShowcaseStore';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line } from 'recharts';
import PartnerTopBar from '../../components/PartnerTopBar';
import KpiCard from '../../components/KpiCard';
import { ChevronDown, ChevronUp } from 'lucide-react';

type SortKey = 'name' | 'financing' | 'growth' | 'health' | 'repayment';

export default function Portfolio() {
  const nav = useNavigate();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'health', dir: 'desc' });
  const [statusFilter, setStatusFilter] = useState<'all' | 'healthy' | 'monitor' | 'attention'>('all');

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
    <>
      <PartnerTopBar search={search} onSearchChange={setSearch} />
      <div className="p-6 lg:p-8 space-y-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Portfolio</h1>
            <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
              {rows.length} business{rows.length !== 1 ? 'es' : ''} · click to open profile
            </p>
          </div>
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
                {s}
              </button>
            ))}
          </div>
        </header>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="Filtered businesses" value={rows.length} />
          <KpiCard label="Total financing" value={formatGHS(totalFinancing)} accent="green" />
          <KpiCard label="Avg. growth" value={`+${avgGrowth}%`} accent="gold" />
          <KpiCard label="Avg. repayment" value={`${avgRepay}%`} />
        </div>

        <div className="sc-card overflow-hidden">
          <div
            className="grid grid-cols-[1.6fr_1fr_1fr_1fr_1fr_0.8fr_0.8fr] gap-3 px-5 py-3 text-[11px] font-bold uppercase tracking-wider border-b sticky top-0"
            style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)', borderColor: 'var(--sc-line)' }}
          >
            <SortHead label="Business" k="name" sort={sort} onClick={toggle} />
            <div>Sector</div>
            <SortHead label="Financing" k="financing" sort={sort} onClick={toggle} />
            <SortHead label="Growth" k="growth" sort={sort} onClick={toggle} />
            <SortHead label="Repayment" k="repayment" sort={sort} onClick={toggle} />
            <SortHead label="Health" k="health" sort={sort} onClick={toggle} />
            <div>Status</div>
          </div>
          {rows.map((b) => (
            <button
              key={b.id}
              onClick={() => nav(`/showcase/partner/portfolio/${b.id}`)}
              className="grid grid-cols-[1.6fr_1fr_1fr_1fr_1fr_0.8fr_0.8fr] gap-3 px-5 py-4 text-sm w-full text-left items-center border-b hover:bg-[#fbfaf6] transition-colors"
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
                  {formatGHS(b.financingOutstanding)} left
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div style={{ width: 64, height: 28 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={b.monthly}>
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke={b.growthTrend >= 0 ? '#09423A' : '#c14a3a'}
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <span
                  className="text-xs font-semibold"
                  style={{ color: b.growthTrend >= 0 ? 'var(--sc-success)' : 'var(--sc-danger)' }}
                >
                  {b.growthTrend >= 0 ? '+' : ''}{b.growthTrend}%
                </span>
              </div>
              <div>
                <div className="font-semibold">{b.repaymentCompliance}%</div>
                <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
                  Compliance
                </div>
              </div>
              <div className="font-semibold">{b.healthScore}</div>
              <div>
                <StatusPill status={b.status} />
              </div>
            </button>
          ))}
        </div>
      </div>
    </>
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
