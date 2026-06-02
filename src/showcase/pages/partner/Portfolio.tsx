import { BUSINESSES } from '../../data/businesses';
import StatusPill from '../../components/StatusPill';
import { formatGHS } from '../../store/useShowcaseStore';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line } from 'recharts';

export default function Portfolio() {
  const nav = useNavigate();
  return (
    <div className="p-6 lg:p-8 space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Portfolio</h1>
        <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
          Click a business to open its full profile.
        </p>
      </header>

      <div className="sc-card overflow-hidden">
        <div
          className="grid grid-cols-[1.6fr_1fr_1fr_1fr_1fr_0.8fr_0.8fr] gap-3 px-5 py-3 text-[11px] font-bold uppercase tracking-wider border-b"
          style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)', borderColor: 'var(--sc-line)' }}
        >
          <div>Business</div>
          <div>Sector</div>
          <div>Financing</div>
          <div>Revenue trend</div>
          <div>Repayment</div>
          <div>Health</div>
          <div>Status</div>
        </div>
        {BUSINESSES.map((b) => (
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
            <div style={{ height: 36 }}>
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
  );
}
