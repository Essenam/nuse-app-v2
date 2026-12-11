import { readShopName } from '@/lib/shopName';
import { errorName } from '@/lib/errors';
import { useEffect, useState } from 'react';
import { Download, Send } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { t, catLabel } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { stripPendingPrefix } from '@/lib/api';
import { drawReceipt, receiptNumber } from '@/lib/receiptImage';
import { openWhatsApp } from '@/lib/whatsapp';

type Tx = { id: string; amount: number | string; description?: string | null; category?: string | null; date: string };
const INVITE = 'https://app.nuseapp.com';

export default function ReceiptDialog({ tx, onClose }: { tx: Tx | null; onClose: () => void }) {
  const { language } = useLanguage();
  const { profile } = useAuth();
  const [customer, setCustomer] = useState('');
  const [showPhone, setShowPhone] = useState(true);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  const number = tx ? receiptNumber(tx.id, tx.date) : '';
  const seller = readShopName(profile?.id, profile) || profile?.name || '';

  useEffect(() => {
    if (!tx) return;
    let alive = true;
    const timer = setTimeout(async () => {
      const b = await drawReceipt({
        number, date: tx.date, seller: seller || 'Nuse', sellerPhone: showPhone ? profile?.phone : undefined,
        customer: customer.trim() || undefined,
        item: stripPendingPrefix(tx.description) || catLabel(tx.category || 'sales'),
        amount: Number(tx.amount), locale: language === 'en' ? 'en-US' : 'fr-FR',
        labels: { title: t('rcTitle'), to: t('rcTo'), from: t('rcFrom'), item: t('rcItem'), total: t('rcTotal'), thanks: t('rcThanks'), madeWith: t('rcMadeWith'), no: t('rcNo') },
      });
      if (!alive) return;
      setBlob(b); setUrl(u => { if (u) URL.revokeObjectURL(u); return URL.createObjectURL(b); });
    }, 250);
    return () => { alive = false; clearTimeout(timer); };
  }, [tx, number, customer, showPhone, language, seller, profile?.phone]);

  const fileName = `recu-${number}.png`;
  const message = t('rcMessage', { name: customer.trim() || '', amount: Number(tx?.amount ?? 0).toLocaleString(), seller, link: INVITE }).replace(/\s+,/, ',');

  function download() {
    if (!url) return;
    const a = document.createElement('a'); a.href = url; a.download = fileName; a.click();
  }

  async function send() {
    if (!blob) return;
    const file = new File([blob], fileName, { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try { await nav.share({ files: [file], text: message }); return; } catch (e: unknown) { if (errorName(e) === 'AbortError') return; }
    }
    download();
    openWhatsApp('', message);
  }

  return (
    <Dialog open={!!tx} onOpenChange={o => { if (!o) { setCustomer(''); onClose(); } }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('rcDialogTitle')}</DialogTitle>
          <DialogDescription>{t('rcDialogHint')}</DialogDescription>
        </DialogHeader>
        <div className="rounded-xl overflow-hidden border bg-muted/30 flex justify-center">
          {url ? <img src={url} alt={t('rcTitle')} className="w-full max-w-[300px]" /> : <div className="h-80" />}
        </div>
        <Input className="h-12" maxLength={40} placeholder={t('rcCustomerName')} value={customer} onChange={e => setCustomer(e.target.value)} />
        <label className="flex items-center gap-2 text-sm min-h-11">
          <input type="checkbox" className="w-5 h-5 accent-primary" checked={showPhone} onChange={e => setShowPhone(e.target.checked)} />
          {t('rcShowPhone')}
        </label>
        <Button className="w-full h-12 text-lg gap-2" disabled={!blob} onClick={send}><Send className="w-5 h-5" /> {t('rcSend')}</Button>
        <Button variant="outline" className="w-full h-11 gap-2" disabled={!url} onClick={download}><Download className="w-4 h-4" /> {t('rcDownload')}</Button>
      </DialogContent>
    </Dialog>
  );
}
