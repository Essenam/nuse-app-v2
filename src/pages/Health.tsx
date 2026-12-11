import { errorMessage } from '@/lib/errors';
// Santé & Épargne: savings goals and user-entered insurance dates.
// (The old clinic/pharmacy directory was removed on purpose.)
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Shield, Info, Target } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { SpeakButton } from '@/components/SpeakButton';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { Field, Pills, fmtDate } from '@/pages/Loans';
import {
  listGoals, saveGoal, archiveGoal, listContributions, addContribution,
  listInsurance, saveInsurance, deleteInsurance, todayISO, advance, type SavingsGoal,
} from '@/lib/planningApi';

const GOAL_TYPES = [
  { id: 'tontine', icon: '🤝' }, { id: 'bank', icon: '🏦' }, { id: 'health', icon: '❤️' },
  { id: 'business', icon: '🧺' }, { id: 'school', icon: '🎒' }, { id: 'other', icon: '⭐' },
];
const iconFor = (id: string) => GOAL_TYPES.find(g => g.id === id)?.icon ?? '⭐';

export default function Health() {
  useLanguage();
  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-2 max-w-lg mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{t('hsTitle')}</h1>
        <SpeakButton textKey="hsIntro" />
      </div>
      <p className="text-muted-foreground">{t('hsIntro')}</p>
      <div className="rounded-xl bg-secondary/10 border border-secondary/30 p-3 text-sm flex gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5" /><span className="flex-1">{t('hsDisclaimer')}</span><SpeakButton textKey="hsDisclaimer" />
      </div>
      <Goals />
      <InsuranceSection />
    </div>
  );
}

