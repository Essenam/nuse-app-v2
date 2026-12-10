import { errorMessage } from '@/lib/errors';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { t } from '@/lib/i18n';

export default function ChangePinDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (pin.length !== 4) { toast({ title: t('enterPin'), variant: 'destructive' }); return; }
    if (pin !== confirm) { toast({ title: t('pinMismatch'), variant: 'destructive' }); return; }
    if (!user) return;
    setSaving(true);
    try {
      // The PIN is hashed and stored server-side; it is never an auth password.
      const { data, error } = await supabase.functions.invoke('change-pin', {
        body: { newPin: pin },
      });
      if (error) throw error;
      if (data?.error) throw new Error(t('incorrectLogin'));
      const { error: pErr } = await supabase
        .from('profiles')
        .update({ must_change_pin: false })
        .eq('id', user.id);
      if (pErr) throw pErr;
      await refreshProfile();
      toast({ title: t('pinUpdated'), duration: 2000 });
      setPin(''); setConfirm('');
      onOpenChange(false);
    } catch (e: unknown) {
      toast({ title: errorMessage(e), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{t('changePin')}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder="● ● ● ●"
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className="h-12 text-center text-2xl tracking-[0.5em] font-bold"
          />
          <Input
            placeholder={t('confirmPin')}
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={confirm}
            onChange={e => setConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className="h-12 text-center text-2xl tracking-[0.5em] font-bold"
          />
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={saving} className="w-full">{saving ? '...' : t('save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
