import { useState, useRef, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Mic, MicOff, Camera, Upload, Delete, Plus, Loader2, RotateCcw, Wallet, Receipt, CalendarDays } from 'lucide-react';
import { saveTransaction, getTransactions } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { CategoryItem } from '@/lib/categories';
import { getCategoriesFor, addUserCategory } from '@/lib/userCategories';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

type InputMethod = 'manual' | 'voice' | 'photo';
type TxType = 'income' | 'expense';

function AmountKeypad({ amount, setAmount }: { amount: string; setAmount: (v: string) => void }) {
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
            selected === item.id ? 'border-primary bg-primary/10' : 'border-border bg-card hover:bg-accent/50'
          }`}
        >
          <span className="text-xl">{item.icon}</span>
          <span className="text-[11px] font-medium text-foreground leading-tight text-center">{t(item.labelKey)}</span>
        </button>
      ))}
      <button
        onClick={onAdd}
        className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl border-2 border-dashed border-border bg-card hover:bg-accent/50 transition-all"
      >
        <Plus className="w-5 h-5 text-primary" />
        <span className="text-[11px] font-medium text-foreground leading-tight text-center">{t('addCategory')}</span>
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

/**
 * One transaction card (Ventes or Dépenses). Self-contained: own amount, own category,
 * own input-method-driven helpers. Date is shared (passed in).
 */
function TransactionCard({
  txType,
  method,
  date,
  categories,
  onAddCategory,
  onSaved,
}: {
  txType: TxType;
  method: InputMethod;
  date: string;
  categories: CategoryItem[];
  onAddCategory: () => void;
  onSaved: (txType: TxType, amount: number, categoryLabel: string) => void;
}) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [listening, setListening] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [lowConfidence, setLowConfidence] = useState(false);
  const recognitionRef = useRef<any>(null);

  const isIncome = txType === 'income';
  const accentBg = isIncome ? 'bg-primary/10' : 'bg-destructive/10';
  const accentText = isIncome ? 'text-primary' : 'text-destructive';
  const Icon = isIncome ? Wallet : Receipt;
  const title = isIncome ? t('ventes') : t('depenses');

  const reset = () => {
    setAmount('');
    setDescription('');
    setCategory('');
    setPhotoPreview(null);
    setLowConfidence(false);
  };

  const handleSave = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0 || !user) return;
    const catLabel = category ? t(categories.find((c) => c.id === category)?.labelKey || category) : '';
    await saveTransaction({
      user_id: user.id,
      type: txType,
      amount: amt,
      description: description.trim(),
      category: category || 'other',
      date,
    });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    onSaved(txType, amt, catLabel);
    reset();
  };

  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: t('voiceNotSupported'), variant: 'destructive' });
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    const langMap: Record<string, string> = { en: 'en-US', fr: 'fr-FR', ewe: 'en-GH' };
    recognition.lang = langMap[language] || 'en-US';
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
      const numbers = transcript.match(/\d+/g);
      if (numbers && !amount) setAmount(numbers[0]);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setListening(false);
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

  return (
    <Card>
      <CardContent className="pt-4 pb-4 space-y-3">
        {/* Header */}
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center ${accentBg}`}>
            <Icon className={`w-5 h-5 ${accentText}`} />
          </div>
          <h2 className="text-base font-bold flex-1">{title}</h2>
        </div>

        {/* Expense category selector (only for expenses) */}
        {!isIncome && (
          <CategoryGrid items={categories} selected={category} onSelect={setCategory} onAdd={onAddCategory} />
        )}

        {/* Method-specific input */}
        {method === 'manual' && <AmountKeypad amount={amount} setAmount={setAmount} />}

        {method === 'voice' && (
          <div className="flex flex-col items-center gap-3 py-2">
            <button
              onClick={listening ? stopVoice : startVoice}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                listening ? 'bg-destructive text-destructive-foreground animate-pulse' : 'bg-primary text-primary-foreground'
              }`}
            >
              {listening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </button>
            <p className="text-xs text-muted-foreground">{listening ? t('listening') : t('tapToRecord')}</p>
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
                <Button onClick={() => openPicker(true)} variant="outline" disabled={scanning} className="flex-1 h-11 gap-2">
                  <Camera className="w-4 h-4" />
                  {t('takePhoto')}
                </Button>
                <Button onClick={() => openPicker(false)} variant="outline" disabled={scanning} className="flex-1 h-11 gap-2">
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
                <Button onClick={() => openPicker(false)} variant="outline" disabled={scanning} className="w-full h-9 gap-2">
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

        {/* Income category selector (after amount, optional) */}
        {isIncome && (
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">
              {t('category')} ({t('skipCategory')})
            </p>
            <CategoryGrid items={categories} selected={category} onSelect={setCategory} onAdd={onAddCategory} />
          </div>
        )}

        <Button
          onClick={handleSave}
          className="w-full h-11 text-base font-semibold"
          disabled={!amount || (method === 'photo' && scanning)}
        >
          {t('save')}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function Record() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [method, setMethod] = useState<InputMethod>('manual');
  const [view, setView] = useState<'maCaisse' | 'articles'>('maCaisse');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [showDatePicker, setShowDatePicker] = useState(false);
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

  const today = new Date().toISOString().slice(0, 10);
  const todays = transactions.filter((tx: any) => tx.date === today);
  const todayIncome = todays.filter((tx: any) => tx.type === 'income').reduce((s: number, tx: any) => s + Number(tx.amount), 0);
  const todayExpense = todays.filter((tx: any) => tx.type === 'expense').reduce((s: number, tx: any) => s + Number(tx.amount), 0);
  const todayItems = todays.filter((tx: any) => tx.type === 'income');

  const handleAddCategory = (type: TxType) => (icon: string, label: string) => {
    if (!user) return;
    addUserCategory(user.id, type, { icon, label });
    setCatVersion((v) => v + 1);
  };

  const handleSaved = (txType: TxType, amount: number, categoryLabel: string) => {
    const formatted = amount.toLocaleString();
    const tpl = txType === 'income' ? t('ventesAdded') : t('depensesAdded');
    let msg = tpl.replace('{amount}', formatted);
    if (txType === 'expense' && categoryLabel) {
      // Inject category name before the trailing word
      msg = msg.replace(t('depenses'), `${t('depenses')} ${categoryLabel}`);
    }
    toast({ title: msg, duration: 2500 });
  };

  return (
    <div className="pb-24 px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">{t('record')}</h1>

      {/* Input methods (top) */}
      <Tabs value={method} onValueChange={(v) => setMethod(v as InputMethod)} className="mb-4">
        <TabsList className="w-full grid grid-cols-3">
          <TabsTrigger value="manual">{t('manual')}</TabsTrigger>
          <TabsTrigger value="voice">{t('voice')}</TabsTrigger>
          <TabsTrigger value="photo">{t('photo')}</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Data view tabs */}
      <Tabs value={view} onValueChange={(v) => setView(v as 'maCaisse' | 'articles')}>
        <TabsList className="w-full grid grid-cols-2 mb-4">
          <TabsTrigger value="maCaisse">{t('maCaisse')}</TabsTrigger>
          <TabsTrigger value="articles">{t('articles')}</TabsTrigger>
        </TabsList>

        <TabsContent value="maCaisse" className="space-y-3">
          {/* Today totals */}
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl border border-border bg-primary/5 p-2">
              <p className="text-[11px] text-muted-foreground">{t('todayTotal')}</p>
              <p className="text-sm font-bold text-primary">{todayIncome.toLocaleString()} CFA</p>
            </div>
            <div className="rounded-xl border border-border bg-destructive/5 p-2">
              <p className="text-[11px] text-muted-foreground">{t('todayTotal')}</p>
              <p className="text-sm font-bold text-destructive">{todayExpense.toLocaleString()} CFA</p>
            </div>
          </div>

          <TransactionCard
            txType="income"
            method={method}
            date={date}
            categories={incomeCats}
            onAddCategory={() => setAddOpenIncome(true)}
            onSaved={handleSaved}
          />

          <TransactionCard
            txType="expense"
            method={method}
            date={date}
            categories={expenseCats}
            onAddCategory={() => setAddOpenExpense(true)}
            onSaved={handleSaved}
          />
        </TabsContent>

        <TabsContent value="articles">
          <Card>
            <CardContent className="pt-4 pb-4 space-y-3">
              <h2 className="text-base font-bold">{t('todaysItems')}</h2>
              {todayItems.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">{t('noItemsToday')}</p>
              ) : (
                <ul className="space-y-2">
                  {todayItems.map((tx: any) => {
                    const cat = incomeCats.find((c) => c.id === tx.category);
                    const label = cat ? t(cat.labelKey) : tx.category || t('other');
                    const icon = cat?.icon || '🧺';
                    return (
                      <li
                        key={tx.id}
                        className="flex items-center gap-3 p-2 rounded-lg border border-border bg-card"
                      >
                        <span className="text-xl">{icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{label}</p>
                          {tx.description && (
                            <p className="text-xs text-muted-foreground truncate">{tx.description}</p>
                          )}
                        </div>
                        <span className="text-sm font-semibold text-primary">
                          {Number(tx.amount).toLocaleString()} CFA
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  setView('maCaisse');
                  setAddOpenIncome(true);
                }}
                className="w-full h-11 gap-2"
              >
                <Plus className="w-4 h-4" />
                {t('addItem')}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add for another date (optional, hidden by default) */}
      <div className="mt-4 text-center">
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