function Goals() {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState<{ goal_type: string; name: string; target: string; rhythm: string; each: string; reminder: boolean } | null>(null);
  const [adding, setAdding] = useState<{ goal: SavingsGoal; amount: string; record: boolean } | null>(null);
  const { data: goals = [] } = useQuery({ queryKey: ['goals', user?.id], queryFn: () => listGoals(user!.id), enabled: !!user });
  const { data: contribs = [] } = useQuery({ queryKey: ['contribs', user?.id], queryFn: () => listContributions(user!.id), enabled: !!user });
  const refresh = () => { qc.invalidateQueries({ queryKey: ['goals'] }); qc.invalidateQueries({ queryKey: ['contribs'] }); qc.invalidateQueries({ queryKey: ['transactions'] }); };
  const err = (e: unknown) => toast({ title: errorMessage(e) ?? t('genericError'), variant: 'destructive' });

  const submit = async () => {
    if (!user || !form) return;
    if (!(Number(form.target) > 0)) { toast({ title: t('goalNeedTarget'), variant: 'destructive' }); return; }
    try {
      await saveGoal({
        user_id: user.id, goal_type: form.goal_type, name: form.name.trim() || t(`goalType_${form.goal_type}`),
        target_amount: Number(form.target), rhythm: form.rhythm as SavingsGoal['rhythm'],
        rhythm_amount: form.each ? Number(form.each) : null, reminder_enabled: form.reminder,
        next_reminder_date: form.reminder ? advance(todayISO(), form.rhythm as SavingsGoal['rhythm']) : null,
      });
      toast({ title: t('goalSaved') }); setForm(null); refresh();
    } catch (e) { err(e); }
  };

  const contribute = async () => {
    if (!user || !adding || !(Number(adding.amount) > 0)) return;
    try {
      const result = await addContribution(user.id, adding.goal, Number(adding.amount), adding.record, adding.goal.name);
      toast({ title: t(result.queued ? 'savedOffline' : 'goalContribSaved') }); setAdding(null); refresh();
    } catch (e) { err(e); }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold flex items-center gap-2"><Target className="w-5 h-5 text-primary" /> {t('goalsTitle')}</h2>
        {!form && <Button className="min-h-12 gap-1" onClick={() => setForm({ goal_type: 'health', name: '', target: '', rhythm: 'weekly', each: '', reminder: true })}><Plus className="w-4 h-4" /> {t('goalAdd')}</Button>}
      </div>

      {form && (
        <Card><CardContent className="pt-4 space-y-3">
          <Field label={t('goalType')}>
            <div className="grid grid-cols-3 gap-2">
              {GOAL_TYPES.map(g => (
                <button key={g.id} type="button" onClick={() => setForm({ ...form, goal_type: g.id })}
                  className={`rounded-xl border-2 p-2 min-h-[72px] flex flex-col items-center justify-center text-xs font-medium ${form.goal_type === g.id ? 'border-primary bg-primary/10' : 'border-border'}`}>
                  <span className="text-2xl">{g.icon}</span>{t(`goalType_${g.id}`)}
                </button>
              ))}
            </div>
          </Field>
          <Field label={t('goalName')}><Input className="h-12" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label={t('goalTarget')}><Input className="h-12" type="number" inputMode="numeric" value={form.target} onChange={e => setForm({ ...form, target: e.target.value })} /></Field>
          <Field label={t('goalRhythm')}><Pills value={form.rhythm} options={['daily', 'weekly', 'monthly']} label={o => t(`freq_${o}`)} onChange={v => setForm({ ...form, rhythm: v })} /></Field>
          <Field label={t('goalRhythmAmount')}><Input className="h-12" type="number" inputMode="numeric" value={form.each} onChange={e => setForm({ ...form, each: e.target.value })} /></Field>
          <label className="flex items-center justify-between min-h-11"><span className="text-sm font-medium">{t('goalReminder')}</span><Switch checked={form.reminder} onCheckedChange={v => setForm({ ...form, reminder: v })} /></label>
          <div className="flex gap-2"><Button onClick={submit} className="flex-1 h-12 text-base">{t('save')}</Button><Button variant="ghost" className="h-12" onClick={() => setForm(null)}>{t('cancelLoan')}</Button></div>
        </CardContent></Card>
      )}

      {goals.length === 0 && !form && <p className="text-muted-foreground">{t('goalsEmpty')}</p>}

      {goals.map(g => {
        const saved = contribs.filter(c => c.goal_id === g.id).reduce((s, c) => s + Number(c.amount), 0);
        const pct = g.target_amount > 0 ? Math.min(100, (saved / g.target_amount) * 100) : 0;
        const isAdding = adding?.goal.id === g.id;
        return (
          <Card key={g.id}><CardContent className="py-4 px-4 space-y-2">
            <div className="flex items-start gap-3">
              <span className="text-3xl">{iconFor(g.goal_type)}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold">{g.name}</p>
                <p className="text-sm text-muted-foreground">{t('goalProgress', { saved: Math.round(saved).toLocaleString(), target: Math.round(g.target_amount).toLocaleString() })}</p>
              </div>
              <Button size="icon" variant="ghost" className="h-10 w-10 text-destructive" aria-label={t('goalDelete')} onClick={() => archiveGoal(g.id).then(refresh, err)}><Trash2 className="w-4 h-4" /></Button>
            </div>
            <Progress value={pct} className="h-3" />
            {pct >= 100 && <p className="text-sm font-semibold text-success">🎉 {t('goalReached')}</p>}
            {isAdding ? (
              <div className="space-y-2 pt-1">
                <Field label={t('goalAddMoneyTitle')}><Input autoFocus className="h-12" type="number" inputMode="numeric" value={adding.amount} placeholder={g.rhythm_amount ? String(g.rhythm_amount) : ''} onChange={e => setAdding({ ...adding, amount: e.target.value })} /></Field>
                <label className="flex items-center justify-between min-h-11"><span className="text-sm">{t('goalAlsoRecord')}</span><Switch checked={adding.record} onCheckedChange={v => setAdding({ ...adding, record: v })} /></label>
                <div className="flex gap-2"><Button className="flex-1 h-12" onClick={contribute}>{t('save')}</Button><Button variant="ghost" className="h-12" onClick={() => setAdding(null)}>{t('cancelLoan')}</Button></div>
              </div>
            ) : (
              <Button className="w-full min-h-12 gap-1" variant="outline" onClick={() => setAdding({ goal: g, amount: g.rhythm_amount ? String(g.rhythm_amount) : '', record: true })}><Plus className="w-4 h-4" /> {t('goalAddMoney')}</Button>
            )}
          </CardContent></Card>
        );
      })}
    </section>
  );
}

