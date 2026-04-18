import { Card, CardContent } from '@/components/ui/card';
import { Lock, Star } from 'lucide-react';
import type { Lender } from '@/lib/loans';
import { t } from '@/lib/i18n';

export default function LockedLenderPreview({
  lender,
  daysRemaining,
}: {
  lender: Lender;
  daysRemaining: number;
}) {
  return (
    <Card className="relative overflow-hidden">
      <CardContent className="pt-4 pb-4">
        <div className="blur-[3px] select-none pointer-events-none space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold text-sm truncate">{lender.name}</h3>
              {lender.description && (
                <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                  {lender.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground whitespace-nowrap">
              <Star className="w-3 h-3 fill-primary text-primary" />
              {lender.average_rating.toFixed(1)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div>
              <p className="text-[10px] text-muted-foreground uppercase">{t('amount')}</p>
              <p className="font-medium">
                {lender.min_loan_amount.toLocaleString()} – {lender.max_loan_amount.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase">{t('rate')}</p>
              <p className="font-medium">{lender.interest_rate}% APR</p>
            </div>
          </div>
        </div>

        <div className="absolute inset-0 flex items-center justify-center bg-background/40">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-background border border-primary/30 shadow-sm">
            <Lock className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-medium">
              {t('unlockInDays').replace('{days}', String(daysRemaining))}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
