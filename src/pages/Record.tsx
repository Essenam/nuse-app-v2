import { useState, useRef, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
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
  ChevronRight,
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

type InputMethod = 'manual' | 'voice' | 'photo';
type TxType = 'income' | 'expense';

/* -------------------------------------------------------------------------- */
/*  Small reusable pieces                                                     */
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
  const emojiOptions = ['🛒', '💵', '🎒', '🍞', '🥤', '🚲', '📚', '🧴', '🪑', '🧺', '🌽', '🍳', '🧂', '🪙', '🧼', '✨'];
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
/*  Entry sheet (opens when user taps a summary card)                         */
/* -------------------------------------------------------------------------- */

function EntrySheet({
  open,
  onClose,
  txType,
  method,
  date,
  categories,
  onAddCategoryClick,
}: {
  open: boolean;
  onClose: () => void;
  txType: TxType;
  method: InputMethod;
  date: string;
  categories: CategoryItem[];
  onAddCategoryClick: () => void;
}) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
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

  const isIncome = txType === 'income';
  const title = isIncome ? t('mesVentes') : t('mesDepenses');
  const emoji = isIncome ? '💰' : '💸';

  const reset = () => {
    setAmount('');
    setDescription('');
    setCategory('');
    setPhotoPreview(null);
    setLowConfidence(false);
    setTranscript('');
    setOrigTranscript('');
    recordedBlobRef.current = null;
  };

  const handleSave = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0 || !user) return;
    await saveTransaction({
      user_id: user.id,
      type: txType,
      amount: amt,
      description: description.trim(),
      category: category || 'other',
      date,
    });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    toast({ title: `✓ ${amt.toLocaleString()} CFA`, duration: 2000 });
    reset();
    onClose();
  };

  const buildKeywords = (): string => {
    // Bias Scribe with category labels in the user's language — these are
    // exactly the words we expect them to say (banana, manioc, transport...).
    const labels = categories.map((c) => t(c.labelKey));
    // Add CFA + numerals — common in any transaction utterance.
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
      // Parse numbers → amount
      const numbers = text.replace(/[\s\u00A0]/g, '').match(/\d+/g);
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

    // If user edited and opted in to share corrections, persist for future training.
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
      } catch (e) {
        console.warn('save correction failed', e);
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
        body: { imageBase64: base64, type: txType, categories: cats, language },
      });
      if (error) {
        const ctx: any = (error as any).context;
        const status = ctx?.status;
        if (status === 429) toast({ title: t('scanRateLimited'), variant: 'destructive' });
        else if (status === 402) toast({ title: t('scanCreditsOut'), variant: 'destructive' });
        else toast({ title: t('scanFailed'), variant: 'destructive' });
        return;
      }
      if (data?.amount) setAmount(String(Math.round(Number(data.amount))));
      if (data?.description) setDescription(data.description);
      if (data?.suggested_category_id) setCategory(data.suggested_category_id);
      if (data?.confidence === 'low') setLowConfidence(true);
      toast({ title: t('scanned'), duration: 2500 });
    } catch (e) {
      console.error('scan error', e);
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

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? null : handleClose())}>
      <DialogContent className="max-w-md p-0 gap-0 max-h-[92vh] overflow-y-auto">
        <DialogHeader className="px-4 pt-4 pb-2 border-b">
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="text-xl">{emoji}</span>
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="p-4 space-y-4">
          {/* Expense category first */}
          {!isIncome && (
            <CategoryGrid
              items={categories}
              selected={category}
              onSelect={setCategory}
              onAdd={onAddCategoryClick}
            />
          )}

          {/* Method-specific input */}
          {method === 'manual' && <AmountKeypad amount={amount} setAmount={setAmount} />}

          {method === 'voice' && (
            <div className="flex flex-col items-center gap-3 py-2">
              <button
                onClick={recording ? stopVoice : startVoice}
                disabled={transcribing}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all disabled:opacity-50 ${
                  recording
                    ? 'bg-destructive text-destructive-foreground animate-pulse'
                    : 'bg-primary text-primary-foreground'
                }`}
              >
                {recording ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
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
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('transcriptHeading')}
                  </p>
                  <Textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder={t('editTranscript')}
                    className="min-h-[72px] text-sm"
                  />
                  <Button
                    onClick={confirmTranscript}
                    variant="outline"
                    className="w-full h-10 gap-2"
                  >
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
        </div>

        <DialogFooter className="px-4 pb-4 pt-2 border-t gap-2 sm:gap-2">
          <Button variant="outline" onClick={handleClose} className="flex-1 h-11">
            <ArrowLeft className="w-4 h-4" />
            {t('cancel')}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!amount || scanning}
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
/*  Big tappable summary card                                                 */
/* -------------------------------------------------------------------------- */

function SummaryCard({
  emoji,
  title,
  total,
  accent,
  onClick,
}: {
  emoji: string;
  title: string;
  total: number;
  accent: 'primary' | 'destructive';
  onClick: () => void;
}) {
  const stripe = accent === 'primary' ? 'bg-primary' : 'bg-destructive';
  const totalColor = accent === 'primary' ? 'text-primary' : 'text-destructive';
  return (
    <button
      onClick={onClick}
      className="relative w-full text-left rounded-2xl border border-border bg-card hover:bg-accent/30 active:bg-accent/50 transition-colors overflow-hidden shadow-sm"
    >
      <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${stripe}`} aria-hidden />
      <div className="flex items-center gap-4 p-5 pl-6">
        <span className="text-4xl shrink-0">{emoji}</span>
        <div className="flex-1 min-w-0">
          <p className="text-base font-bold text-foreground truncate">{title}</p>
          <p className="text-xs text-muted-foreground">{t('totalJournee')}</p>
          <p className={`text-lg font-bold mt-1 ${totalColor}`}>
            {total.toLocaleString()} CFA
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
      </div>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Article amount sheet (tap an article → enter the amount)                  */
/* -------------------------------------------------------------------------- */

function ArticleAmountSheet({
  article,
  date,
  onClose,
}: {
  article: CategoryItem | null;
  date: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');

  const open = !!article;

  const handleClose = () => {
    setAmount('');
    onClose();
  };

  const handleSave = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0 || !user || !article) return;
    await saveTransaction({
      user_id: user.id,
      type: 'income',
      amount: amt,
      description: t(article.labelKey),
      category: article.id,
      date,
    });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    toast({ title: `✓ ${t(article.labelKey)} — ${amt.toLocaleString()} CFA`, duration: 2000 });
    handleClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? null : handleClose())}>
      <DialogContent className="max-w-sm p-0 gap-0">
        <DialogHeader className="px-4 pt-4 pb-2 border-b">
          <DialogTitle className="flex items-center gap-3 text-base">
            <span className="text-3xl">{article?.icon}</span>
            <div className="flex-1 min-w-0 text-left">
              <p className="font-bold truncate">{article ? t(article.labelKey) : ''}</p>
              <p className="text-xs font-normal text-muted-foreground">{t('enterAmountFor')}</p>
            </div>
          </DialogTitle>
        </DialogHeader>
        <div className="p-4">
          <AmountKeypad amount={amount} setAmount={setAmount} />
        </div>
        <DialogFooter className="px-4 pb-4 pt-2 border-t gap-2 sm:gap-2">
          <Button variant="outline" onClick={handleClose} className="flex-1 h-11">
            {t('cancel')}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!amount}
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
/*  Main page                                                                 */
/* -------------------------------------------------------------------------- */

