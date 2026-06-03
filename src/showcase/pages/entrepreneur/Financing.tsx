import { ENTREPRENEUR } from '../../data/entrepreneur';
import { formatGHS } from '../../store/useShowcaseStore';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

const SCHEDULE = Array.from({ length: 6 }).map((_, i) => {
  const d = new Date();
  d.setMonth(d.getMonth() + i);
  return {
    date: d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    amount: ENTREPRENEUR.nextPaymentAmount,
    status: i === 0 ? 'Upcoming' : 'Scheduled',
  };
});

const HISTORY = Array.from({ length: 8 }).map((_, i) => {
  const d = new Date();
  d.setMonth(d.getMonth() - (i + 1));
  return {
    date: d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    amount: ENTREPRENEUR.nextPaymentAmount,
    status: 'Paid',
  };
});

export default function Financing() {
  const repaid = ENTREPRENEUR.financingOriginal - ENTREPRENEUR.financingBalance;
  const pct = Math.round((repaid / ENTREPRENEUR.financingOriginal) * 100);
  return (
    <div className="p-4 space-y-4 pb-6">
      <div className="flex items-center gap-2 flex-wrap">
        <h1 className="text-xl font-bold">Financing</h1>
        <ComingSoonBadge variant="preview" size="xs" />
      </div>

      <div
        className="rounded-2xl p-5 text-white"
        style={{ background: 'linear-gradient(135deg,hsl(276 52% 22%),hsl(276 52% 32%))' }}
      >
        <div className="text-xs uppercase tracking-wider opacity-80">Outstanding balance</div>
        <div className="text-3xl font-bold mt-1">{formatGHS(ENTREPRENEUR.financingBalance)}</div>
        <div className="text-xs opacity-80 mt-1">
          of {formatGHS(ENTREPRENEUR.financingOriginal)} original
        </div>
        <div className="mt-4">
          <div className="h-2 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full" style={{ width: `${pct}%`, background: 'var(--sc-gold)' }} />
          </div>
          <div className="flex justify-between text-xs mt-1.5 opacity-90">
            <span>{pct}% repaid</span>
            <span>{ENTREPRENEUR.financingOriginal > 0 ? `${100 - pct}% left` : '-'}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="sc-card p-4">
          <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--sc-muted)' }}>
            Next payment
          </div>
          <div className="text-lg font-bold">{formatGHS(ENTREPRENEUR.nextPaymentAmount)}</div>
          <div className="text-xs" style={{ color: 'var(--sc-warning)' }}>
            Due in {ENTREPRENEUR.nextPaymentDays} days
          </div>
        </div>
        <div className="sc-card p-4">
          <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--sc-muted)' }}>
            On-time compliance
          </div>
          <div className="text-lg font-bold" style={{ color: 'var(--sc-success)' }}>
            90%
          </div>
          <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            Last 12 months
          </div>
        </div>
      </div>

      <Section title="Upcoming payments" rows={SCHEDULE} />
      <Section title="Payment history" rows={HISTORY} />

      <button
        className="sc-btn-ghost w-full flex items-center justify-center gap-2 text-sm"
        onClick={() => comingSoonToast('Requesting additional financing')}
      >
        Request additional financing
        <ComingSoonBadge variant="soon" size="xs" />
      </button>
    </div>
  );
}

function Section({
  title,
  rows,
}: {
  title: string;
  rows: { date: string; amount: number; status: string }[];
}) {
  return (
    <div>
      <h2 className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: 'var(--sc-muted)' }}>
        {title}
      </h2>
      <div className="sc-card divide-y" style={{ borderColor: 'var(--sc-line)' }}>
        {rows.map((r, i) => (
          <div key={i} className="p-3 flex items-center justify-between">
            <div className="text-sm font-medium">{r.date}</div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold">{formatGHS(r.amount)}</span>
              <span
                className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                style={{
                  background: r.status === 'Paid' ? 'hsl(142 45% 92%)' : 'var(--sc-primary-50)',
                  color: r.status === 'Paid' ? 'var(--sc-success)' : 'var(--sc-primary)',
                }}
              >
                {r.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
