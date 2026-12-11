import { errorMessage } from '@/lib/errors';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calculator, BookOpen, ChevronRight, FileText, Plus, Trash2, Check, Hourglass, CalendarCheck, Info } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { SpeakButton } from '@/components/SpeakButton';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { getLenders, getMyApplications } from '@/lib/loansApi';
import LenderCard from '@/components/loans/LenderCard';
import { statusColor, type LoanApplication } from '@/lib/loans';
import {
  listMyLoans, saveMyLoan, deleteMyLoan, getLoanRequestStatus, canSubmitLoanRequest,
  advance, daysBetween, todayISO, type MyLoan,
} from '@/lib/planningApi';

type View = 'hub' | 'have' | 'look';

export function fmtDate(iso: string | null | undefined, lang: string) {
  if (!iso) return '—';
  return new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function BigChoice({ emoji, title, sub, speakKey, onClick }: { emoji: string; title: string; sub: string; speakKey: string; onClick: () => void }) {
  return (
    <div className="relative">
      <button onClick={onClick} className="w-full rounded-2xl border-2 border-primary/25 bg-card p-5 pr-16 flex items-center gap-4 text-left active:scale-[0.99] transition min-h-[96px]">
        <span className="text-4xl">{emoji}</span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-lg leading-tight">{title}</span>
          <span className="block text-sm text-muted-foreground mt-1">{sub}</span>
        </span>
      </button>
      <div className="absolute right-3 top-1/2 -translate-y-1/2"><SpeakButton textKey={speakKey} /></div>
    </div>
  );
}

export default function Loans() {
  useLanguage();
  const [view, setView] = useState<View>('hub');
  const { user } = useAuth();
  const { data: applications = [] } = useQuery({
    queryKey: ['my-applications', user?.id], queryFn: () => getMyApplications(user!.id), enabled: !!user,
  });

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-2 max-w-lg mx-auto space-y-4">
      {view !== 'hub' && (
        <button onClick={() => setView('hub')} className="flex items-center gap-1 text-muted-foreground min-h-[44px]">
          <ArrowLeft className="w-5 h-5" /> {t('back')}
        </button>
      )}
      {view === 'hub' && (
        <>
          <h1 className="text-2xl font-bold">{t('loansTitle')}</h1>
          <p className="text-muted-foreground">{t('loansIntro')}</p>
          <BigChoice emoji="📒" title={t('loansHaveOne')} sub={t('loansHaveOneSub')} speakKey="loansHaveOne" onClick={() => setView('have')} />
          <BigChoice emoji="🌱" title={t('loansLooking')} sub={t('loansLookingSub')} speakKey="loansLooking" onClick={() => setView('look')} />
        </>
      )}
      {view === 'have' && <MyLoans />}
      {view === 'look' && <LookingForLoan />}

      {view !== 'have' && applications.length > 0 && (
        <div>
          <h2 className="font-semibold text-sm mb-2 px-1 flex items-center gap-2"><FileText className="w-4 h-4" /> {t('myApplications')}</h2>
          <div className="space-y-2">{applications.map(app => <ApplicationRow key={app.id} app={app as LoanApplication} />)}</div>
        </div>
      )}
    </div>
  );
}

const EMPTY = { lender_name: '', amount: '', monthly_payment: '', next_due_date: '', frequency: 'monthly' as MyLoan['frequency'], reminder_offset_days: '1' };