export default function Record() {
  const { user, profile } = useAuth();
  const [method, setMethod] = useState<InputMethod>('manual');
  const [view, setView] = useState<'maCaisse' | 'articles'>('maCaisse');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [openSheet, setOpenSheet] = useState<TxType | null>(null);
  const [addOpenIncome, setAddOpenIncome] = useState(false);
  const [addOpenExpense, setAddOpenExpense] = useState(false);
  const [addOpenArticle, setAddOpenArticle] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<CategoryItem | null>(null);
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

  const today = new Date().toISOString().slice(0, 10);
  const todays = transactions.filter((tx: any) => tx.date === today);
  const todayIncome = todays
    .filter((tx: any) => tx.type === 'income')
    .reduce((s: number, tx: any) => s + Number(tx.amount), 0);
  const todayExpense = todays
    .filter((tx: any) => tx.type === 'expense')
    .reduce((s: number, tx: any) => s + Number(tx.amount), 0);
  const todayItems = todays.filter((tx: any) => tx.type === 'income');

  // "Articles" = visual items (business-derived + user-added custom).
  // Filter out generic income categories (sales/salary/gift/other).
  const GENERIC_INCOME = new Set(['sales', 'salary', 'gift', 'other']);
  const articles = useMemo(
    () => incomeCats.filter((c) => !GENERIC_INCOME.has(c.id)),
    [incomeCats],
  );

  const handleAddCategory =
    (type: TxType) => (icon: string, label: string) => {
      if (!user) return;
      addUserCategory(user.id, type, { icon, label });
      setCatVersion((v) => v + 1);
    };

  return (
    <div className="pb-24 px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4 text-center">{t('record')}</h1>

      {/* Input methods (top) */}
      <Tabs value={method} onValueChange={(v) => setMethod(v as InputMethod)} className="mb-4">
        <TabsList className="w-full grid grid-cols-3">
          <TabsTrigger value="manual">{t('manual')}</TabsTrigger>
          <TabsTrigger value="voice" disabled className="opacity-60">
            <span className="flex items-center gap-1">
              {t('voice')}
              <span className="text-[9px] bg-muted text-muted-foreground px-1 py-0.5 rounded">bientôt</span>
            </span>
          </TabsTrigger>
          <TabsTrigger value="photo" disabled className="opacity-60">
            <span className="flex items-center gap-1">
              {t('photo')}
              <span className="text-[9px] bg-muted text-muted-foreground px-1 py-0.5 rounded">bientôt</span>
            </span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Data view tabs */}
      <Tabs value={view} onValueChange={(v) => setView(v as 'maCaisse' | 'articles')}>
        <TabsList className="w-full grid grid-cols-2 mb-4">
          <TabsTrigger value="maCaisse">{t('maCaisse')}</TabsTrigger>
          <TabsTrigger value="articles">{t('articles')}</TabsTrigger>
        </TabsList>

        <TabsContent value="maCaisse" className="space-y-4">
          <SummaryCard
            emoji="💰"
            title={t('mesVentes')}
            total={todayIncome}
            accent="primary"
            onClick={() => setOpenSheet('income')}
          />
          <SummaryCard
            emoji="💸"
            title={t('mesDepenses')}
            total={todayExpense}
            accent="destructive"
            onClick={() => setOpenSheet('expense')}
          />
        </TabsContent>

        <TabsContent value="articles" className="space-y-3">
          {/* Visual article grid */}
          <div className="grid grid-cols-3 gap-2">
            {articles.map((a) => (
              <button
                key={a.id}
                onClick={() => setSelectedArticle(a)}
                className="flex flex-col items-center justify-center gap-1 p-3 rounded-2xl border border-border bg-card hover:bg-accent/40 active:bg-accent/60 transition-colors shadow-sm"
              >
                <span className="text-3xl">{a.icon}</span>
                <span className="text-xs font-medium text-foreground leading-tight text-center">
                  {t(a.labelKey)}
                </span>
              </button>
            ))}
            <button
              onClick={() => setAddOpenArticle(true)}
              className="flex flex-col items-center justify-center gap-1 p-3 rounded-2xl border-2 border-dashed border-border bg-card hover:bg-accent/40 transition-colors"
            >
              <Plus className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-foreground leading-tight text-center">
                {t('addArticle')}
              </span>
            </button>
          </div>

          {/* Today's recorded items */}
          {todayItems.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-medium text-muted-foreground mb-2">{t('todaysItems')}</p>
              <ul className="space-y-2">
                {todayItems.map((tx: any) => {
                  const cat = incomeCats.find((c) => c.id === tx.category);
                  const label = cat ? t(cat.labelKey) : tx.description || tx.category || t('other');
                  const icon = cat?.icon || '🧺';
                  return (
                    <li
                      key={tx.id}
                      className="flex items-center gap-3 p-2 rounded-lg border border-border bg-card"
                    >
                      <span className="text-xl">{icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{label}</p>
                      </div>
                      <span className="text-sm font-semibold text-primary">
                        {Number(tx.amount).toLocaleString()} CFA
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add for another date (optional, hidden by default) */}
      <div className="mt-6 text-center">
        <button
          onClick={() => setShowDatePicker((v) => !v)}
          className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
        >
          <CalendarDays className="w-3.5 h-3.5" />
          {t('addForOtherDate')}
        </button>
        {showDatePicker && (
          <div className="mt-2 flex items-center justify-center gap-2">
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
      </div>

      {/* Entry sheet */}
      <EntrySheet
        open={openSheet === 'income'}
        onClose={() => setOpenSheet(null)}
        txType="income"
        method={method}
        date={date}
        categories={incomeCats}
        onAddCategoryClick={() => setAddOpenIncome(true)}
      />
      <EntrySheet
        open={openSheet === 'expense'}
        onClose={() => setOpenSheet(null)}
        txType="expense"
        method={method}
        date={date}
        categories={expenseCats}
        onAddCategoryClick={() => setAddOpenExpense(true)}
      />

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
      <AddCategoryDialog
        open={addOpenArticle}
        onOpenChange={setAddOpenArticle}
        onAdd={handleAddCategory('income')}
      />

      <ArticleAmountSheet
        article={selectedArticle}
        date={date}
        onClose={() => setSelectedArticle(null)}
      />
    </div>
  );
}
