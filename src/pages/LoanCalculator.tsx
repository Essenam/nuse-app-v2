import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { getLenders } from '@/lib/loansApi';
import { getTransactionOverview } from '@/lib/api';
import { computeNuseScore } from '@/lib/nuseScore';
import { calcLoanSummary, affordabilityFromIncome, affordabilityColor } from '@/lib/loans';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';

export default function LoanCalculator() {
  useLanguage();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: lenders = [] } = useQuery({ queryKey: ['lenders'], queryFn: getLenders });
  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', user?.id, 'overview'],
    queryFn: () => getTransactionOverview(user!.id),
    enabled: !!user,
  });
  const score = useMemo(() => computeNuseScore(transactions), [transactions]);

  const [lenderId, setLenderId] = useState<string>('');
  const [amount, setAmount] = useState<number>(50000);
  const [term, setTerm] = useState<number>(12);

  useEffect(() => {
    if (lenders.length > 0 && !lenderId) {
      setLenderId(lenders[0].id);
      setTerm(lenders[0].available_terms[0] ?? 12);
      setAmount(Math.min(50000, lenders[0].max_loan_amount));
    }
  }, [lenders, lenderId]);

  const lender = lenders.find(l => l.id === lenderId);
  const summary = lender ? calcLoanSummary(amount, lender.interest_rate, term) : null;
  const aff = summary ? affordabilityFromIncome(summary.monthly, score.avgMonthlyIncome) : null;

  return (
    <div className="pb-24 px-4 pt-4 max-w-lg mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label={t('back')} onClick={() => navigate(-1)}><ArrowLeft className="w-4 h-4" /></Button>
        <h1 className="text-xl font-bold">{t('loanCalculator')}</h1>
      </div>

      <Card>
        <CardContent className="pt-4 space-y-4">
          <div>
            <label className="text-sm font-medium">{t('selectLender')}</label>
            <Select value={lenderId} onValueChange={(v) => {
              setLenderId(v);
              const l = lenders.find(x => x.id === v);
              if (l) {
                setTerm(l.available_terms[0] ?? 12);
                setAmount(Math.max(l.min_loan_amount, Math.min(amount, l.max_loan_amount)));
              }
            }}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {lenders.map(l => <SelectItem key={l.id} value={l.id}>{l.name} — {l.interest_rate}%</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {lender && (
            <>
              <div>
                <div className="flex justify-between mb-1">
                  <label className="text-sm font-medium">{t('loanAmount')}</label>
                  <span className="text-sm font-semibold">{amount.toLocaleString()} CFA</span>
                </div>
                <Slider
                  min={lender.min_loan_amount}
                  max={lender.max_loan_amount}
                  step={1000}
                  value={[amount]}
                  onValueChange={([v]) => setAmount(v)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {lender.min_loan_amount.toLocaleString()} – {lender.max_loan_amount.toLocaleString()} CFA
                </p>
              </div>

              <div>
                <label className="text-sm font-medium">{t('loanTerm')}</label>
                <div className="flex gap-2 mt-1 flex-wrap">
                  {lender.available_terms.map(m => (
                    <Button
                      key={m}
                      type="button"
                      variant={term === m ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setTerm(m)}
                    >
                      {m} {t('months')}
                    </Button>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {summary && lender && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <h3 className="font-semibold text-sm">{t('result')}</h3>
            <div className="space-y-2 text-sm">
              <Row label={t('monthlyPayment')} value={`${summary.monthly.toLocaleString()} CFA`} bold />
              <Row label={t('totalInterest')} value={`${summary.totalInterest.toLocaleString()} CFA`} />
              <Row label={t('totalRepayment')} value={`${summary.totalRepayment.toLocaleString()} CFA`} bold />
            </div>

            {aff && score.avgMonthlyIncome > 0 && (
              <div className="bg-muted/40 rounded-lg p-3 space-y-1">
                <p className="text-xs text-muted-foreground">{t('paymentVsIncome')}</p>
                <p className={`font-bold ${affordabilityColor(aff.level)}`}>
                  {aff.pct.toFixed(1)}% — {t(`afford_${aff.level}`)}
                </p>
              </div>
            )}

            <Button className="w-full" onClick={() => navigate(`/loans/apply/${lender.id}`)}>
              {t('applyNow')}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={bold ? 'font-bold' : ''}>{value}</span>
    </div>
  );
}
