import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Flame, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { computeBadges, computeStreak, nextMilestone, type Badge } from '@/lib/gamification';
import { t } from '@/lib/i18n';

interface Props {
  transactions: { date: string; amount: number | string; type: string }[];
  lessonProgress: { lesson_id: string; completed: boolean }[];
}

export function AchievementsCard({ transactions, lessonProgress }: Props) {
  const [open, setOpen] = useState<Badge | null>(null);
  const badges = computeBadges(transactions, lessonProgress);
  const { current, best } = computeStreak(transactions);
  const next = nextMilestone(badges);
  const unlocked = badges.filter(b => b.unlocked).length;

  return (
    <>
      <Card className="mb-4">
        <CardContent className="pt-4 pb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
              <Trophy className="w-4 h-4 text-primary" />
              {t('achievements')}
            </h3>
            <span className="text-xs text-muted-foreground">{unlocked}/{badges.length}</span>
          </div>

          {/* Streak */}
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Flame className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-bold leading-none">{current} <span className="text-sm font-normal text-muted-foreground">{t('days')}</span></p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t('currentStreak')} · {t('best')}: {best}
              </p>
            </div>
          </div>

          {/* Next milestone */}
          {next && (
            <div className="mb-4 p-3 rounded-lg bg-accent/40">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium flex items-center gap-1.5">
                  <span className="text-base">{next.icon}</span>{t(next.labelKey)}
                </span>
                <span className="text-muted-foreground">{Math.floor(next.current)}/{next.target}</span>
              </div>
              <Progress value={next.progress * 100} className="h-2" />
            </div>
          )}

          {/* Badge grid */}
          <div className="grid grid-cols-4 gap-2">
            {badges.map(b => (
              <button
                key={b.id}
                onClick={() => setOpen(b)}
                className={cn(
                  'aspect-square rounded-lg flex flex-col items-center justify-center text-2xl transition-all border',
                  b.unlocked
                    ? 'bg-primary/10 border-primary/30 hover:bg-primary/20'
                    : 'bg-muted/40 border-border opacity-50 grayscale'
                )}
                aria-label={t(b.labelKey)}
              >
                <span>{b.icon}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-xs text-center">
          {open && (
            <>
              <div className="text-6xl mb-2">{open.icon}</div>
              <DialogHeader>
                <DialogTitle className="text-center">{t(open.labelKey)}</DialogTitle>
                <DialogDescription className="text-center">
                  {t(open.descKey)}
                </DialogDescription>
              </DialogHeader>
              {!open.unlocked && (
                <div className="mt-2">
                  <Progress value={open.progress * 100} className="h-2 mb-1" />
                  <p className="text-xs text-muted-foreground">{Math.floor(open.current)}/{open.target}</p>
                </div>
              )}
              {open.unlocked && (
                <p className="text-xs text-success font-semibold mt-2">✓ {t('unlocked')}</p>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
