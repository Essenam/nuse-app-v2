import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calculator, FileText, ChevronRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { getTransactions } from '@/lib/api';
import { getLenders, getMyApplications } from '@/lib/loansApi';
import { computeNuseScore } from '@/lib/nuseScore';
import NuseScoreCard from '@/components/loans/NuseScoreCard';
import LenderCard from '@/components/loans/LenderCard';
import EligibilityProgress from '@/components/loans/EligibilityProgress';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { statusColor, type LoanApplication } from '@/lib/loans';

export default function Loans() {
  useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: () => getTransactions(user!.id),
    enabled: !!user,
  });

  const { data: lenders = [] } = useQuery({
    queryKey: ['lenders'],
    queryFn: getLenders,
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['my-applications', user?.id],
    queryFn: () => getMyApplications(user!.id),
    enabled: !!user,
  });

  const score = useMemo(() => computeNuseScore(transactions), [transactions]);
  const eligible = score.loanReady;

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-lg mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{t('loans')}</h1>
        <Button variant="outline" size="sm" onClick={() => navigate('/loans/calculator')} className="min-h-11 gap-1 text-xs">
          <Calculator className="w-4 h-4" /> {t('loanCalculator')}
        </Button>
      </div>

      {!eligible ? (
        <EligibilityProgress score={score} />
      ) : (
        <>
          <NuseScoreCard result={score} />

          <div>
            <h2 className="font-semibold text-sm mb-2 px-1">{t('availableLenders')} ({lenders.length})</h2>
            <div className="space-y-2">
              {lenders.map(l => (
                <LenderCard key={l.id} lender={l} />
              ))}
            </div>
          </div>
        </>
      )}

      {applications.length > 0 && (
        <div>
          <h2 className="font-semibold text-sm mb-2 px-1 flex items-center gap-2">
            <FileText className="w-4 h-4" /> {t('myApplications')}
          </h2>
          <div className="space-y-2">
            {applications.map(app => (
              <ApplicationRow key={app.id} app={app as LoanApplication} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ApplicationRow({ app }: { app: LoanApplication & { lenders?: { name: string } } }) {
  const navigate = useNavigate();
  const lenderName = (app as any).lenders?.name || (app as any).lender_name || '—';
  return (
    <Card className="cursor-pointer hover:border-primary/40 transition-colors" onClick={() => navigate(`/loans/applications/${app.id}`)}>
      <CardContent className="py-3 px-4 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-medium text-sm truncate max-w-full">{lenderName}</p>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${statusColor(app.status)}`}>
              {t(`loanStatus_${app.status}`)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {Number(app.loan_amount).toLocaleString()} CFA · {app.loan_term_months} mo
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
      </CardContent>
    </Card>
  );
}
