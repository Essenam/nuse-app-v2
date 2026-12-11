import { useState, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Mic, MicOff, Camera, Upload, Loader2, RotateCcw, ArrowLeft, Check } from 'lucide-react';
import { saveTransaction, isNetworkError } from '@/lib/api';
import { SpeakButton } from '@/components/SpeakButton';
import { talk, spokenNumber } from '@/lib/talkBack';

import { useAuth } from '@/hooks/useAuth';
import { CategoryItem } from '@/lib/categories';

import { t } from '@/lib/i18n';
import { errorCodeFrom } from '@/lib/errors';
import { useLanguage } from '@/lib/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { getHelpImproveEwe } from '@/lib/voiceSettings';
import { parseSpokenAmount } from '@/lib/spokenAmount';

import type { InputMethod, ActivityDef } from './activities';
import { AmountKeypad, CategoryGrid } from './EntryControls';
/* -------------------------------------------------------------------------- */
/*  Image resize helper                                                        */
/* -------------------------------------------------------------------------- */

async function fileToResizedBase64(file: File, maxDim = 1600, quality = 0.8): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('img_failed'));
    i.src = dataUrl;
  });
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('ctx_failed');
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/* -------------------------------------------------------------------------- */
/*  Entry sheet — VOICE first, then manual, then photo                        */
/* -------------------------------------------------------------------------- */

import StockSalePicker, { type StockPick } from '@/components/StockSalePicker';
import { recordStockSale, saleLabel, applyOfflineSale, type Product } from '@/lib/stockApi';
import { enqueue, makePendingId, type PendingStockSale } from '@/lib/offlineQueue';
import { saveFinancialWrite } from '@/lib/financialWrites';

