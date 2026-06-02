import { SUPPORT_RECOMMENDATIONS } from '../../data/insights';
import { getBusiness } from '../../data/businesses';
import { HandHeart } from 'lucide-react';

export default function Support() {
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
                <button className="sc-btn-ghost mt-3 text-xs">Schedule session</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
