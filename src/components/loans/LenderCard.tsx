import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Star, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Lender } from '@/lib/loans';
import { t } from '@/lib/i18n';

export default function LenderCard({ lender, disabled }: { lender: Lender; disabled?: boolean }) {
  const navigate = useNavigate();
  return (
    <Card>
      <CardContent className="pt-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-sm">{lender.name}</h3>
            {lender.description && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{lender.description}</p>
            )}
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground whitespace-nowrap">
            <Star className="w-3 h-3 fill-primary text-primary" />
            {lender.average_rating.toFixed(1)} ({lender.review_count.toLocaleString()})
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
          <Row label={t('amount')} value={`${lender.min_loan_amount.toLocaleString()} – ${lender.max_loan_amount.toLocaleString()}`} />
          <Row label={t('rate')} value={`${lender.interest_rate}% APR`} />
          <Row label={t('term')} value={`${lender.available_terms.join(' / ')} mo`} />
          <Row
            label={t('approval')}
            value={
              lender.approval_time_min_days === 0
                ? t('sameDay')
                : `${lender.approval_time_min_days}-${lender.approval_time_max_days} ${t('days')}`
            }
          />
        </div>

        <Button
          className="w-full mt-2"
          disabled={disabled}
          onClick={() => navigate(`/loans/apply/${lender.id}`)}
        >
          {disabled ? t('loanNotEligible') : t('applyNow')}
        </Button>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] text-muted-foreground uppercase">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
