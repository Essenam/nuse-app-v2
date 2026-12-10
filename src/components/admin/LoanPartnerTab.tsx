import { errorMessage, type ToastFn } from '@/lib/errors';
import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { getSetting, setSetting } from '@/lib/appSettings';
import { t } from '@/lib/i18n';

export default function LoanPartnerTab({ toast }: { toast: ToastFn }) {
  const [confirmed, setConfirmed] = useState(false);
  const [name, setName] = useState('');
  const [days, setDays] = useState('90');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getSetting('loan_partner_confirmed'), getSetting('loan_partner_name'), getSetting('loan_waiting_days')])
      .then(([c, n, d]) => { setConfirmed(c === 'true'); setName(n ?? ''); setDays(d || '90'); })
      .catch(() => {});
  }, []);

  const save = async () => {
    setBusy(true);
    try {
      await setSetting('loan_partner_confirmed', confirmed ? 'true' : 'false');
      await setSetting('loan_partner_name', name.trim());
      await setSetting('loan_waiting_days', String(Math.max(0, Number(days) || 90)));
      toast({ title: '✓' });
    } catch (e: unknown) { toast({ title: errorMessage(e) ?? t('genericError'), variant: 'destructive' }); }
    finally { setBusy(false); }
  };

  return (
    <Card><CardContent className="pt-4 space-y-4 max-w-md">
      <p className="text-sm text-muted-foreground">{t('adminPartnerHelp')}</p>
      <label className="flex items-center justify-between gap-2"><span className="font-medium">{t('adminPartnerConfirmed')}</span><Switch checked={confirmed} onCheckedChange={setConfirmed} /></label>
      <div><p className="text-sm font-medium mb-1">{t('adminPartnerName')}</p><Input value={name} onChange={e => setName(e.target.value)} /></div>
      <div><p className="text-sm font-medium mb-1">{t('adminWaitingDays')}</p><Input type="number" value={days} onChange={e => setDays(e.target.value)} /></div>
      <Button onClick={save} disabled={busy}>{t('save')}</Button>
    </CardContent></Card>
  );
}
