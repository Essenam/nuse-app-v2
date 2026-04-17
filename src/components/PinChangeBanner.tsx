import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { KeyRound, X } from 'lucide-react';
import ChangePinDialog from './ChangePinDialog';
import { t } from '@/lib/i18n';

export default function PinChangeBanner() {
  const { profile } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [open, setOpen] = useState(false);

  if (!profile?.must_change_pin || dismissed) return null;

  return (
    <>
      <div className="bg-primary/10 border-b border-primary/20 px-4 py-2 flex items-center gap-2 text-sm">
        <KeyRound className="w-4 h-4 text-primary shrink-0" />
        <span className="flex-1 text-foreground">{t('pinChangePrompt')}</span>
        <Button size="sm" variant="default" onClick={() => setOpen(true)} className="h-7">
          {t('changePin')}
        </Button>
        <button onClick={() => setDismissed(true)} className="text-muted-foreground hover:text-foreground p-1">
          <X className="w-4 h-4" />
        </button>
      </div>
      <ChangePinDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
