import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, Lock } from 'lucide-react';
import type { NuseScoreResult } from '@/lib/nuseScore';
import { t } from '@/lib/i18n';
import type { ScoreStatus, ScoreInquiry } from '@/lib/scoreInquiry';

interface Props {
  result: NuseScoreResult;
  status?: ScoreStatus;
  inquiry?: ScoreInquiry | null;
  onRunInquiry?: () => void;
}

// Temporarily branded as "Coming Soon" while the scoring engine is finalised.
export default function NuseScoreCard({ result }: Props) {
  return (
    <Card className="border-dashed">
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" /> {t('nuseScore')}
            </p>
            <p className="text-3xl font-bold mt-0.5 text-muted-foreground/60 select-none">
              ••• <span className="text-base font-normal">/ 850</span>
            </p>
          </div>
          <span className="text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wide bg-primary/10 text-primary inline-flex items-center gap-1">
            <Lock className="w-3 h-3" /> Coming soon
          </span>
        </div>

        <div className="bg-muted/40 border border-dashed rounded-lg p-3 text-xs text-muted-foreground">
          <p className="font-medium text-foreground mb-1">NUSE Score is on its way</p>
          <p>
            We're finalising the scoring model with our MFI partners. In the meantime, keep tracking your
            activity — {result.daysTracked} day{result.daysTracked === 1 ? '' : 's'} logged so far will count
            toward your score at launch.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
