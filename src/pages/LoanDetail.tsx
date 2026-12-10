import { errorMessage } from '@/lib/errors';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getPayments, reportPaymentPaid, confirmPaymentPaid, withdrawApplication, requestDeferment, createSchedule } from '@/lib/loansApi';
import { buildSchedule, statusColor, type LoanStatus } from '@/lib/loans';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

async function getApplication(id: string) {
  const { data, error } = await supabase
    .from('loan_applications')
    .select('*, lenders(*)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export default function LoanDetail() {
  useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: app } = useQuery({
    queryKey: ['loan-application', id],
    queryFn: () => getApplication(id!),
    enabled: !!id,
  });

  const { data: payments = [], refetch: refetchPayments } = useQuery({
    queryKey: ['loan-payments', id],
    queryFn: () => getPayments(id!),
    enabled: !!id,
  });

  // Auto-generate schedule when loan becomes active and none exist
  useEffect(() => {
    if (app && app.status === 'active' && payments.length === 0 && user) {
      const start = app.funded_at ? new Date(app.funded_at) : new Date();
      const sched = buildSchedule(Number(app.loan_amount), Number(app.lenders?.interest_rate ?? 0), app.loan_term_months, start);
      createSchedule(app.id, user.id, sched)
        .then(() => refetchPayments())
        .catch(() => {});
    }
  }, [app, payments.length, user, refetchPayments]);

  const [payDialogId, setPayDialogId] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<string>('mobile_money');

  const [defOpen, setDefOpen] = useState(false);
  const [defReason, setDefReason] = useState('lost_income');
  const [defMonths, setDefMonths] = useState(1);
  const [defNote, setDefNote] = useState('');

  if (!app) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;

  const lender = app.lenders;
  const paidCount = payments.filter((p) => p.status === 'paid').length;
  const totalCount = payments.length || app.loan_term_months;
  const totalPaid = payments.filter((p) => p.status === 'paid').reduce((s: number, p) => s + Number(p.paid_amount || 0), 0);
  const remaining = Number(app.total_repayment) - totalPaid;
  const nextPayment = payments.find((p) => p.status !== 'paid' && p.status !== 'reported');

  const handlePay = async () => {
    if (!payDialogId) return;
    try {
      await reportPaymentPaid(payDialogId, payMethod);
      toast({ title: t('paymentRecorded') });
      setPayDialogId(null);
      refetchPayments();
    } catch (e: unknown) {
      toast({ title: errorMessage(e), variant: 'destructive' });
    }
  };

  const handleConfirmPayment = async (paymentId: string) => {
    try {
      await confirmPaymentPaid(paymentId);
      toast({ title: t('paymentConfirmed') });
      refetchPayments();
    } catch (e: unknown) {
      toast({ title: errorMessage(e), variant: 'destructive' });
    }
  };

  const handleWithdraw = async () => {
    if (!confirm(t('confirmWithdraw'))) return;
    try {
      await withdrawApplication(app.id);
      qc.invalidateQueries({ queryKey: ['my-applications'] });
      qc.invalidateQueries({ queryKey: ['loan-application', id] });
      toast({ title: t('withdrawn') });
      navigate('/loans');
    } catch (e: unknown) {
      toast({ title: errorMessage(e), variant: 'destructive' });
    }
  };

  const handleDeferment = async () => {
    if (!user) return;
    try {
      await requestDeferment({
        applicationId: app.id,
        userId: user.id,
        paymentNumber: nextPayment?.payment_number ?? null,
        reason: defReason,
        reasonDetails: defNote,
        months: defMonths,
      });
      toast({ title: t('defermentSent') });
      setDefOpen(false);
    } catch (e: unknown) {
      toast({ title: errorMessage(e), variant: 'destructive' });
    }
  };

  return (
    <div className="pb-24 px-4 pt-4 max-w-lg mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label={t('back')} onClick={() => navigate(-1)}><ArrowLeft className="w-4 h-4" /></Button>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-lg truncate">{lender?.name}</h1>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${statusColor(app.status as LoanStatus)}`}>
            {t(`loanStatus_${app.status}`)}
          </span>
        </div>
      </div>

      <Card>
        <CardContent className="pt-4 space-y-2 text-sm">
          <Row label={t('loanAmount')} value={`${Number(app.loan_amount).toLocaleString()} CFA`} bold />
          <Row label={t('rate')} value={`${lender?.interest_rate}% APR`} />
          <Row label={t('term')} value={`${app.loan_term_months} ${t('months')}`} />
          <Row label={t('monthlyPayment')} value={`${Number(app.monthly_payment).toLocaleString()} CFA`} bold />
          <Row label={t('totalRepayment')} value={`${Number(app.total_repayment).toLocaleString()} CFA`} />
          {app.loan_purpose && <Row label={t('loanPurpose')} value={t(`purpose_${app.loan_purpose}`)} />}
        </CardContent>
      </Card>

      {app.status === 'pending' && (
        <Card>
          <CardContent className="pt-4 space-y-3 text-sm">
            <div className="flex items-center gap-2 text-primary">
              <Clock className="w-4 h-4" />
              <span className="font-medium">{t('pendingReview')}</span>
            </div>
            <p className="text-xs text-muted-foreground">{t('pendingReviewBody')}</p>
            <Button variant="outline" size="sm" onClick={handleWithdraw}>{t('withdraw')}</Button>
          </CardContent>
        </Card>
      )}

      {app.status === 'rejected' && (
        <Card>
          <CardContent className="pt-4 space-y-2 text-sm">
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-medium">{t('loanStatus_rejected')}</span>
            </div>
            {app.rejection_reason && <p className="text-xs text-muted-foreground">{app.rejection_reason}</p>}
          </CardContent>
        </Card>
      )}

      {app.status === 'active' && (
        <>
          <Card>
            <CardContent className="pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>{t('repaymentProgress')}</span>
                <span className="font-semibold">{paidCount} / {totalCount}</span>
              </div>
              <Progress value={(paidCount / totalCount) * 100} className="h-2" />
              <div className="grid grid-cols-2 gap-2 pt-2 text-sm">
                <div className="bg-muted/40 rounded-lg p-2">
                  <p className="text-[10px] text-muted-foreground">{t('totalPaid')}</p>
                  <p className="font-semibold text-success">{totalPaid.toLocaleString()} CFA</p>
                </div>
                <div className="bg-muted/40 rounded-lg p-2">
                  <p className="text-[10px] text-muted-foreground">{t('remaining')}</p>
                  <p className="font-semibold">{remaining.toLocaleString()} CFA</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {nextPayment && (
            <Card>
              <CardContent className="pt-4 space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground">{t('nextPayment')}</p>
                  <p className="font-bold">{Number(nextPayment.amount).toLocaleString()} CFA</p>
                  <p className="text-xs text-muted-foreground">{t('dueOn')} {new Date(nextPayment.due_date).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={() => setPayDialogId(nextPayment.id)}>{t('iPaid')}</Button>
                  <Button variant="outline" className="flex-1" onClick={() => setDefOpen(true)}>{t('requestDeferment')}</Button>
                </div>
                {lender?.phone && (
                  <a href={`tel:${lender.phone}`} className="text-xs text-primary underline block text-center">
                    {t('contactLender')}: {lender.phone}
                  </a>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="pt-4 space-y-2">
              <h3 className="font-semibold text-sm">{t('paymentSchedule')}</h3>
              <div className="space-y-1">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs py-1.5 border-b border-border last:border-0">
                    <span>#{p.payment_number} · {new Date(p.due_date).toLocaleDateString()}</span>
                    <span className="font-medium">{Number(p.amount).toLocaleString()}</span>
                    <span className={p.status === 'paid' ? 'text-success' : 'text-muted-foreground'}>
                      {p.status === 'paid' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 inline" />
                      ) : p.status === 'reported' ? (
                        isAdmin ? (
                          <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={() => handleConfirmPayment(p.id)}>
                            {t('paymentConfirmAdmin')}
                          </Button>
                        ) : (
                          t('paymentAwaiting')
                        )
                      ) : t('pending')}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Dialog open={!!payDialogId} onOpenChange={(o) => !o && setPayDialogId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('recordPayment')}</DialogTitle></DialogHeader>
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">{t('paymentMethodPrompt')}</p>
            <Select value={payMethod} onValueChange={setPayMethod}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="mobile_money">{t('mobileMoney')}</SelectItem>
                <SelectItem value="bank_transfer">{t('bankTransfer')}</SelectItem>
                <SelectItem value="in_person">{t('inPerson')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPayDialogId(null)}>{t('cancel')}</Button>
            <Button onClick={handlePay}>{t('confirm')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={defOpen} onOpenChange={setDefOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('requestDeferment')}</DialogTitle></DialogHeader>
          <div className="space-y-3 text-sm">
            <div>
              <label className="text-xs text-muted-foreground">{t('defermentReason')}</label>
              <Select value={defReason} onValueChange={setDefReason}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="lost_income">{t('def_lost_income')}</SelectItem>
                  <SelectItem value="family_emergency">{t('def_family_emergency')}</SelectItem>
                  <SelectItem value="health">{t('def_health')}</SelectItem>
                  <SelectItem value="other">{t('def_other')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">{t('defermentMonths')}</label>
              <Select value={String(defMonths)} onValueChange={(v) => setDefMonths(Number(v))}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 6].map(m => <SelectItem key={m} value={String(m)}>{m} {t('months')}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Textarea value={defNote} onChange={e => setDefNote(e.target.value)} placeholder={t('tellUsMore')} rows={3} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDefOpen(false)}>{t('cancel')}</Button>
            <Button onClick={handleDeferment}>{t('submit')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
