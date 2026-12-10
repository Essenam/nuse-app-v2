import { useState, useRef, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Mic,
  MicOff,
  Camera,
  Upload,
  Delete,
  Plus,
  Loader2,
  RotateCcw,
  CalendarDays,
  ArrowLeft,
  Check,
} from 'lucide-react';
import { saveTransaction, getTransactionOverview, getTransactionPage, isPendingTx, stripPendingPrefix, resolvePendingTx, isNetworkError } from '@/lib/api';
import { SpeakButton } from '@/components/SpeakButton';
import { StreakChip } from '@/components/StreakChip';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { computeStreak } from '@/lib/gamification';
import { useAuth } from '@/hooks/useAuth';
import { CategoryItem } from '@/lib/categories';
import { getCategoriesFor, addUserCategory } from '@/lib/userCategories';
import { t, catLabel } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { getHelpImproveEwe } from '@/lib/voiceSettings';
import { parseSpokenAmount } from '@/lib/spokenAmount';

type InputMethod = 'voice' | 'manual' | 'photo';
type TxType = 'income' | 'expense';
type ActivityId = 'sale' | 'business_expense' | 'home_withdrawal' | 'savings';

/* -------------------------------------------------------------------------- */
/*  Activity type definitions                                                  */
/* -------------------------------------------------------------------------- */

interface ActivityDef {
  id: ActivityId;
  labelKey: string;
  subtitleKey: string;
  colorBg: string;
  colorBorder: string;
  colorText: string;
  iconEmoji: string;
  txType: TxType;
  prefillCategory: string;
  /** When true: hide category grid, just amount + optional note */
  simpleMode: boolean;
}

const ACTIVITIES: ActivityDef[] = [
  {
    id: 'sale',
    labelKey: 'activitySale',
    subtitleKey: 'activitySaleDesc',
    colorBg: 'bg-success/10',
    colorBorder: 'border-success/30',
    colorText: 'text-success',
    iconEmoji: '💰',
    txType: 'income',
    prefillCategory: 'sales',
    simpleMode: false,
  },
  {
    id: 'business_expense',
    labelKey: 'activityExpense',
    subtitleKey: 'activityExpenseDesc',
    colorBg: 'bg-destructive/10',
    colorBorder: 'border-destructive/30',
    colorText: 'text-destructive',
    iconEmoji: '💸',
    txType: 'expense',
    prefillCategory: '',
    simpleMode: false,
  },
  {
    id: 'home_withdrawal',
    labelKey: 'activityHome',
    subtitleKey: 'activityHomeDesc',
    colorBg: 'bg-amber-500/10',
    colorBorder: 'border-amber-500/30',
    colorText: 'text-amber-600',
    iconEmoji: '🏠',
    txType: 'expense',
    prefillCategory: 'home_withdrawal',
    simpleMode: true,
  },
  {
    id: 'savings',
    labelKey: 'activitySavings',
    subtitleKey: 'activitySavingsDesc',
    colorBg: 'bg-primary/10',
    colorBorder: 'border-primary/30',
    colorText: 'text-primary',
    iconEmoji: '🏦',
    txType: 'expense',
    prefillCategory: 'savings',
    simpleMode: true,
  },
];

/* -------------------------------------------------------------------------- */
/*  Numeric keypad                                                             */
/* -------------------------------------------------------------------------- */

