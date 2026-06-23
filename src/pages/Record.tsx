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
import { saveTransaction, getTransactions } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { CategoryItem } from '@/lib/categories';
import { getCategoriesFor, addUserCategory } from '@/lib/userCategories';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { getHelpImproveEwe } from '@/lib/voiceSettings';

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
            <p className="text-xs text-muted-foreground mb-2">Icon</p>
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
  const [method, setMethod] = useState<InputMethod>('voice');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(activity.prefillCategory);

  // "Was money received?" for sales / "Was it paid?" for expenses
  const [received, setReceived] = useState<boolean | null>(null);
  const [paid, setPaid] = useState<boolean | null>(null);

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
    setReceived(null);
    setPaid(null);
    setPhotoPreview(null);
    setLowConfidence(false);
    setTranscript('');
    setOrigTranscript('');
    setMethod('voice');
    recordedBlobRef.current = null;
  };

  const handleSave = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0 || !user) return;

    let finalDesc = description.trim();
    if (activity.id === 'sale' && received === false) {
      finalDesc = `[${t('pendingReceipt')}] ${finalDesc}`.trim();
    }
    if (activity.id === 'business_expense' && paid === false) {
      finalDesc = `[${t('pendingPayment')}] ${finalDesc}`.trim();
    }

    await saveTransaction({
      user_id: user.id,
      type: activity.txType,
      amount: amt,
      description: finalDesc,
      category: category || activity.prefillCategory || 'other',
      date,
    });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    toast({ title: `✓ ${amt.toLocaleString()} CFA`, duration: 2000 });
    reset();
    onClose();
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
      const numbers = text.replace(/[\s ]/g, '').match(/\d+/g);
      if (numbers && !amount) setAmount(numbers[0]);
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
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (file) scanReceipt(file);
    };
    input.click();
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const showReceivedToggle = activity.id === 'sale';
  const showPaidToggle = activity.id === 'business_expense';

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? null : handleClose())}>
      <DialogContent className="max-w-md p-0 gap-0 max-h-[92vh] overflow-y-auto">
        <DialogHeader className="px-4 pt-4 pb-2 border-b">
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="text-xl">{activity.iconEmoji}</span>
            {t(activity.labelKey)}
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
              <TabsTrigger value="voice">{t('voice')}</TabsTrigger>
              <TabsTrigger value="manual">{t('manual')}</TabsTrigger>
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

          {/* Received / Paid toggle */}
          {(showReceivedToggle || showPaidToggle) && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2">
                {showReceivedToggle ? t('receivedQuestion') : t('paidQuestion')}
              </p>
              <div className="flex gap-2">
                {([true, false] as const).map((val) => {
                  const current = showReceivedToggle ? received : paid;
                  const setter = showReceivedToggle ? setReceived : setPaid;
                  return (
                    <button
                      key={String(val)}
                      onClick={() => setter(val)}
                      className={`flex-1 h-10 rounded-xl border-2 text-sm font-semibold transition-all ${
                        current === val
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-card text-muted-foreground'
                      }`}
                    >
                      {val ? t('yes') : t('no')}
                    </button>
                  );
                })}
              </div>
              {((showReceivedToggle && received === false) ||
                (showPaidToggle && paid === false)) && (
                <p className="text-xs text-amber-600 mt-1.5">
                  {showReceivedToggle ? t('pendingReceiptNote') : t('pendingPaymentNote')}
                </p>
              )}
            </div>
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
                    alt="receipt"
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

        <DialogFooter className="px-4 pb-4 pt-2 border-t gap-2 sm:gap-2">
          <Button variant="outline" onClick={handleClose} className="flex-1 h-11">
            <ArrowLeft className="w-4 h-4 mr-1" />
            {t('cancel')}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!amount || scanning || transcribing || recording}
            className="flex-1 h-11 text-base font-semibold"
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
      className={`w-full text-left rounded-2xl border-2 ${activity.colorBorder} ${activity.colorBg} p-4 hover:opacity-90 active:opacity-75 transition-all`}
    >
      <div className="text-3xl mb-2">{activity.iconEmoji}</div>
      <p className={`text-base font-bold ${activity.colorText}`}>{t(activity.labelKey)}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{t(activity.subtitleKey)}</p>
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
    queryKey: ['transactions', user?.id],
    queryFn: () => getTransactions(user!.id),
    enabled: !!user,
  });

  const todays = transactions.filter((tx: any) => tx.date === date);

  // Per-activity totals for today
  const totals: Record<ActivityId, number> = {
    sale: todays
      .filter((tx: any) => tx.type === 'income')
      .reduce((s: number, tx: any) => s + Number(tx.amount), 0),
    business_expense: todays
      .filter(
        (tx: any) =>
          tx.type === 'expense' &&
          tx.category !== 'home_withdrawal' &&
          tx.category !== 'savings',
      )
      .reduce((s: number, tx: any) => s + Number(tx.amount), 0),
    home_withdrawal: todays
      .filter((tx: any) => tx.category === 'home_withdrawal')
      .reduce((s: number, tx: any) => s + Number(tx.amount), 0),
    savings: todays
      .filter((tx: any) => tx.category === 'savings')
      .reduce((s: number, tx: any) => s + Number(tx.amount), 0),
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
    <div className="pb-24 px-4 pt-5 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-1 text-center">{t('record')}</h1>

      {/* Date chip */}
      <div className="flex justify-center mb-5">
        <button
          onClick={() => setShowDatePicker((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-foreground hover:bg-accent/50 transition-colors"
        >
          <CalendarDays className="w-3.5 h-3.5" />
          {dateLabel}
        </button>
      </div>
      {showDatePicker && (
        <div className="mb-5 flex items-center justify-center gap-2">
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-10 max-w-[200px]"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDate(today);
              setShowDatePicker(false);
            }}
          >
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

      {/* Today's entries */}
      {todays.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2">{t('todaysEntries')}</p>
          <ul className="space-y-2">
            {todays.map((tx: any) => {
              const cats = tx.type === 'income' ? incomeCats : expenseCats;
              const cat = cats.find((c: CategoryItem) => c.id === tx.category);
              const emoji =
                tx.category === 'home_withdrawal'
                  ? '🏠'
                  : tx.category === 'savings'
                  ? '🏦'
                  : tx.type === 'income'
                  ? '💰'
                  : '💸';
              const rawDesc = (tx.description || '').replace(/^\[.+?\]\s*/, '').trim();
              const label = rawDesc || (cat ? t(cat.labelKey) : t(tx.type));
              const isPending = (tx.description || '').startsWith('[');
              const amountColor =
                tx.type === 'income'
                  ? 'text-success'
                  : tx.category === 'home_withdrawal'
                  ? 'text-amber-600'
                  : tx.category === 'savings'
                  ? 'text-primary'
                  : 'text-destructive';
              return (
                <li
                  key={tx.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card"
                >
                  <span className="text-xl flex-shrink-0">{emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{label}</p>
                    {isPending && (
                      <p className="text-xs text-amber-600">{t('pendingLabel')}</p>
                    )}
                  </div>
                  <span className={`text-sm font-bold whitespace-nowrap ${amountColor}`}>
                    {Number(tx.amount).toLocaleString()} CFA
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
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
