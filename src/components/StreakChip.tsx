import { Flame } from 'lucide-react';
import { t } from '@/lib/i18n';

export function StreakChip({ days, className = 'bg-primary/10 text-primary' }: { days: number; className?: string }) {
  if (days < 2) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}
      title={t('streakTooltip')}
    >
      <Flame className="w-3.5 h-3.5" />
      {days} {t('dayStreak')}
    </span>
  );
}