function MyLoans() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState<typeof EMPTY & { id?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const { data: loans = [] } = useQuery({ queryKey: ['my-loans', user?.id], queryFn: () => listMyLoans(user!.id), enabled: !!user });
  const refresh = () => qc.invalidateQueries({ queryKey: ['my-loans', user?.id] });

  const submit = async () => {
    if (!user || !form) return;
    if (!form.lender_name.trim() || !(Number(form.amount) > 0)) { toast({ title: t('loanNeedFields'), variant: 'destructive' }); return; }
    setBusy(true);
    try {
      await saveMyLoan({
        id: form.id, user_id: user.id, lender_name: form.lender_name.trim().slice(0, 120), amount: Number(form.amount),
        monthly_payment: form.monthly_payment ? Number(form.monthly_payment) : null,
        next_due_date: form.next_due_date || null, frequency: form.frequency,
        reminder_offset_days: form.reminder_offset_days === 'none' ? null : Number(form.reminder_offset_days),
      });
      toast({ title: t('loanSaved') }); setForm(null); refresh();
    } catch (e: unknown) { toast({ title: errorMessage(e) ?? t('genericError'), variant: 'destructive' }); }
    finally { setBusy(false); }
  };

  const act = async (fn: () => Promise<unknown>) => { try { await fn(); refresh(); } catch (e: unknown) { toast({ title: errorMessage(e) ?? t('genericError'), variant: 'destructive' }); } };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{t('myLoansTitle')}</h1>
        {!form && <Button onClick={() => setForm({ ...EMPTY })} className="min-h-12 gap-1"><Plus className="w-4 h-4" /> {t('addLoanBtn')}</Button>}
      </div>

      {form && (
        <Card><CardContent className="pt-4 space-y-3">
          <Field label={t('loanLender')}><Input className="h-12" value={form.lender_name} placeholder={t('loanLenderPh')} onChange={e => setForm({ ...form, lender_name: e.target.value })} /></Field>
          <Field label={t('loanAmount')}><Input className="h-12" type="number" inputMode="numeric" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></Field>
          <Field label={t('loanRepayment')}><Input className="h-12" type="number" inputMode="numeric" value={form.monthly_payment} onChange={e => setForm({ ...form, monthly_payment: e.target.value })} /></Field>
          <Field label={t('loanFrequency')}>
            <Pills value={form.frequency} options={['daily', 'weekly', 'monthly']} label={o => t(`freq_${o}`)} onChange={v => setForm({ ...form, frequency: v as MyLoan['frequency'] })} />
          </Field>
          <Field label={t('loanNextDue')}><Input className="h-12" type="date" value={form.next_due_date} onChange={e => setForm({ ...form, next_due_date: e.target.value })} /></Field>
          <Field label={t('loanReminder')}>
            <Pills value={form.reminder_offset_days} options={['1', '0', '3', 'none']} label={o => t(`rem_${o}`)} onChange={v => setForm({ ...form, reminder_offset_days: v })} />
          </Field>
          <div className="flex gap-2">
            <Button onClick={submit} disabled={busy} className="flex-1 h-12 text-base">{busy ? '…' : t('save')}</Button>
            <Button variant="ghost" onClick={() => setForm(null)} className="h-12">{t('cancelLoan')}</Button>
          </div>
        </CardContent></Card>
      )}

      {loans.length === 0 && !form && <p className="text-muted-foreground">{t('myLoansEmpty')}</p>}

      {loans.map(l => {
        const closed = l.status === 'closed';
        return (
          <Card key={l.id} className={closed ? 'opacity-60' : ''}><CardContent className="py-3 px-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold">{l.lender_name} {closed && <span className="text-xs text-success ml-1">· {t('loanClosed')}</span>}</p>
                <p className="text-sm text-muted-foreground">{Math.round(l.amount).toLocaleString()} CFA</p>
                {!closed && l.next_due_date && (
                  <p className="text-sm font-medium flex items-center gap-1 mt-1"><CalendarCheck className="w-4 h-4 text-primary" />
                    {t('loanNextOn', { amount: Math.round(l.monthly_payment ?? 0).toLocaleString(), date: fmtDate(l.next_due_date, language) })}</p>
                )}
              </div>
              <Button size="icon" variant="ghost" className="h-10 w-10 text-destructive" aria-label={t('remove')} onClick={() => act(() => deleteMyLoan(l.id))}><Trash2 className="w-4 h-4" /></Button>
            </div>
            {!closed && (
              <div className="flex flex-wrap gap-2">
                {l.next_due_date && (
                  <Button size="sm" className="min-h-11 gap-1" onClick={() => act(() => saveMyLoan({ id: l.id, user_id: l.user_id, next_due_date: advance(l.next_due_date!, l.frequency) }))}>
                    <Check className="w-4 h-4" /> {t('loanPaidOne')}
                  </Button>
                )}
                <Button size="sm" variant="outline" className="min-h-11" onClick={() => setForm({
                  id: l.id, lender_name: l.lender_name, amount: String(l.amount), monthly_payment: l.monthly_payment ? String(l.monthly_payment) : '',
                  next_due_date: l.next_due_date ?? '', frequency: l.frequency, reminder_offset_days: l.reminder_offset_days == null ? 'none' : String(l.reminder_offset_days),
                })}>{t('editLoan')}</Button>
                <Button size="sm" variant="outline" className="min-h-11" onClick={() => act(() => saveMyLoan({ id: l.id, user_id: l.user_id, status: 'closed' }))}>{t('closeLoan')}</Button>
              </div>
            )}
          </CardContent></Card>
        );
      })}
    </div>
  );
}