function AmountKeypad({
  amount,
  setAmount,
}: {
  amount: string;
  setAmount: (v: string) => void;
}) {
  const handleKey = (key: string) => {
    if (key === 'backspace') setAmount(amount.slice(0, -1));
    else if (key === '000') setAmount(amount + '000');
    else setAmount(amount + key);
  };
  const displayAmount = amount ? parseInt(amount, 10).toLocaleString() : '0';

  return (
    <div className="space-y-3">
      <div className="border border-border rounded-xl py-3 px-4 text-center bg-background">
        <span className="text-2xl font-bold text-primary">{displayAmount} </span>
        <span className="text-base font-semibold text-muted-foreground">CFA</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((k) => (
          <button
            key={k}
            onClick={() => handleKey(k)}
            className="h-12 rounded-xl border border-border text-lg font-semibold bg-background hover:bg-accent active:bg-accent/70 transition-colors"
          >
            {k}
          </button>
        ))}
        <button
          aria-label={t('ariaEraseDigit')}
          onClick={() => handleKey('backspace')}
          className="h-12 rounded-xl border border-border bg-accent/30 hover:bg-accent active:bg-accent/70 transition-colors flex items-center justify-center"
        >
          <Delete className="w-5 h-5" />
        </button>
        <button
          onClick={() => handleKey('0')}
          className="h-12 rounded-xl border border-border text-lg font-semibold bg-background hover:bg-accent active:bg-accent/70 transition-colors"
        >
          0
        </button>
        <button
          onClick={() => handleKey('000')}
          className="h-12 rounded-xl border border-border text-lg font-semibold bg-background hover:bg-accent active:bg-accent/70 transition-colors"
        >
          000
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Category grid                                                              */
/* -------------------------------------------------------------------------- */

function CategoryGrid({
  items,
  selected,
  onSelect,
  onAdd,
}: {
  items: CategoryItem[];
  selected: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onSelect(item.id === selected ? '' : item.id)}
          className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border-2 transition-all ${
            selected === item.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-card hover:bg-accent/50'
          }`}
        >
          <span className="text-xl">{item.icon}</span>
          <span className="text-[11px] font-medium text-foreground leading-tight text-center">
            {t(item.labelKey)}
          </span>
        </button>
      ))}
      <button
        onClick={onAdd}
        className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border-2 border-dashed border-border bg-card hover:bg-accent/50 transition-all"
      >
        <Plus className="w-5 h-5 text-primary" />
        <span className="text-[11px] font-medium text-foreground leading-tight text-center">
          {t('addCategory')}
        </span>
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Add-category dialog                                                        */
/* -------------------------------------------------------------------------- */

function AddCategoryDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: (icon: string, label: string) => void;
}) {
  const [icon, setIcon] = useState('➕');
  const [label, setLabel] = useState('');
  const emojiOptions = [
    '🛒', '💵', '🎒', '🍞', '🥤', '🚲', '📚', '🧴',
    '🪑', '🧺', '🌽', '🍳', '🧂', '🪙', '🧼', '✨',
  ];
  const submit = () => {
    if (!label.trim()) return;
    onAdd(icon, label.trim());
    setLabel('');
    setIcon('➕');
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('addCategory')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder={t('name')}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={30}
            className="h-12"
          />
          <div>
            <p className="text-xs text-muted-foreground mb-2">{t('iconLabel')}</p>
            <div className="grid grid-cols-8 gap-1">
              {emojiOptions.map((e) => (
                <button
                  key={e}
                  onClick={() => setIcon(e)}
                  className={`h-9 rounded-lg border text-lg ${
                    icon === e ? 'border-primary bg-primary/10' : 'border-border bg-card'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
            {t('cancel')}
          </Button>
          <Button onClick={submit} disabled={!label.trim()} className="flex-1">
            {t('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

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

function EntrySheet({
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
      if (left !== null && stockPick) toast({ title: t('stockNowLeft').replace('{name}', stockPick.product.name).replace('{n}', String(left)), duration: 3000 });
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
          if (stockSale) stockNotice('queued');
          reset(); onClose(); return;
        }
      } catch { toast({ title: t('saveFailed'), variant: 'destructive' }); return; }
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product-sales'] });
      toast({ title: `✓ ${t('saleCreditSaved')} · ${amt.toLocaleString()} CFA`, duration: 2500 });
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
      return;
    }
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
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
        toast({ title: t('transcribeFailed'), variant: 'destructive' });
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
        toast({ title: t('scanFailed'), variant: 'destructive' });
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

/* -------------------------------------------------------------------------- */
/*  Activity card (2×2 grid on the main screen)                               */
/* -------------------------------------------------------------------------- */

function ActivityCard({
  activity,
  todayTotal,
  onClick,
}: {
  activity: ActivityDef;
  todayTotal: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative w-full min-h-[148px] text-left rounded-2xl border-2 ${activity.colorBorder} ${activity.colorBg} p-3.5 hover:opacity-90 active:opacity-75 transition-all`}
    >
      {/* Audio guide button — top right, only shown when enabled */}
      <div className="absolute top-2 right-2">
        <SpeakButton textKey={activity.labelKey} />
      </div>

      <div className="text-3xl mb-2">{activity.iconEmoji}</div>
      <p className={`pr-7 text-sm min-[380px]:text-base font-bold leading-snug break-words ${activity.colorText}`}>{t(activity.labelKey)}</p>
      <p className="text-[11px] min-[380px]:text-xs leading-snug text-muted-foreground mt-1 break-words">{t(activity.subtitleKey)}</p>
      {todayTotal > 0 && (
        <p className={`text-sm font-semibold mt-2 ${activity.colorText}`}>
          {todayTotal.toLocaleString()} CFA {t('today')}
        </p>
      )}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main page                                                                  */
/* -------------------------------------------------------------------------- */

export default function Record() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [openActivity, setOpenActivity] = useState<ActivityId | null>(null);
  const [addOpenIncome, setAddOpenIncome] = useState(false);
  const [addOpenExpense, setAddOpenExpense] = useState(false);
  const [catVersion, setCatVersion] = useState(0);

  const incomeCats = useMemo(
    () => getCategoriesFor('income', user?.id, profile?.business_types),
    [user?.id, profile?.business_types, catVersion],
  );
  const expenseCats = useMemo(
    () => getCategoriesFor('expense', user?.id, profile?.business_types),
    [user?.id, profile?.business_types, catVersion],
  );

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', user?.id, 'overview'],
    queryFn: () => getTransactionOverview(user!.id),
    enabled: !!user,
  });

  const todays = transactions.filter((tx) => tx.date === date);
  const { data: recentTransactions = [] } = useQuery({
    queryKey: ['transactions', user?.id, 'recent'],
    queryFn: () => user ? getTransactionPage(user.id, 0, 5) : Promise.resolve([]),
    enabled: !!user,
  });
  // Confirmed = not pending (pending entries are tracked separately, not in totals)
  const confirmedTxs = transactions.filter((tx) => !isPendingTx(tx));
  const confirmedTodays = todays.filter((tx) => !isPendingTx(tx));
  const pendingTxs = transactions.filter((tx) => isPendingTx(tx));
  const hasAnyActivity = confirmedTxs.length > 0;
  const { current: streak } = computeStreak(confirmedTxs);

  // Week chart data — confirmed transactions only
  const days = [t('dayMon'), t('dayTue'), t('dayWed'), t('dayThu'), t('dayFri'), t('daySat'), t('daySun')];
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const weekData = days.map((name, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const ds = d.toISOString().slice(0, 10);
    const dayTxs = confirmedTxs.filter((tx) => tx.date === ds);
    return {
      name,
      income:   dayTxs.filter((tx) => tx.type === 'income').reduce((s: number, tx) => s + Number(tx.amount), 0),
      expenses: dayTxs.filter((tx) => tx.type === 'expense').reduce((s: number, tx) => s + Number(tx.amount), 0),
    };
  });

  // Per-activity totals for today — confirmed only
  const totals: Record<ActivityId, number> = {
    sale: confirmedTodays
      .filter((tx) => tx.type === 'income')
      .reduce((s: number, tx) => s + Number(tx.amount), 0),
    business_expense: confirmedTodays
      .filter(
        (tx) =>
          tx.type === 'expense' &&
          tx.category !== 'home_withdrawal' &&
          tx.category !== 'savings',
      )
      .reduce((s: number, tx) => s + Number(tx.amount), 0),
    home_withdrawal: confirmedTodays
      .filter((tx) => tx.category === 'home_withdrawal')
      .reduce((s: number, tx) => s + Number(tx.amount), 0),
    savings: confirmedTodays
      .filter((tx) => tx.category === 'savings')
      .reduce((s: number, tx) => s + Number(tx.amount), 0),
  };

  const handleAddCategory = (type: TxType) => (icon: string, label: string) => {
    if (!user) return;
    addUserCategory(user.id, type, { icon, label });
    setCatVersion((v) => v + 1);
  };

  const activeActivity = ACTIVITIES.find((a) => a.id === openActivity) ?? null;
  const getCatsForActivity = (a: ActivityDef) =>
    a.txType === 'income' ? incomeCats : expenseCats;

  const dateLabel = (() => {
    if (date === today) return t('today');
    try {
      return new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    } catch {
      return date;
    }
  })();

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-5 max-w-lg mx-auto">

      {/* Greeting */}
      <div className="flex items-start justify-between gap-2 mb-5">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight break-words">
            {t('hello')}, {profile?.name || t('friend')} 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{dateLabel}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {streak > 0 && <StreakChip days={streak} />}
          {/* Date picker trigger */}
          <button
            onClick={() => setShowDatePicker((v) => !v)}
            aria-label={t('date')}
            className="inline-flex w-11 h-11 items-center justify-center rounded-full border border-border bg-card text-xs font-medium text-muted-foreground hover:bg-accent/50 transition-colors"
          >
            <CalendarDays className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      {showDatePicker && (
        <div className="mb-4 flex items-center gap-2">
          <Input
            type="date"
            value={date}
            onChange={(e) => { setDate(e.target.value); setShowDatePicker(false); }}
            className="h-10 max-w-[200px]"
          />
          <Button variant="ghost" size="sm" onClick={() => { setDate(today); setShowDatePicker(false); }}>
            {t('cancel')}
          </Button>
        </div>
      )}

      {/* 2×2 activity type grid */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {ACTIVITIES.map((a) => (
          <ActivityCard
            key={a.id}
            activity={a}
            todayTotal={totals[a.id]}
            onClick={() => setOpenActivity(a.id)}
          />
        ))}
      </div>

      {/* ── Pending items ── */}
      {pendingTxs.length > 0 && (
        <Card className="mb-4 border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20">
          <CardContent className="pt-4 pb-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <h3 className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                {t('pendingSection')}
              </h3>
              <span className="ml-auto text-xs font-bold bg-amber-500/20 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-full">
                {pendingTxs.length}
              </span>
            </div>
            <div className="divide-y divide-amber-100 dark:divide-amber-900 -mx-1">
              {pendingTxs.map((tx) => {
                const isIncome = tx.type === 'income';
                const label = stripPendingPrefix(tx.description) || catLabel(tx.category || 'other');
                const actionLabel = isIncome ? t('markReceived') : t('markPaid');
                return (
                  <div key={tx.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 py-2.5 px-1">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm bg-amber-100 dark:bg-amber-900/40">
                      {isIncome ? '⏳' : '🕐'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{label || catLabel(tx.category || 'other')}</p>
                      <p className="text-xs text-muted-foreground">
                        {Number(tx.amount).toLocaleString()} CFA · {tx.date}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="col-start-2 min-h-10 justify-self-start text-xs border-amber-300 text-amber-700 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-400 whitespace-normal"
                      onClick={async () => {
                        await resolvePendingTx(tx.id, tx.description);
                        queryClient.invalidateQueries({ queryKey: ['transactions', user?.id] });
                        toast({ title: t('resolvedSuccess'), duration: 2000 });
                      }}
                    >
                      {actionLabel}
                    </Button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── This Week chart ── */}
      {hasAnyActivity && (
        <Card className="mb-4 mt-6">
          <CardContent className="pt-4 pb-2">
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">{t('weeklyOverview')}</h3>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={weekData} barGap={2}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis hide />
                <Tooltip
                  formatter={(val: number) => `${val.toLocaleString()} CFA`}
                  contentStyle={{ borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="income"   fill="hsl(142, 45%, 42%)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar dataKey="expenses" fill="hsl(8, 45%, 70%)"   radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* ── Recent transactions ── */}
      {hasAnyActivity && (
        <Card className="mb-4">
          <CardContent className="pt-4 pb-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-muted-foreground">{t('recentTransactions')}</h3>
              <button
                onClick={() => navigate('/history')}
                className="text-xs font-medium text-primary inline-flex items-center gap-0.5 min-h-[32px]"
              >
                {t('seeAll')} <ArrowUpCircle className="w-3 h-3 ml-0.5 rotate-90" />
              </button>
            </div>
            <div className="divide-y divide-border -mx-1">
              {recentTransactions.filter(tx => !isPendingTx(tx)).map((tx) => {
                const isIncome = tx.type === 'income';
                const emoji =
                  tx.category === 'home_withdrawal' ? '🏠'
                  : tx.category === 'savings' ? '🏦'
                  : isIncome ? '💰' : '💸';
                const desc = stripPendingPrefix(tx.description);
                const label = desc || catLabel(tx.category || 'other');
                return (
                  <button
                    key={tx.id}
                    onClick={() => navigate('/history')}
                    className="w-full flex items-center gap-3 py-2.5 px-1 hover:bg-accent/30 rounded transition-colors text-left"
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-base ${isIncome ? 'bg-success/10' : 'bg-destructive/10'}`}>
                      {emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{label}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(tx.date).toLocaleDateString()} · {catLabel(tx.category || 'other')}
                      </p>
                    </div>
                    <span className={`font-bold text-sm whitespace-nowrap ${isIncome ? 'text-success' : 'text-destructive'}`}>
                      {isIncome ? '+' : '−'}{Number(tx.amount).toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Entry sheet — only rendered when an activity is open */}
      {activeActivity && (
        <EntrySheet
          open={openActivity !== null}
          onClose={() => setOpenActivity(null)}
          activity={activeActivity}
          date={date}
          categories={getCatsForActivity(activeActivity)}
          onAddCategoryClick={() =>
            activeActivity.txType === 'income'
              ? setAddOpenIncome(true)
              : setAddOpenExpense(true)
          }
        />
      )}

      <AddCategoryDialog
        open={addOpenIncome}
        onOpenChange={setAddOpenIncome}
        onAdd={handleAddCategory('income')}
      />
      <AddCategoryDialog
        open={addOpenExpense}
        onOpenChange={setAddOpenExpense}
        onAdd={handleAddCategory('expense')}
      />
    </div>
  );
}