export default function EntrySheet({
  open,
  onClose,
  activity,
  date,
  categories,
  onAddCategoryClick,
}: {
  open: boolean;
  onClose: () => void;
  activity: ActivityDef;
  date: string;
  categories: CategoryItem[];
  onAddCategoryClick: () => void;
}) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Voice is always the default tab
  const [method, setMethod] = useState<InputMethod>('manual');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(activity.prefillCategory);
  const [stockPick, setStockPick] = useState<StockPick | null>(null);
  const [onCredit, setOnCredit] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const saveInFlight = useRef(false);
  const [saving, setSaving] = useState(false);

  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [origTranscript, setOrigTranscript] = useState('');
  const [scanning, setScanning] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [lowConfidence, setLowConfidence] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const recordedBlobRef = useRef<Blob | null>(null);

  const reset = () => {
    setAmount('');
    setDescription('');
    setCategory(activity.prefillCategory);
    setPhotoPreview(null);
    setLowConfidence(false);
    setTranscript('');
    setOrigTranscript('');
    setMethod('manual');
    setStockPick(null);
    setOnCredit(false); setCustName(''); setCustPhone('');
    recordedBlobRef.current = null;
  };

  type StockStatus = 'done' | 'queued' | 'failed';

  const stockNotice = (status: StockStatus) => {
    if (status === 'queued') toast({ title: t('stockWillSync'), duration: 4000 });
    if (status === 'failed') toast({ title: t('stockUpdateFailed'), variant: 'destructive', duration: 5000 });
  };

  const afterStock = async (sale?: PendingStockSale): Promise<StockStatus> => {
    if (!sale) return 'done';
    try {
      const left = await recordStockSale(sale);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product-sales'] });
      if (left !== null && stockPick) {
        toast({ title: t('stockNowLeft').replace('{name}', stockPick.product.name).replace('{n}', String(left)), duration: 3000 });
        if (left <= 3) talk(user?.id, 'talkStockLeft', { n: left, name: stockPick.product.name });
      }
      return 'done';
    } catch (e) {
      if (isNetworkError(e)) {
        try {
          await enqueue({ id: makePendingId(), kind: 'stock_sale', sale, createdAt: Date.now() });
          return 'queued';
        } catch { return 'failed'; }
      }
      console.error('Stock sale could not be saved', e);
      return 'failed';
    }
  };

  const saveEntry = async () => {
    const amt = parseFloat(amount);
    if (!Number.isFinite(amt) || amt <= 0 || !user) return;

    const finalDesc = description.trim() || (stockPick ? saleLabel(stockPick.product.name, stockPick.qty) : '');

    const credit = onCredit && activity.txType === 'income';
    const stockSale: PendingStockSale | undefined = stockPick && activity.txType === 'income' ? {
      saleId: crypto.randomUUID(),
      productId: stockPick.product.id,
      qty: stockPick.qty,
      amount: amt,
      unitCost: stockPick.product.cost_price,
      onCredit: credit,
      date,
    } : undefined;

    if (credit) {
      if (!custName.trim()) return;
      if (!navigator.onLine) { toast({ title: t('saleCreditOnline'), variant: 'destructive' }); return; }
      try {
        const result = await saveFinancialWrite({ operationId: stockSale?.saleId ?? crypto.randomUUID(), kind: 'credit_sale', payload: {
          customerName: custName, customerPhone: custPhone, description: finalDesc, amount: amt, date,
          stockSale: stockSale ? { productId: stockSale.productId, qty: stockSale.qty, unitCost: stockSale.unitCost } : null,
        } });
        if (result.queued) {
          toast({ title: t('savedOffline') });
          talk(user.id, 'talkSavedOffline', { amount: spokenNumber(amt) });
          if (stockSale) stockNotice('queued');
          reset(); onClose(); return;
        }
      } catch { toast({ title: t('saveFailed'), variant: 'destructive' }); talk(user.id, 'talkSaveFailed'); return; }
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product-sales'] });
      toast({ title: `✓ ${t('saleCreditSaved')} · ${amt.toLocaleString()} CFA`, duration: 2500 });
      talk(user.id, 'talkCreditSale', { name: custName.trim(), amount: spokenNumber(amt) });
      reset(); onClose(); return;
    }

    let queued = false;
    try {
      const res = await saveTransaction({
        user_id: user.id,
        type: activity.txType,
        amount: amt,
        description: finalDesc,
        category: category || activity.prefillCategory || 'other',
        date,
      }, stockSale);
      queued = res.queued;
    } catch (e) {
      toast({ title: t('saveFailed'), variant: 'destructive' });
      talk(user.id, 'talkSaveFailed');
      return;
    }
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    talk(user.id, queued ? 'talkSavedOffline' : activity.txType === 'income' ? 'talkSale' : 'talkExpense', { amount: spokenNumber(amt) });
    let stockStatus: StockStatus = 'done';
    if (stockSale) {
      if (queued) {
        queryClient.setQueryData<Product[]>(['products', user.id], old => old ? applyOfflineSale(old, stockSale) : old);
        stockStatus = 'queued';
      } else {
        stockStatus = await afterStock(stockSale);
      }
    }
    toast({
      title: queued ? `${t('savedOffline')} · ${amt.toLocaleString()} CFA` : `✓ ${amt.toLocaleString()} CFA`,
      duration: 2500,
    });
    stockNotice(stockStatus);
    reset();
    onClose();
  };

  const handleSave = async () => {
    if (saveInFlight.current) return;
    saveInFlight.current = true;
    setSaving(true);
    try { await saveEntry(); }
    finally { saveInFlight.current = false; setSaving(false); }
  };

  const buildKeywords = (): string => {
    const labels = categories.map((c) => t(c.labelKey));
    return [...labels, 'CFA', 'francs'].filter(Boolean).join(',');
  };

  const startVoice = async () => {
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      toast({ title: t('voiceNotSupported'), variant: 'destructive' });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(audioChunksRef.current, { type: mr.mimeType || 'audio/webm' });
        recordedBlobRef.current = blob;
        await transcribeBlob(blob);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch (err) {
      console.error('mic error', err);
      toast({ title: t('micPermissionDenied'), variant: 'destructive' });
    }
  };

  const stopVoice = () => {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== 'inactive') mr.stop();
    setRecording(false);
  };

  const transcribeBlob = async (blob: Blob) => {
    setTranscribing(true);
    try {
      const form = new FormData();
      form.append('file', blob, 'voice.webm');
      form.append('language', language);
      form.append('keywords', buildKeywords());
      const { data, error } = await supabase.functions.invoke('transcribe-voice', { body: form });
      if (error) {
        console.error('transcribe error', error);
        const code = await errorCodeFrom(error, data);
        toast({
          title: code === 'daily_limit' ? t('aiDailyLimit') : code === 'audio_too_large' ? t('audioTooLong') : t('transcribeFailed'),
          variant: 'destructive',
        });
        return;
      }
      const text: string = data?.text ?? '';
      setOrigTranscript(text);
      setTranscript(text);
      const spoken = parseSpokenAmount(text);
      if (spoken && !amount) setAmount(String(spoken));
    } catch (e) {
      console.error('transcribe fatal', e);
      toast({ title: t('transcribeFailed'), variant: 'destructive' });
    } finally {
      setTranscribing(false);
    }
  };

  const confirmTranscript = async () => {
    const corrected = transcript.trim();
    setDescription((prev) => (prev ? `${prev} ${corrected}` : corrected));
    const spoken = parseSpokenAmount(corrected);
    if (spoken && !amount) setAmount(String(spoken));
    else if (!amount) toast({ title: t('voiceNoAmount'), duration: 3500 });

    const blob = recordedBlobRef.current;
    if (
      user &&
      corrected &&
      corrected !== origTranscript.trim() &&
      blob &&
      getHelpImproveEwe(user.id)
    ) {
      try {
        const path = `${user.id}/${Date.now()}.webm`;
        const up = await supabase.storage.from('voice-corrections').upload(path, blob, {
          contentType: blob.type || 'audio/webm',
          upsert: false,
        });
        if (!up.error) {
          await supabase.from('voice_corrections').insert({
            user_id: user.id,
            language,
            original_transcript: origTranscript,
            corrected_transcript: corrected,
            audio_path: path,
            consent_to_training: true, // only reached when user has opted-in via helpImproveEwe toggle
          });
          toast({ title: t('correctionThanks'), duration: 2500 });
        }
      } catch {
        // silent
      }
    }
    setTranscript('');
    setOrigTranscript('');
    recordedBlobRef.current = null;
  };

  const scanReceipt = async (file: File) => {
    setScanning(true);
    setLowConfidence(false);
    try {
      const base64 = await fileToResizedBase64(file);
      setPhotoPreview(base64);
      const cats = categories.map((c) => ({ id: c.id, label: t(c.labelKey) }));
      const { data, error } = await supabase.functions.invoke('scan-receipt', {
        body: { imageBase64: base64, type: activity.txType, categories: cats, language },
      });
      if (error) {
        const code = await errorCodeFrom(error, data);
        toast({ title: code === 'daily_limit' ? t('aiDailyLimit') : t('scanFailed'), variant: 'destructive' });
        return;
      }
      if (data?.amount) setAmount(String(Math.round(Number(data.amount))));
      if (data?.description) setDescription(data.description);
      if (data?.suggested_category_id) setCategory(data.suggested_category_id);
      if (data?.confidence === 'low') setLowConfidence(true);
      toast({ title: t('scanned'), duration: 2500 });
    } catch {
      toast({ title: t('scanFailed'), variant: 'destructive' });
    } finally {
      setScanning(false);
    }
  };

  const openPicker = (useCamera: boolean) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (useCamera) input.capture = 'environment';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) scanReceipt(file);
    };
    input.click();
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? null : handleClose())}>
      <DialogContent className="w-[calc(100%_-_1rem)] max-w-md p-0 gap-0 max-h-[calc(100dvh_-_1rem)] overflow-y-auto rounded-xl">
        <DialogHeader className="px-4 pt-4 pb-2 border-b">
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="text-xl">{activity.iconEmoji}</span>
            {t(activity.labelKey)}
            <SpeakButton textKey={activity.labelKey} className="ml-1" />
          </DialogTitle>
        </DialogHeader>

        <div className="p-4 space-y-4">
          {/* Tabs — Voice is always first and the default */}
          <Tabs
            value={method}
            onValueChange={(v) => {
              if (method === 'voice' && v !== 'voice' && recording) stopVoice();
              setMethod(v as InputMethod);
            }}
          >
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="manual">{t('manual')}</TabsTrigger>
              <TabsTrigger value="voice">{t('voice')}</TabsTrigger>
              <TabsTrigger value="photo">{t('photo')}</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Category grid — only for sale and business_expense */}
          {!activity.simpleMode && (
            <CategoryGrid
              items={categories}
              selected={category}
              onSelect={setCategory}
              onAdd={onAddCategoryClick}
            />
          )}

          {/* ── Voice ── */}
          {method === 'voice' && (
            <div className="flex flex-col items-center gap-3 py-2">
              <button
                onClick={recording ? stopVoice : startVoice}
                disabled={transcribing}
                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all disabled:opacity-50 shadow-md ${
                  recording
                    ? 'bg-destructive text-destructive-foreground animate-pulse'
                    : 'bg-primary text-primary-foreground'
                }`}
              >
                {recording ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
              </button>
              <p className="text-xs text-muted-foreground">
                {transcribing
                  ? t('transcribing')
                  : recording
                  ? t('listening')
                  : t('tapToRecord')}
              </p>
              {transcribing && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
              {(transcript || origTranscript) && !transcribing && (
                <div className="w-full space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">{t('transcriptHeading')}</p>
                  <Textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder={t('editTranscript')}
                    className="min-h-[72px] text-sm"
                  />
                  <Button onClick={confirmTranscript} variant="outline" className="w-full h-10 gap-2">
                    <Check className="w-4 h-4" />
                    {t('confirmTranscript')}
                  </Button>
                </div>
              )}
              <Input
                type="number"
                inputMode="numeric"
                placeholder={`${t('amount')} (CFA)`}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-12 text-lg font-semibold"
              />
              {!activity.simpleMode && description && !transcript && (
                <Input
                  placeholder={t('optionalNote')}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="h-11"
                />
              )}
            </div>
          )}

          {/* ── Manual keypad ── */}
          {method === 'manual' && (
            <AmountKeypad amount={amount} setAmount={setAmount} />
          )}

          {/* ── Photo / receipt scan ── */}
          {method === 'photo' && (
            <div className="space-y-2">
              {!photoPreview ? (
                <div className="flex gap-2">
                  <Button
                    onClick={() => openPicker(true)}
                    variant="outline"
                    disabled={scanning}
                    className="flex-1 h-11 gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    {t('takePhoto')}
                  </Button>
                  <Button
                    onClick={() => openPicker(false)}
                    variant="outline"
                    disabled={scanning}
                    className="flex-1 h-11 gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    {t('uploadPhoto')}
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <img
                    src={photoPreview}
                    alt={t('receiptAlt')}
                    className="w-full max-h-40 object-contain rounded-xl border border-border bg-muted"
                  />
                  <Button
                    onClick={() => openPicker(false)}
                    variant="outline"
                    disabled={scanning}
                    className="w-full h-9 gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {t('retake')}
                  </Button>
                </div>
              )}
              {scanning && (
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t('scanning')}
                </div>
              )}
              {lowConfidence && !scanning && (
                <p className="text-xs text-destructive text-center">{t('verifyValues')}</p>
              )}
              <Input
                type="number"
                inputMode="numeric"
                placeholder={`${t('amount')} (CFA)`}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-12 text-lg font-semibold"
                disabled={scanning}
              />
            </div>
          )}

          {activity.txType === 'income' && user && (
            <StockSalePicker userId={user.id} value={stockPick} onChange={(v) => {
              setStockPick(v);
              if (v?.product.price && (!amount || amount === String((stockPick?.product.price ?? 0) * (stockPick?.qty ?? 0)))) setAmount(String(v.product.price * v.qty));
            }} />
          )}

          {activity.txType === 'income' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant={onCredit ? 'outline' : 'default'} className="h-11" onClick={() => setOnCredit(false)}>💵 {t('salePaid')}</Button>
                <Button type="button" variant={onCredit ? 'default' : 'outline'} className="h-11" onClick={() => setOnCredit(true)}>🤝 {t('saleCredit')}</Button>
              </div>
              {onCredit && (<>
                <Input aria-label={t('saleCreditName')} placeholder={t('saleCreditName')} value={custName} maxLength={80} onChange={(e) => setCustName(e.target.value)} className="h-11" />
                <Input aria-label={t('saleCreditPhone')} placeholder={t('saleCreditPhone')} inputMode="tel" value={custPhone} maxLength={30} onChange={(e) => setCustPhone(e.target.value)} className="h-11" />
              </>)}
              {stockPick?.product.cost_price != null && parseFloat(amount) > 0 && (
                <p className="text-sm text-primary font-medium">{t('stockSaleMargin').replace('{amount}', (parseFloat(amount) - stockPick.product.cost_price * stockPick.qty).toLocaleString('fr-FR'))}</p>
              )}
            </div>
          )}

          {/* Optional note for simple-mode activities */}
          {activity.simpleMode && (
            <Input
              placeholder={t('optionalNote')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-11"
            />
          )}
        </div>

        <DialogFooter className="sticky bottom-0 bg-card px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 border-t grid grid-cols-2 gap-2 sm:gap-2">
          <Button variant="outline" onClick={handleClose} className="w-full h-12">
            <ArrowLeft className="w-4 h-4 mr-1" />
            {t('cancel')}
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !amount || scanning || transcribing || recording || (onCredit && activity.txType === 'income' && !custName.trim())}
            className="w-full h-12 text-base font-semibold"
          >
            {t('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