function InsuranceSection() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState<{ insurer: string; policy: string; renewal: string; payment: string; amount: string; reminder: boolean } | null>(null);
  const { data: items = [] } = useQuery({ queryKey: ['insurance', user?.id], queryFn: () => listInsurance(user!.id), enabled: !!user });
  const refresh = () => qc.invalidateQueries({ queryKey: ['insurance'] });

  const submit = async () => {
    if (!user || !form) return;
    if (!form.insurer.trim()) { toast({ title: t('insNeedInsurer'), variant: 'destructive' }); return; }
    try {
      await saveInsurance({
        user_id: user.id, insurer: form.insurer.trim().slice(0, 120), policy_number: form.policy.trim() || null,
        renewal_date: form.renewal || null, next_payment_date: form.payment || null,
        payment_amount: form.amount ? Number(form.amount) : null, reminder_enabled: form.reminder,
      });
      toast({ title: t('insSaved') }); setForm(null); refresh();
    } catch (e: unknown) { toast({ title: errorMessage(e) ?? t('genericError'), variant: 'destructive' }); }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold flex items-center gap-2"><Shield className="w-5 h-5 text-primary" /> {t('insTitle')}</h2>
        {!form && <Button variant="outline" className="min-h-12 gap-1" onClick={() => setForm({ insurer: '', policy: '', renewal: '', payment: '', amount: '', reminder: true })}><Plus className="w-4 h-4" /> {t('insAdd')}</Button>}
      </div>
      <p className="text-xs text-muted-foreground">{t('insSub')}</p>

      {form && (
        <Card><CardContent className="pt-4 space-y-3">
          <p className="text-sm font-medium text-destructive">{t('insNoMedical')}</p>
          <Field label={t('insInsurer')}><Input className="h-12" value={form.insurer} onChange={e => setForm({ ...form, insurer: e.target.value })} /></Field>
          <Field label={t('insPolicy')}><Input className="h-12" value={form.policy} onChange={e => setForm({ ...form, policy: e.target.value })} /></Field>
          <Field label={t('insRenewal')}><Input className="h-12" type="date" value={form.renewal} onChange={e => setForm({ ...form, renewal: e.target.value })} /></Field>
          <Field label={t('insPayment')}><Input className="h-12" type="date" value={form.payment} onChange={e => setForm({ ...form, payment: e.target.value })} /></Field>
          <Field label={t('insAmount')}><Input className="h-12" type="number" inputMode="numeric" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></Field>
          <label className="flex items-center justify-between min-h-11"><span className="text-sm font-medium">{t('insReminder')}</span><Switch checked={form.reminder} onCheckedChange={v => setForm({ ...form, reminder: v })} /></label>
          <div className="flex gap-2"><Button onClick={submit} className="flex-1 h-12 text-base">{t('save')}</Button><Button variant="ghost" className="h-12" onClick={() => setForm(null)}>{t('cancelLoan')}</Button></div>
        </CardContent></Card>
      )}

      {items.length === 0 && !form && <p className="text-muted-foreground">{t('insEmpty')}</p>}
      {items.map(i => (
        <Card key={i.id}><CardContent className="py-3 px-4 flex items-start justify-between gap-2">
          <div className="min-w-0 text-sm">
            <p className="font-semibold text-base">{i.insurer}</p>
            {i.policy_number && <p className="text-muted-foreground">#{i.policy_number}</p>}
            {i.renewal_date && <p>{t('insRenewOn', { date: fmtDate(i.renewal_date, language) })}</p>}
            {i.next_payment_date && <p>{t('insPayOn', { date: fmtDate(i.next_payment_date, language) })}{i.payment_amount ? ` · ${Math.round(i.payment_amount).toLocaleString()} CFA` : ''}</p>}
          </div>
          <Button size="icon" variant="ghost" className="h-10 w-10 text-destructive" aria-label={t('remove')} onClick={() => deleteInsurance(i.id).then(refresh)}><Trash2 className="w-4 h-4" /></Button>
        </CardContent></Card>
      ))}
    </section>
  );
}
