import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { TrendingUp, ShieldCheck, RefreshCw } from 'lucide-react';
import type { NuseScoreResult } from '@/lib/nuseScore';
import { tierLabel, tierColor } from '@/lib/nuseScore';
import { t } from '@/lib/i18n';
import ScoreStatusBadge from '@/components/partner/ScoreStatusBadge';
import type { ScoreStatus, ScoreInquiry } from '@/lib/scoreInquiry';

interface Props {
  result: NuseScoreResult;
  /** Optional verification context — pass when used inside MFI portal */
  status?: ScoreStatus;
  inquiry?: ScoreInquiry | null;
  onRunInquiry?: () => void;
}

export default function NuseScoreCard({ result, status, inquiry, onRunInquiry }: Props) {
  const pct = (result.score / 850) * 100;
  const showVerification = !!status;
  const displayScore = status === 'verified' && inquiry ? inquiry.verified_score : result.score;

  return (
    <Card>
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('nuseScore')}</p>
            <p className="text-3xl font-bold mt-0.5">
              {displayScore} <span className="text-base text-muted-foreground font-normal">/ 850</span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${tierColor(result.tier)}`}>
              {tierLabel(result.tier)}
            </span>
            {showVerification && <ScoreStatusBadge status={status!} />}
          </div>
        </div>
        <Progress value={pct} className="h-2" />

        {showVerification && (
          <div className="text-xs text-muted-foreground border-t pt-2">
            {status === 'verified' && inquiry ? (
              <p>
                <ShieldCheck className="inline w-3 h-3 mr-1 text-success" />
                Verified on {new Date(inquiry.reviewed_at).toLocaleDateString()}
                {inquiry.reviewer_name ? ` by ${inquiry.reviewer_name}` : ''} ·
                valid until {new Date(inquiry.valid_until).toLocaleDateString()}
              </p>
            ) : status === 'expired' ? (
              <p>Verification expired. Re-verify before approving new loans.</p>
            ) : (
              <p>Estimated from app activity · Based on {result.daysTracked} day{result.daysTracked === 1 ? '' : 's'} of tracking</p>
            )}
            {onRunInquiry && status !== 'verified' && (
              <Button size="sm" className="mt-2 gap-1" onClick={onRunInquiry}>
                <ShieldCheck className="w-3.5 h-3.5" />
                Run Score Inquiry
              </Button>
            )}
            {onRunInquiry && status === 'verified' && (
              <Button size="sm" variant="outline" className="mt-2 gap-1" onClick={onRunInquiry}>
                <RefreshCw className="w-3.5 h-3.5" />
                Re-verify
              </Button>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-2">
          <Stat label={t('avgIncome')} value={`${result.avgMonthlyIncome.toLocaleString()} CFA`} className="text-success" />
          <Stat label={t('avgExpenses')} value={`${result.avgMonthlyExpense.toLocaleString()} CFA`} className="text-destructive" />
          <Stat label={t('avgProfit')} value={`${result.avgMonthlyProfit.toLocaleString()} CFA`} />
          <Stat label={t('daysTracked')} value={String(result.daysTracked)} />
        </div>

        {result.recommendedMax > 0 && (
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 mt-2">
            <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> {t('recommendedAmount')}
            </p>
            <p className="text-base font-bold text-primary">
              {result.recommendedMin.toLocaleString()} – {result.recommendedMax.toLocaleString()} CFA
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className="bg-muted/40 rounded-lg p-2">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className={`text-sm font-semibold ${className}`}>{value}</p>
    </div>
  );
}
