import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { KeyRound, ShieldAlert, X } from 'lucide-react';
import ChangePinDialog from './ChangePinDialog';
import { t } from '@/lib/i18n';

// Set by the sign-in screen when wrong PINs were tried on her account since
// her last sign-in (audit H3). Cleared once she has seen it.
export const WRONG_TRIES_KEY = 'nuse:wrongPinTries';

export default function PinChangeBanner() {
  const { profile } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [open, setOpen] = useState(false);
  const mustChange = !!profile?.must_change_pin;
  const [wrongTries, setWrongTries] = useState(() => Number(sessionStorage.getItem(WRONG_TRIES_KEY)) || 0);
  const closeWarning = () => { sessionStorage.removeItem(WRONG_TRIES_KEY); setWrongTries(0); };

  // Open the new-PIN form right after signing in with a temporary PIN.
  useEffect(() => {
    if (mustChange) setOpen(true);
  }, [mustChange]);

  if (wrongTries > 0 && !mustChange) {
    return (
      <>
        <div role="alert" className="bg-destructive/10 border-b border-destructive/20 px-3 py-2 flex flex-wrap items-center gap-2 text-sm">
          <ShieldAlert className="w-4 h-4 text-destructive shrink-0" />
          <span className="flex-1 min-w-[180px] text-foreground leading-snug">{t('pinWrongTriesWarning', { count: wrongTries })}</span>
          <Button size="sm" variant="default" onClick={() => setOpen(true)} className="min-h-10">
            {t('changePin')}
          </Button>
          <button aria-label={t('cancel')} onClick={closeWarning} className="w-10 h-10 inline-flex items-center justify-center text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
        <ChangePinDialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) closeWarning(); }} />
      </>
    );
  }

  if (!profile?.must_change_pin || dismissed) return null;

  return (
    <>
      <div className="bg-primary/10 border-b border-primary/20 px-3 py-2 flex flex-wrap items-center gap-2 text-sm">
        <KeyRound className="w-4 h-4 text-primary shrink-0" />
        <span className="flex-1 min-w-[180px] text-foreground leading-snug">{t('pinChangePrompt')}</span>
        <Button size="sm" variant="default" onClick={() => setOpen(true)} className="min-h-10">
          {t('changePin')}
        </Button>
        <button aria-label={t('cancel')} onClick={() => setDismissed(true)} className="w-10 h-10 inline-flex items-center justify-center text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>
      <ChangePinDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
