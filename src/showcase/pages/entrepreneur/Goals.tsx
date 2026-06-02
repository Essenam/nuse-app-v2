import { useShowcaseStore, formatGHS } from '../../store/useShowcaseStore';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

export default function Goals() {
  const { goals, bumpGoal } = useShowcaseStore();
  return (
    <div className="p-4 space-y-4 pb-6">
      <header>
        <h1 className="text-xl font-bold">Goals & Savings</h1>
        <p className="text-xs" style={{ color: 'var(--sc-muted)' }}>
          Set what you are working toward. Nuse tracks your progress automatically.
        </p>
      </header>

      <button
        className="sc-btn-ghost w-full flex items-center justify-center gap-2 text-sm"
        onClick={() => comingSoonToast('Auto-suggested goals from your data')}
      >
        Auto-suggest a goal from my data
        <ComingSoonBadge variant="dev" size="xs" />
      </button>

      <div className="space-y-3">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.current / g.target) * 100));
          const isMoney = g.type !== 'Growth';
          return (
            <div key={g.id} className="sc-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--sc-gold)' }}>
                    {g.type}
                  </div>
                  <div className="font-semibold text-sm mt-0.5">{g.title}</div>
                </div>
                <div className="text-right">
                  <div className="text-base font-bold" style={{ color: 'var(--sc-primary)' }}>
                    {pct}%
                  </div>
                </div>
              </div>
              <div className="mt-3 h-2 rounded-full overflow-hidden" style={{ background: 'var(--sc-primary-50)' }}>
                <div
                  className="h-full transition-all"
                  style={{ width: `${pct}%`, background: 'linear-gradient(90deg,#09423A,#C9B271)' }}
                />
              </div>
              <div className="flex items-center justify-between mt-2 text-xs" style={{ color: 'var(--sc-muted)' }}>
                <span>
                  {isMoney ? formatGHS(g.current) : `${g.current}%`} of{' '}
                  {isMoney ? formatGHS(g.target) : `${g.target}%`}
                </span>
                <button
                  onClick={() => bumpGoal(g.id, isMoney ? 1000 : 1)}
                  className="font-semibold"
                  style={{ color: 'var(--sc-primary)' }}
                >
                  + Save {isMoney ? formatGHS(1000) : '1%'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
