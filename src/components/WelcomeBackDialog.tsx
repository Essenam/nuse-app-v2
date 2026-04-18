import { useEffect, useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Flame } from 'lucide-react';
import {
  computeBadges, computeStreak, newlyUnlocked, markBadgesSeen,
  shouldShowWelcomeBack, markWelcomeShown, type Badge,
} from '@/lib/gamification';
import { t } from '@/lib/i18n';

interface Props {
  transactions: { date: string; amount: number | string; type: string }[];
  lessonProgress: { lesson_id: string; completed: boolean }[];
  ready: boolean;
}

export function WelcomeBackDialog({ transactions, lessonProgress, ready }: Props) {
  const [open, setOpen] = useState(false);
  const [streak, setStreak] = useState(0);
  const [newBadges, setNewBadges] = useState<Badge[]>([]);

  useEffect(() => {
    if (!ready) return;
    if (!shouldShowWelcomeBack()) return;

    const badges = computeBadges(transactions, lessonProgress);
    const fresh = newlyUnlocked(badges);
    const { current } = computeStreak(transactions);

    // Only show if there's something to celebrate: a streak ≥ 2 or a new badge
    if (fresh.length === 0 && current < 2) {
      markWelcomeShown();
      return;
    }

    setNewBadges(fresh);
    setStreak(current);
    setOpen(true);
    markWelcomeShown();
  }, [ready, transactions, lessonProgress]);

  const close = () => {
    if (newBadges.length) markBadgesSeen(newBadges.map(b => b.id));
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-sm text-center">
        <div className="py-2">
          <p className="text-5xl mb-3">👋</p>
          <h2 className="text-2xl font-bold mb-1">{t('welcomeBack')}</h2>

          {streak >= 2 && (
            <div className="flex items-center justify-center gap-2 my-4">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Flame className="w-7 h-7 text-primary" />
              </div>
              <div className="text-left">
                <p className="text-2xl font-bold leading-none">{streak} {t('days')}</p>
                <p className="text-xs text-muted-foreground">{t('currentStreak')}</p>
              </div>
            </div>
          )}

          {newBadges.length > 0 && (
            <div className="my-4">
              <p className="text-sm text-muted-foreground mb-3">{t('newAchievement')}</p>
              <div className="flex flex-wrap justify-center gap-3">
                {newBadges.map(b => (
                  <div key={b.id} className="flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-3xl">
                      {b.icon}
                    </div>
                    <p className="text-xs font-semibold mt-1.5 max-w-[80px]">{t(b.labelKey)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button onClick={close} className="w-full h-12 mt-4">{t('keepGoing')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
