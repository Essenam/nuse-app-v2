import { SpeakButton } from '@/components/SpeakButton';
import { t } from '@/lib/i18n';
import type { ActivityDef } from './activities';
/* -------------------------------------------------------------------------- */
/*  Activity card (2×2 grid on the main screen)                               */
/* -------------------------------------------------------------------------- */

export default function ActivityCard({
  activity,
  todayTotal,
  onClick,
}: {
  activity: ActivityDef;
  todayTotal: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative w-full min-h-[148px] text-left rounded-2xl border-2 ${activity.colorBorder} ${activity.colorBg} p-3.5 hover:opacity-90 active:opacity-75 transition-all`}
    >
      {/* Audio guide button — top right, only shown when enabled */}
      <div className="absolute top-2 right-2">
        <SpeakButton textKey={activity.labelKey} />
      </div>

      <div className="text-3xl mb-2">{activity.iconEmoji}</div>
      <p className={`pr-7 text-sm min-[380px]:text-base font-bold leading-snug break-words hyphens-auto ${activity.colorText}`}>{t(activity.labelKey)}</p>
      <p className="text-[11px] min-[380px]:text-xs leading-snug text-muted-foreground mt-1 break-words">{t(activity.subtitleKey)}</p>
      {todayTotal > 0 && (
        <p className={`text-sm font-semibold mt-2 ${activity.colorText}`}>
          {todayTotal.toLocaleString()} CFA {t('today')}
        </p>
      )}
    </button>
  );
}
