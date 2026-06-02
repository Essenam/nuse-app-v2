import { LESSON_TOPICS, ENGAGEMENT, LEARNING_KPIS } from '../../data/learningEngagement';
import { getBusiness } from '../../data/businesses';
import KpiCard from '../../components/KpiCard';
import ProgressRow from '../../components/ProgressRow';
import { GraduationCap, Award, Flame } from 'lucide-react';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

export default function LearningEngagement() {
  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <GraduationCap size={22} style={{ color: 'var(--sc-primary)' }} />
          <div>
            <h1 className="text-2xl font-bold">Learning Engagement</h1>
            <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
              How entrepreneurs in your portfolio are progressing through business education.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2">
          <button
            className="sc-btn-ghost text-xs px-3 py-1.5"
            onClick={() => comingSoonToast('Assigning learning modules')}
          >
            Assign module
          </button>
          <ComingSoonBadge variant="soon" size="xs" />
        </span>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Lessons completed" value={LEARNING_KPIS.lessonsCompletedThisMonth} hint="This month" accent="green" />
        <KpiCard label="Active learners" value={LEARNING_KPIS.activeLearners} icon={<Flame size={16} />} />
        <KpiCard label="Avg. streak" value={`${LEARNING_KPIS.avgStreak}d`} accent="gold" />
        <KpiCard label="Certifications" value={LEARNING_KPIS.certifications} icon={<Award size={16} />} />
      </div>

      <div className="sc-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)' }}>
              <th className="text-left px-4 py-3 text-[11px] font-bold uppercase">Business</th>
              {LESSON_TOPICS.map((t) => (
                <th key={t} className="text-left px-3 py-3 text-[10px] font-bold uppercase whitespace-nowrap">{t}</th>
              ))}
              <th className="text-left px-3 py-3 text-[10px] font-bold uppercase">Streak</th>
              <th className="text-left px-3 py-3 text-[10px] font-bold uppercase">Certs</th>
            </tr>
          </thead>
          <tbody>
            {ENGAGEMENT.map((e) => {
              const b = getBusiness(e.businessId);
              if (!b) return null;
              return (
                <tr key={e.businessId} className="border-t" style={{ borderColor: 'var(--sc-line)' }}>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{b.name}</div>
                    <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>{b.owner}</div>
                  </td>
                  {e.progress.map((p, i) => (
                    <td key={i} className="px-3 py-3 min-w-[110px]">
                      <div className="flex items-center gap-2">
                        <ProgressRow value={p} color={p >= 80 ? 'var(--sc-success)' : p >= 40 ? 'var(--sc-gold)' : 'var(--sc-muted)'} />
                        <span className="text-[11px] font-semibold w-8 text-right">{p}%</span>
                      </div>
                    </td>
                  ))}
                  <td className="px-3 py-3 font-bold" style={{ color: e.streakDays >= 14 ? 'var(--sc-success)' : 'var(--sc-ink)' }}>
                    {e.streakDays}d
                  </td>
                  <td className="px-3 py-3 font-bold">{e.certifications}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
