import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Copy, Check, MessageCircle } from 'lucide-react';
import { t } from '@/lib/i18n';
import { openWhatsApp, formatMessage } from '@/lib/whatsapp';

interface SendPinDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pin: string | null;
  phone: string | null;
  title: string;
}

export default function SendPinDialog({ open, onOpenChange, pin, phone, title }: SendPinDialogProps) {
  const [copied, setCopied] = useState(false);

  if (!pin) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(pin);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSend = () => {
    if (!phone) return;
    const msg = formatMessage(t('pinWhatsappMessage'), { pin });
    openWhatsApp(phone, msg);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="text-5xl font-bold tracking-[0.3em] font-mono text-primary">{pin}</div>
          {phone && (
            <p className="text-sm text-muted-foreground">{phone}</p>
          )}
          <div className="flex flex-col w-full gap-2">
            {phone && (
              <Button
                onClick={handleSend}
                className="w-full gap-2 bg-success text-success-foreground hover:bg-success/90"
              >
                <MessageCircle className="w-4 h-4" />
                {t('sendViaWhatsapp')}
              </Button>
            )}
            <Button variant="outline" onClick={handleCopy} className="w-full gap-2">
              {copied ? <><Check className="w-4 h-4" /> {t('copied')}</> : <><Copy className="w-4 h-4" /> {t('copyPin')}</>}
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="w-full">{t('ok')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
