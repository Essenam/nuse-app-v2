import { SUPPORT_RECOMMENDATIONS } from '../../data/insights';
import { getBusiness } from '../../data/businesses';
import { SESSIONS, COACHES } from '../../data/coachingLog';
import { HandHeart, Calendar } from 'lucide-react';
import KpiCard from '../../components/KpiCard';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

export default function Support() {
  const upcoming = SESSIONS.filter((s) => s.status === 'upcoming');
  const completed = SESSIONS.filter((s) => s.status === 'completed');

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header className="flex items-center gap-2">
        <HandHeart size={22} style={{ color: 'var(--sc-primary)' }} />
        <div>
          <h1 className="text-2xl font-bold">Coaching & Business Development Support</h1>
          <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
            Nuse identifies where each business needs help. Use these to prioritize your advisory sessions.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Coaches" value={COACHES.length} />
        <KpiCard label="Upcoming sessions" value={upcoming.length} accent="gold" />
        <KpiCard label="Sessions this month" value={completed.length} accent="green" />
        <KpiCard label="Active recommendations" value={SUPPORT_RECOMMENDATIONS.length} />
      </div>

      <div className="sc-card p-5">
        <h2 className="text-sm font-bold uppercase mb-3 flex items-center gap-2" style={{ color: 'var(--sc-muted)' }}>
          <Calendar size={14} /> Upcoming sessions
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {upcoming.map((s) => {
            const b = getBusiness(s.businessId);
            return (
              <div key={s.id} className="flex gap-3 p-3 rounded-xl border" style={{ borderColor: 'var(--sc-line)' }}>
                <div
                  className="w-12 text-center shrink-0 rounded-lg py-2"
                  style={{ background: 'var(--sc-gold-soft)', color: 'var(--sc-primary)' }}
                >
                  <div className="text-[9px] font-bold uppercase">{s.date.slice(5, 7)}/{s.date.slice(8, 10)}</div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{s.topic}</div>
                  <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>{b?.name} · with {s.coach}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-bold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>Recommended actions</h2>
        <div className="grid md:grid-cols-2 gap-3">
          {SUPPORT_RECOMMENDATIONS.map((r, i) => {
            const b = getBusiness(r.businessId);
            if (!b) return null;
            return (
              <div key={i} className="sc-card p-5 flex gap-3">
                <div
                  className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center font-bold text-white"
                  style={{ background: 'var(--sc-primary)' }}
                >
                  {b.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1">
                  <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
                    {b.name} · {b.owner}
                  </div>
                  <div className="font-semibold mt-0.5">{r.topic}</div>
                  <p className="text-sm mt-1" style={{ color: 'var(--sc-muted)' }}>
                    {r.reason}
                  </p>
                  <div className="mt-3 flex items-center gap-2 flex-wrap">
                    <button
                      className="sc-btn-ghost text-xs px-3 py-1.5"
                      onClick={() => comingSoonToast(`Scheduling "${r.topic}" with ${b.owner}`)}
                    >
                      Schedule session
                    </button>
                    <ComingSoonBadge variant="soon" size="xs" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="sc-card p-5">
        <h2 className="text-sm font-bold uppercase mb-3" style={{ color: 'var(--sc-muted)' }}>Coach assignments</h2>
        <table className="w-full text-sm">
          <thead style={{ color: 'var(--sc-muted)' }}>
            <tr className="border-b" style={{ borderColor: 'var(--sc-line)' }}>
              <th className="text-left py-2 text-[11px] font-bold uppercase">Coach</th>
              <th className="text-left py-2 text-[11px] font-bold uppercase">Sessions</th>
              <th className="text-left py-2 text-[11px] font-bold uppercase">Specialties</th>
            </tr>
          </thead>
          <tbody>
            {COACHES.map((c) => {
              const cSessions = SESSIONS.filter((s) => s.coach === c);
              const topics = Array.from(new Set(cSessions.map((s) => s.topic)));
              return (
                <tr key={c} className="border-b" style={{ borderColor: 'var(--sc-line)' }}>
                  <td className="py-3 font-semibold">{c}</td>
                  <td className="py-3">{cSessions.length}</td>
                  <td className="py-3 text-xs" style={{ color: 'var(--sc-muted)' }}>{topics.join(' · ')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
