import { useLearningTopics } from '../../data/learning';
import { useShowcaseStore } from '../../store/useShowcaseStore';
import { BookOpen } from 'lucide-react';
import ComingSoonBadge from '../../components/ComingSoonBadge';
import { useShowcaseLang } from '../../i18n';

export default function Learn() {
  const { learning, setLearningProgress } = useShowcaseStore();
  const topics = useLearningTopics();
  const { tr } = useShowcaseLang();

  return (
    <div className="p-4 space-y-4 pb-6">
      <header>
        <h1 className="text-xl font-bold">{tr('Learning Hub', 'Espace apprentissage')}</h1>
        <p className="text-xs" style={{ color: 'var(--sc-muted)' }}>
          {tr('Short lessons in plain language. Learn while you grow.', 'Leçons courtes en langage simple. Apprenez en grandissant.')}
        </p>
      </header>

      <div className="space-y-3">
        {topics.map((t) => {
          const pct = learning.find((l) => l.id === t.id)?.progress ?? t.progress;
          return (
            <div key={t.id} className="sc-card p-4">
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)' }}
                >
                  <BookOpen size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm">{t.title}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--sc-muted)' }}>
                    {t.summary}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 h-1.5 rounded-full" style={{ background: 'var(--sc-primary-50)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: 'var(--sc-primary)' }}
                      />
                    </div>
                    <span className="text-xs font-semibold" style={{ color: 'var(--sc-primary)' }}>
                      {pct}%
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[11px] flex items-center gap-1.5" style={{ color: 'var(--sc-muted)' }}>
                  {tr(`${t.lessons} lessons`, `${t.lessons} leçons`)}
                  {pct === 0 && <ComingSoonBadge variant="soon" size="xs" />}
                </span>
                <button
                  className="text-xs font-bold"
                  style={{ color: 'var(--sc-primary)' }}
                  onClick={() => setLearningProgress(t.id, Math.min(100, pct + 25))}
                >
                  {pct === 0 ? tr('Start', 'Commencer') : pct >= 100 ? tr('Review', 'Revoir') : tr('Continue', 'Continuer')}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
