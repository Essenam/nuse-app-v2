import { errorMessage } from '@/lib/errors';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { getLenders, createApplication } from '@/lib/loansApi';
import { getTransactionOverview } from '@/lib/api';
import { computeNuseScore } from '@/lib/nuseScore';
import { calcLoanSummary, affordabilityFromIncome, affordabilityColor } from '@/lib/loans';
import { useToast } from '@/hooks/use-toast';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';

const PURPOSES = [
  'expand_inventory', 'buy_equipment', 'improve_location',
  'marketing', 'working_capital', 'pay_off_debt', 'emergency', 'other_purpose',
];

export default function LoanApply() {
  useLanguage();
  const { lenderId } = useParams<{ lenderId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: lenders = [] } = useQuery({ queryKey: ['lenders'], queryFn: getLenders });
  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', user?.id, 'overview'],
    queryFn: () => getTransactionOverview(user!.id),
    enabled: !!user,
  });
  const score = useMemo(() => computeNuseScore(transactions), [transactions]);
  const lender = lenders.find(l => l.id === lenderId);

  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState<number>(50000);
  const [term, setTerm] = useState<number>(12);
  const [purpose, setPurpose] = useState<string>('expand_inventory');
  const [details, setDetails] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!lender) return <div className="p-8 text-center text-muted-foreground">Lender not found</div>;
  if (!score.loanReady) {
    return <div className="p-8 text-center text-muted-foreground">{t('loanNotReadyBody')}</div>;
  }

  const summary = calcLoanSummary(amount, lender.interest_rate, term);
  const aff = affordabilityFromIncome(summary.monthly, score.avgMonthlyIncome);

  // Init amount/term once on first render
  if (step === 1 && term !== (lender.available_terms[0] ?? 12) && (lender.available_terms[0] ?? 12) && term === 12 && !lender.available_terms.includes(12)) {
    setTerm(lender.available_terms[0]);
  }

  const handleSubmit = async () => {
    if (!user || !consent) return;
    setSubmitting(true);
    try {
      await createApplication({
        user_id: user.id,
        lender_id: lender.id,
        loan_amount: amount,
        loan_term_months: term,
        loan_purpose: purpose,
        loan_purpose_details: details,
        monthly_payment: summary.monthly,
        total_interest: summary.totalInterest,
        total_repayment: summary.totalRepayment,
      });
      qc.invalidateQueries({ queryKey: ['my-applications'] });
      toast({ title: t('applicationSubmittedTitle'), description: t('applicationSubmittedDesc') });
      navigate('/loans');
    } catch (e: unknown) {
      toast({ title: errorMessage(e), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-24 px-4 pt-2 max-w-lg mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label={t('back')} onClick={() => step === 1 ? navigate(-1) : setStep(step - 1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="font-bold text-lg">{lender.name}</h1>
          <p className="text-xs text-muted-foreground">{t('step')} {step} / 4</p>
        </div>
      </div>

      <div className="flex gap-1">
        {[1, 2, 3, 4].map(s => (
          <div key={s} className={`h-1 flex-1 rounded ${s <= step ? 'bg-primary' : 'bg-muted'}`} />
        ))}
      </div>

      {step === 1 && (
        <Card>
          <CardContent className="pt-4 space-y-4">
            <h2 className="font-semibold">{t('amountAndTerm')}</h2>
            <div>
              <div className="flex justify-between mb-1">
                <label className="text-sm">{t('loanAmount')}</label>
                <span className="font-semibold">{amount.toLocaleString()} CFA</span>
              </div>
              <Slider
                min={lender.min_loan_amount}
                max={lender.max_loan_amount}
                step={1000}
                value={[amount]}
                onValueChange={([v]) => setAmount(v)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {lender.min_loan_amount.toLocaleString()} – {lender.max_loan_amount.toLocaleString()}
              </p>
            </div>

            <div>
              <label className="text-sm">{t('loanTerm')}</label>
              <div className="flex gap-2 mt-1 flex-wrap">
                {lender.available_terms.map(m => (
                  <Button key={m} variant={term === m ? 'default' : 'outline'} size="sm" onClick={() => setTerm(m)}>
                    {m} {t('months')}
                  </Button>
                ))}
              </div>
            </div>

            <Button className="w-full gap-2" onClick={() => setStep(2)}>
              {t('next')} <ArrowRight className="w-4 h-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <h2 className="font-semibold">{t('affordabilityCheck')}</h2>
            <div className="space-y-1.5 text-sm">
              <Row label={t('monthlyPayment')} value={`${summary.monthly.toLocaleString()} CFA`} bold />
              <Row label={t('totalInterest')} value={`${summary.totalInterest.toLocaleString()} CFA`} />
              <Row label={t('totalRepayment')} value={`${summary.totalRepayment.toLocaleString()} CFA`} bold />
            </div>
            <div className="bg-muted/40 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">{t('paymentVsIncome')}</p>
              <p className={`font-bold ${affordabilityColor(aff.level)}`}>
                {aff.pct.toFixed(1)}% — {t(`afford_${aff.level}`)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)} className="flex-1">{t('adjust')}</Button>
              <Button onClick={() => setStep(3)} className="flex-1 gap-2">{t('next')} <ArrowRight className="w-4 h-4" /></Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <h2 className="font-semibold">{t('loanPurpose')}</h2>
            <div className="space-y-1.5">
              {PURPOSES.map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPurpose(p)}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-sm transition-colors ${
                    purpose === p ? 'border-primary bg-primary/5 text-primary' : 'border-border'
                  }`}
                >
                  {t(`purpose_${p}`)}
                </button>
              ))}
            </div>
            <div>
              <label className="text-sm font-medium">{t('tellUsMore')}</label>
              <Textarea value={details} onChange={e => setDetails(e.target.value)} className="mt-1" rows={3} />
            </div>
            <Button className="w-full gap-2" onClick={() => setStep(4)}>{t('next')} <ArrowRight className="w-4 h-4" /></Button>
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <h2 className="font-semibold">{t('confirmApplication')}</h2>
            <div className="space-y-1.5 text-sm bg-muted/40 rounded-lg p-3">
              <Row label={t('lender')} value={lender.name} />
              <Row label={t('loanAmount')} value={`${amount.toLocaleString()} CFA`} />
              <Row label={t('monthlyPayment')} value={`${summary.monthly.toLocaleString()} CFA`} bold />
              <Row label={t('totalRepayment')} value={`${summary.totalRepayment.toLocaleString()} CFA`} />
              <Row label={t('term')} value={`${term} ${t('months')}`} />
              <Row label={t('loanPurpose')} value={t(`purpose_${purpose}`)} />
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">{t('whatHappensNext')}</p>
              <p>1. {t('whatNext1')}</p>
              <p>2. {t('whatNext2')}</p>
              <p>3. {t('whatNext3')}</p>
            </div>

            <label className="flex items-start gap-2 text-xs cursor-pointer">
              <Checkbox checked={consent} onCheckedChange={(v) => setConsent(!!v)} className="mt-0.5" />
              <span>{t('consentText')}</span>
            </label>

            <Button className="w-full gap-2" disabled={!consent || submitting} onClick={handleSubmit}>
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? '...' : t('requestLoan')}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className={bold ? 'font-bold text-right' : 'text-right'}>{value}</span>
    </div>
  );
}
