import { ENTREPRENEUR } from '../../data/entrepreneur';
import { formatGHS } from '../../store/useShowcaseStore';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';
import { useShowcaseLang } from '../../i18n';

export default function Financing() {
  const { tr, lang } = useShowcaseLang();
  const repaid = ENTREPRENEUR.financingOriginal - ENTREPRENEUR.financingBalance;
  const pct = Math.round((repaid / ENTREPRENEUR.financingOriginal) * 100);

  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const SCHEDULE = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() + i);
    return {
      date: d.toLocaleDateString(locale, { month: 'short', year: 'numeric' }),
      amount: ENTREPRENEUR.nextPaymentAmount,
      status: i === 0 ? tr('Upcoming', 'À venir') : tr('Scheduled', 'Planifié'),
      kind: i === 0 ? 'upcoming' : 'scheduled',
    };
  });

  const HISTORY = Array.from({ length: 8 }).map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (i + 1));
    return {
      date: d.toLocaleDateString(locale, { month: 'short', year: 'numeric' }),
      amount: ENTREPRENEUR.nextPaymentAmount,
      status: tr('Paid', 'Payé'),
      kind: 'paid',
    };
  });

  return (
    <div className="p-4 space-y-4 pb-6">
      <div className="flex items-center gap-2 flex-wrap">
        <h1 className="text-xl font-bold">{tr('Financing', 'Financement')}</h1>
        <ComingSoonBadge variant="preview" size="xs" />
      </div>

      <div
        className="rounded-2xl p-5 text-white"
        style={{ background: 'linear-gradient(135deg,hsl(276 52% 22%),hsl(276 52% 32%))' }}
      >
        <div className="text-xs uppercase tracking-wider opacity-80">{tr('Outstanding balance', 'Solde restant')}</div>
        <div className="text-3xl font-bold mt-1">{formatGHS(ENTREPRENEUR.financingBalance)}</div>
        <div className="text-xs opacity-80 mt-1">
          {tr(`of ${formatGHS(ENTREPRENEUR.financingOriginal)} original`, `sur ${formatGHS(ENTREPRENEUR.financingOriginal)} initial`)}
        </div>
        <div className="mt-4">
          <div className="h-2 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full" style={{ width: `${pct}%`, background: 'var(--sc-gold)' }} />
          </div>
          <div className="flex justify-between text-xs mt-1.5 opacity-90">
            <span>{tr(`${pct}% repaid`, `${pct} % remboursé`)}</span>
            <span>{ENTREPRENEUR.financingOriginal > 0 ? tr(`${100 - pct}% left`, `${100 - pct} % restant`) : '-'}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="sc-card p-4">
          <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--sc-muted)' }}>
            {tr('Next payment', 'Prochain paiement')}
          </div>
          <div className="text-lg font-bold">{formatGHS(ENTREPRENEUR.nextPaymentAmount)}</div>
          <div className="text-xs" style={{ color: 'var(--sc-warning)' }}>
            {tr(`Due in ${ENTREPRENEUR.nextPaymentDays} days`, `Dans ${ENTREPRENEUR.nextPaymentDays} jours`)}
          </div>
        </div>
        <div className="sc-card p-4">
          <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--sc-muted)' }}>
            {tr('On-time compliance', 'Ponctualité')}
          </div>
          <div className="text-lg font-bold" style={{ color: 'var(--sc-success)' }}>
            90%
          </div>
          <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
            {tr('Last 12 months', '12 derniers mois')}
          </div>
        </div>
      </div>

      <Section title={tr('Upcoming payments', 'Paiements à venir')} rows={SCHEDULE} />
      <Section title={tr('Payment history', 'Historique des paiements')} rows={HISTORY} />

      <button
        className="sc-btn-ghost w-full flex items-center justify-center gap-2 text-sm"
        onClick={() => comingSoonToast(tr('Requesting additional financing', 'Demande de financement complémentaire'))}
      >
        {tr('Request additional financing', 'Demander un financement complémentaire')}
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
  rows: { date: string; amount: number; status: string; kind: string }[];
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
                  background: r.kind === 'paid' ? 'hsl(142 45% 92%)' : 'var(--sc-primary-50)',
                  color: r.kind === 'paid' ? 'var(--sc-success)' : 'var(--sc-primary)',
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
