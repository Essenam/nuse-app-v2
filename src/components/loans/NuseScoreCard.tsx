import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { TrendingUp } from 'lucide-react';
import type { NuseScoreResult } from '@/lib/nuseScore';
import { tierLabel, tierColor } from '@/lib/nuseScore';
import { t } from '@/lib/i18n';

export default function NuseScoreCard({ result }: { result: NuseScoreResult }) {
  const pct = (result.score / 850) * 100;
  return (
    <Card>
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">{t('nuseScore')}</p>
            <p className="text-3xl font-bold mt-0.5">{result.score} <span className="text-base text-muted-foreground font-normal">/ 850</span></p>
          </div>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${tierColor(result.tier)}`}>
            {tierLabel(result.tier)}
          </span>
        </div>
        <Progress value={pct} className="h-2" />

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
