import { ALERTS } from '../../data/alerts';
import ActivityFeed from '../../components/ActivityFeed';
import { useState } from 'react';
import { Bell, Filter } from 'lucide-react';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

const TYPES = ['all', 'risk', 'payment', 'lesson', 'insight', 'milestone', 'onboarding'] as const;

export default function Alerts() {
  const [type, setType] = useState<typeof TYPES[number]>('all');
  const list = type === 'all' ? ALERTS : ALERTS.filter((a) => a.type === type);

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Bell size={22} style={{ color: 'var(--sc-primary)' }} />
          <div>
            <h1 className="text-2xl font-bold">Alerts & Activity</h1>
            <p className="text-sm" style={{ color: 'var(--sc-muted)' }}>
              Real-time feed of payments, lessons, insights and risk signals across the portfolio.
            </p>
          </div>
        </div>
        <button
          className="sc-btn-ghost text-xs px-3 py-1.5 inline-flex items-center gap-2"
          onClick={() => comingSoonToast('Bulk alert actions')}
        >
          Bulk actions <ComingSoonBadge variant="soon" size="xs" />
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Filter size={14} style={{ color: 'var(--sc-muted)' }} />
        {TYPES.map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className="px-3 py-1.5 text-xs font-semibold rounded-full capitalize border"
            style={{
              background: type === t ? 'var(--sc-primary)' : '#fff',
              color: type === t ? '#fff' : 'var(--sc-ink)',
              borderColor: 'var(--sc-line)',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      <ActivityFeed alerts={list} />
    </div>
  );
}
