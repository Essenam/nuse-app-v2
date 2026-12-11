import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { talk, spokenNumber } from '@/lib/talkBack';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { listDebts, addDebt, addRepayment, deleteDebt, totalOwed, waNumber, type DebtWithBalance } from '@/lib/debtsApi';
import { openWhatsApp } from '@/lib/whatsapp';

const num = (s: string) => Number(s.replace(/\D/g, '')) || 0;

export default function Debts() {
  useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: debts = [], isLoading } = useQuery({ queryKey: ['debts', user?.id], queryFn: () => listDebts(user!.id), enabled: !!user });
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', what: '', amount: '' });
  const [paying, setPaying] = useState<DebtWithBalance | null>(null);
  const [payAmt, setPayAmt] = useState('');
  const [busy, setBusy] = useState(false);

  const open = debts.filter(d => d.remaining > 0);
  const settled = debts.filter(d => d.remaining <= 0);
  const refresh = () => { qc.invalidateQueries({ queryKey: ['debts'] }); qc.invalidateQueries({ queryKey: ['transactions'] }); };
  const fail = () => toast.error(navigator.onLine ? t('debtsSaveError') : t('debtsOnline'));

  async function saveDebt() {
    if (!user || !form.name.trim() || num(form.amount) <= 0) return;
    setBusy(true);
    try {
      await addDebt({ user_id: user.id, customer_name: form.name, customer_phone: form.phone, what: form.what, amount: num(form.amount) });
      talk(user.id, 'talkDebtAdded', { name: form.name.trim(), amount: spokenNumber(num(form.amount)) });
      setForm({ name: '', phone: '', what: '', amount: '' }); setAdding(false); refresh();
    } catch { fail(); } finally { setBusy(false); }
  }

  async function savePayment() {
    if (!user || !paying || num(payAmt) <= 0) return;
    setBusy(true);
    try {
      const result = await addRepayment(user.id, paying, num(payAmt), t('debtsRepayLabel'));
      if (result?.queued) toast.message(t('savedOffline'));
      const paid = Math.min(num(payAmt), paying.remaining);
      const left = Math.max(0, paying.remaining - paid);
      talk(user.id, left > 0 ? 'talkRepaid' : 'talkRepaidAll', { name: paying.customer_name, amount: spokenNumber(paid), left: spokenNumber(left) });
      setPaying(null); setPayAmt(''); refresh();
    } catch { fail(); } finally { setBusy(false); }
  }

  async function remove(d: DebtWithBalance) {
    if (!window.confirm(t('debtsDeleteConfirm'))) return;
    try { await deleteDebt(d.id); refresh(); } catch { fail(); }
  }

  function remind(d: DebtWithBalance) {
    const msg = t('debtsRemindMsg', { name: d.customer_name, amount: d.remaining.toLocaleString(), what: d.what || t('debtsRemindWhat') });
    openWhatsApp(waNumber(d.customer_phone), msg);
  }

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-2 max-w-lg mx-auto">
      <div className="flex items-center gap-2 mb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/home')} aria-label="back"><ArrowLeft className="w-5 h-5" /></Button>
        <h1 className="text-2xl font-bold">{t('debtsTitle')}</h1>
      </div>

      <Card className="mb-4 border-2 border-primary/30 bg-primary/5">
        <CardContent className="py-4">
          <p className="text-sm text-muted-foreground">{t('debtsTotal')}</p>
          <p className="text-3xl font-bold text-primary">{totalOwed(debts).toLocaleString()} <span className="text-base">CFA</span></p>
        </CardContent>
      </Card>

      <Button className="w-full h-14 text-lg font-bold gap-2 rounded-2xl mb-5" onClick={() => setAdding(true)}>
        <Plus className="w-5 h-5" /> {t('debtsAdd')}
      </Button>

      {!isLoading && open.length === 0 && <p className="text-center text-muted-foreground py-6">{t('debtsEmpty')}</p>}

      <div className="space-y-3">
        {open.map(d => (
          <Card key={d.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-lg break-words">{d.customer_name}</p>
                  {d.what && <p className="text-sm text-muted-foreground break-words">{d.what}</p>}
                </div>
                <button onClick={() => remove(d)} aria-label={t('debtsDelete')} className="text-muted-foreground p-2 -m-2 h-11 w-11 flex items-center justify-center"><Trash2 className="w-4 h-4" /></button>
              </div>
              <div>
                <p className="font-bold text-destructive">{t('debtsRemaining', { amount: d.remaining.toLocaleString() })}</p>
                <p className="text-xs text-muted-foreground">{t('debtsOf', { amount: d.amount.toLocaleString() })}</p>
              </div>
              <div className="flex gap-2">
                <Button className="flex-1 h-12" onClick={() => { setPaying(d); setPayAmt(''); }}>{t('debtsReceive')}</Button>
                <Button variant="outline" className="h-12 gap-1" onClick={() => remind(d)}><MessageCircle className="w-4 h-4" /> {t('debtsRemind')}</Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {settled.map(d => (
          <Card key={d.id} className="opacity-70">
            <CardContent className="p-4 flex justify-between items-center gap-2">
              <div className="min-w-0"><p className="font-semibold break-words">{d.customer_name}</p><p className="text-sm text-success">{t('debtsSettled')}</p></div>
              <button onClick={() => remove(d)} aria-label={t('debtsDelete')} className="text-muted-foreground h-11 w-11 flex items-center justify-center"><Trash2 className="w-4 h-4" /></button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('debtsAdd')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input aria-label={t('debtsName')} className="h-12" placeholder={t('debtsName')} value={form.name} maxLength={80} onChange={e => setForm({ ...form, name: e.target.value })} />
            <Input aria-label={t('debtsAmount')} className="h-12 text-lg" inputMode="numeric" placeholder={`${t('debtsAmount')} (CFA)`} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value.replace(/\D/g, '') })} />
            <Input aria-label={t('debtsWhat')} className="h-12" placeholder={t('debtsWhat')} value={form.what} maxLength={200} onChange={e => setForm({ ...form, what: e.target.value })} />
            <Input aria-label={t('debtsPhone')} className="h-12" inputMode="tel" placeholder={t('debtsPhone')} value={form.phone} maxLength={30} onChange={e => setForm({ ...form, phone: e.target.value })} />
            <Button className="w-full h-12 text-lg" disabled={busy || !form.name.trim() || num(form.amount) <= 0} onClick={saveDebt}>{t('save')}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!paying} onOpenChange={o => !o && setPaying(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{paying && t('debtsReceiveTitle', { name: paying.customer_name })}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input aria-label={t('debtsAmount')} className="h-14 text-2xl font-bold" inputMode="numeric" placeholder="0" value={payAmt} onChange={e => setPayAmt(e.target.value.replace(/\D/g, ''))} />
            {paying && (
              <div className="flex gap-2">
                <Button variant="outline" className="h-11" onClick={() => setPayAmt(String(paying.remaining))}>{paying.remaining.toLocaleString()} CFA</Button>
              </div>
            )}
            <p className="text-xs text-muted-foreground">{t('debtsReceiveHint')}</p>
            <Button className="w-full h-12 text-lg" disabled={busy || num(payAmt) <= 0} onClick={savePayment}>{t('save')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