function LookingForLoan() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: s } = useQuery({ queryKey: ['loan-request-status', user?.id], queryFn: () => getLoanRequestStatus(user!.id), enabled: !!user });
  const allowed = canSubmitLoanRequest(s);
  const { data: lenders = [] } = useQuery({ queryKey: ['lenders'], queryFn: getLenders, enabled: allowed });

  if (!s) return <p className="text-muted-foreground flex items-center gap-2"><Hourglass className="w-4 h-4" /> …</p>;
  const left = s.eligible_from ? Math.max(0, daysBetween(todayISO(), s.eligible_from.slice(0, 10))) : s.waiting_days;
  const pct = Math.min(100, ((s.waiting_days - left) / s.waiting_days) * 100);

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">{t('loansLooking')}</h1>
      <Card><CardContent className="pt-4 space-y-3">
        <Row label={t('lookRegistered')} value={fmtDate(s.registered_at, language)} />
        <Row label={t('lookEligibleFrom')} value={fmtDate(s.eligible_from, language)} />
        <Progress value={pct} className="h-3" />
        <p className="font-semibold text-center flex items-center justify-center gap-2">
          {s.waiting_done ? <>✅ {t('lookReady')}</> : <><Hourglass className="w-4 h-4" /> {t('lookDaysLeft', { n: left })}</>}
        </p>
      </CardContent></Card>

      <div className="rounded-xl bg-secondary/10 border border-secondary/30 p-3 text-sm flex gap-2"><Info className="w-4 h-4 shrink-0 mt-0.5" />{t('lookNoGuarantee')}<SpeakButton textKey="lookNoGuarantee" /></div>

      {!s.waiting_done && (
        <Card><CardContent className="pt-4 space-y-2">
          <div className="flex items-center justify-between"><h2 className="font-semibold">{t('lookPrepareTitle')}</h2><SpeakButton textKey="lookPrepareTitle" /></div>
          {['lookPrep1', 'lookPrep2', 'lookPrep3'].map((k, i) => <p key={k} className="text-sm">{i + 1}. {t(k)}</p>)}
        </CardContent></Card>
      )}

      {s.waiting_done && !s.partner_confirmed && (
        <div className="rounded-xl bg-muted p-4 text-sm flex gap-2">{t('lookNoPartner')}<SpeakButton textKey="lookNoPartner" /></div>
      )}

      {allowed && (
        <div className="space-y-2">
          {lenders.length === 0 && <p className="text-sm text-muted-foreground">{t('lookRequest', { name: s.partner_name ?? '' })}</p>}
          {lenders.map(l => <LenderCard key={l.id} lender={l} />)}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="min-h-14 gap-2" onClick={() => navigate('/loans/calculator')}><Calculator className="w-5 h-5" /> {t('lookCalculator')}</Button>
        <Button variant="outline" className="min-h-14 gap-2" onClick={() => navigate('/learn')}><BookOpen className="w-5 h-5" /> {t('lookLessons')}</Button>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><Label className="text-sm font-medium">{label}</Label><div className="mt-1">{children}</div></div>;
}
export function Pills({ value, options, label, onChange }: { value: string; options: string[]; label: (o: string) => string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <button key={o} type="button" onClick={() => onChange(o)}
          className={`min-h-11 px-4 rounded-full border-2 text-sm font-medium ${value === o ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}>{label(o)}</button>
      ))}
    </div>
  );
}
function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-2 text-sm"><span className="text-muted-foreground">{label}</span><span className="font-semibold text-right">{value}</span></div>;
}

function ApplicationRow({ app }: { app: LoanApplication & { lenders?: { name: string }; lender_name?: string } }) {
  const navigate = useNavigate();
  const lenderName = app.lenders?.name || app.lender_name || '—';
  return (
    <Card className="cursor-pointer hover:border-primary/40 transition-colors" onClick={() => navigate(`/loans/applications/${app.id}`)}>
      <CardContent className="py-3 px-4 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-medium text-sm truncate max-w-full">{lenderName}</p>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${statusColor(app.status)}`}>{t(`loanStatus_${app.status}`)}</span>
          </div>
          <p className="text-xs text-muted-foreground">{Number(app.loan_amount).toLocaleString()} CFA · {app.loan_term_months} mo</p>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
      </CardContent>
    </Card>
  );
}
