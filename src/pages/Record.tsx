import { useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Mic, MicOff, Camera, Upload, Delete, Plus, Loader2, RotateCcw } from 'lucide-react';
import { saveTransaction } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { CategoryItem } from '@/lib/categories';
import { getCategoriesFor, addUserCategory } from '@/lib/userCategories';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

function AmountKeypad({ amount, setAmount }: { amount: string; setAmount: (v: string) => void }) {
  const handleKey = (key: string) => {
    if (key === 'backspace') setAmount(amount.slice(0, -1));
    else if (key === '000') setAmount(amount + '000');
    else setAmount(amount + key);
  };
  const displayAmount = amount ? parseInt(amount, 10).toLocaleString() : '0';

  return (
    <div className="space-y-3">
      <div className="border border-border rounded-xl py-4 px-4 text-center">
        <span className="text-3xl font-bold text-primary">{displayAmount} </span>
        <span className="text-xl font-semibold text-muted-foreground">FCFA</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {['7','8','9','4','5','6','1','2','3'].map(k => (
          <button key={k} onClick={() => handleKey(k)} className="h-14 rounded-xl border border-border text-lg font-semibold bg-background hover:bg-accent active:bg-accent/70 transition-colors">{k}</button>
        ))}
        <button onClick={() => handleKey('backspace')} className="h-14 rounded-xl border border-border bg-accent/30 hover:bg-accent active:bg-accent/70 transition-colors flex items-center justify-center"><Delete className="w-5 h-5" /></button>
        <button onClick={() => handleKey('0')} className="h-14 rounded-xl border border-border text-lg font-semibold bg-background hover:bg-accent active:bg-accent/70 transition-colors">0</button>
        <button onClick={() => handleKey('000')} className="h-14 rounded-xl border border-border text-lg font-semibold bg-background hover:bg-accent active:bg-accent/70 transition-colors">000</button>
      </div>
    </div>
  );
}

function CategoryGrid({ items, selected, onSelect, onAdd }: { items: CategoryItem[]; selected: string; onSelect: (id: string) => void; onAdd: () => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((item) => (
        <button key={item.id} onClick={() => onSelect(item.id === selected ? '' : item.id)}
          className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl border-2 transition-all ${selected === item.id ? 'border-primary bg-primary/10' : 'border-border bg-card hover:bg-accent/50'}`}>
          <span className="text-2xl">{item.icon}</span>
          <span className="text-xs font-medium text-foreground leading-tight text-center">{t(item.labelKey)}</span>
        </button>
      ))}
      <button onClick={onAdd}
        className="flex flex-col items-center justify-center gap-1 p-3 rounded-xl border-2 border-dashed border-border bg-card hover:bg-accent/50 transition-all">
        <Plus className="w-6 h-6 text-primary" />
        <span className="text-xs font-medium text-foreground leading-tight text-center">{t('addCategory')}</span>
      </button>
    </div>
  );
}

function AddCategoryDialog({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (o: boolean) => void; onAdd: (icon: string, label: string) => void }) {
  const [icon, setIcon] = useState('➕');
  const [label, setLabel] = useState('');
  const emojiOptions = ['🛒','💵','🎒','🍞','🥤','🚲','📚','🧴','🪑','🧺','🌽','🍳','🧂','🪙','🧼','✨'];
  const submit = () => {
    if (!label.trim()) return;
    onAdd(icon, label.trim());
    setLabel(''); setIcon('➕');
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>{t('addCategory')}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Input placeholder={t('name')} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={30} className="h-12" />
          <div>
            <p className="text-xs text-muted-foreground mb-2">Icon</p>
            <div className="grid grid-cols-8 gap-1">
              {emojiOptions.map((e) => (
                <button key={e} onClick={() => setIcon(e)}
                  className={`h-9 rounded-lg border text-lg ${icon === e ? 'border-primary bg-primary/10' : 'border-border bg-card'}`}>
                  {e}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">{t('cancel')}</Button>
          <Button onClick={submit} disabled={!label.trim()} className="flex-1">{t('save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Resize image client-side and return base64 JPEG data URL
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
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('ctx_failed');
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export default function Record() {
  const { language } = useLanguage();
  const { user, profile } = useAuth();
  const [type, setType] = useState<'income' | 'expense'>('income');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [listening, setListening] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [catVersion, setCatVersion] = useState(0);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [lowConfidence, setLowConfidence] = useState(false);
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const categories = useMemo(
    () => getCategoriesFor(type, user?.id, profile?.business_types),
    [type, user?.id, profile?.business_types, catVersion]
  );

  const handleAddCategory = (icon: string, label: string) => {
    if (!user) return;
    const item = addUserCategory(user.id, type, { icon, label });
    setCatVersion((v) => v + 1);
    setCategory(item.id);
  };

  const resetForm = () => {
    setAmount(''); setDescription(''); setCategory('');
    setDate(new Date().toISOString().slice(0, 10));
    setPhotoPreview(null); setLowConfidence(false);
  };

  const handleSave = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0 || !user) return;

    await saveTransaction({
      user_id: user.id,
      type,
      amount: amt,
      description: description.trim(),
      category: category || 'other',
      date,
    });

    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    toast({ title: t('saved'), duration: 2000 });
    resetForm();
    navigate('/');
  };

  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { toast({ title: t('voiceNotSupported'), variant: 'destructive' }); return; }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    const langMap: Record<string, string> = { en: 'en-US', fr: 'fr-FR', ewe: 'en-GH' };
    recognition.lang = langMap[language] || 'en-US';
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setDescription(prev => prev ? `${prev} ${transcript}` : transcript);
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

  const stopVoice = () => { recognitionRef.current?.stop(); setListening(false); };

  const scanReceipt = async (file: File) => {
    setScanning(true);
    setLowConfidence(false);
    try {
      const base64 = await fileToResizedBase64(file);
      setPhotoPreview(base64);

      const cats = categories.map((c) => ({ id: c.id, label: t(c.labelKey) }));
      const { data, error } = await supabase.functions.invoke('scan-receipt', {
        body: { imageBase64: base64, type, categories: cats, language },
      });

      if (error) {
        // Try to surface specific status codes from FunctionsHttpError
        const ctx: any = (error as any).context;
        const status = ctx?.status;
        if (status === 429) {
          toast({ title: t('scanRateLimited'), variant: 'destructive' });
        } else if (status === 402) {
          toast({ title: t('scanCreditsOut'), variant: 'destructive' });
        } else {
          toast({ title: t('scanFailed'), variant: 'destructive' });
        }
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
    input.type = 'file'; input.accept = 'image/*';
    if (useCamera) input.capture = 'environment';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (file) scanReceipt(file);
    };
    input.click();
  };

  return (
    <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">{t('record')}</h1>
      <div className="flex gap-2 mb-4">
        <Button onClick={() => { setType('income'); setCategory(''); }} variant={type === 'income' ? 'default' : 'outline'} className={`flex-1 h-12 text-base font-semibold ${type === 'income' ? 'bg-success hover:bg-success/90' : ''}`}>{t('income')}</Button>
        <Button onClick={() => { setType('expense'); setCategory(''); }} variant={type === 'expense' ? 'default' : 'outline'} className={`flex-1 h-12 text-base font-semibold ${type === 'expense' ? 'bg-destructive hover:bg-destructive/90' : ''}`}>{t('expense')}</Button>
      </div>

      <Tabs defaultValue="manual">
        <TabsList className="w-full mb-4">
          <TabsTrigger value="manual" className="flex-1">{t('manual')}</TabsTrigger>
          <TabsTrigger value="voice" className="flex-1">{t('voice')}</TabsTrigger>
          <TabsTrigger value="photo" className="flex-1">{t('photo')}</TabsTrigger>
        </TabsList>
        <TabsContent value="manual">
          <div className="space-y-4">
            <AmountKeypad amount={amount} setAmount={setAmount} />
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">{t('category')} ({t('skipCategory')})</p>
              <CategoryGrid items={categories} selected={category} onSelect={setCategory} onAdd={() => setAddOpen(true)} />
            </div>
            <Input placeholder={t('description')} value={description} onChange={e => setDescription(e.target.value)} className="h-12" />
            <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-12" />
            <Button onClick={handleSave} className="w-full h-12 text-base font-semibold" disabled={!amount}>{t('save')}</Button>
          </div>
        </TabsContent>
        <TabsContent value="voice">
          <Card>
            <CardContent className="pt-6 pb-6 flex flex-col items-center gap-4">
              <button onClick={listening ? stopVoice : startVoice} className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${listening ? 'bg-destructive text-destructive-foreground animate-pulse' : 'bg-primary text-primary-foreground'}`}>
                {listening ? <MicOff className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
              </button>
              <p className="text-sm text-muted-foreground">{listening ? t('listening') : t('tapToRecord')}</p>
              {description && (
                <div className="w-full space-y-3">
                  <Input placeholder={t('description')} value={description} onChange={e => setDescription(e.target.value)} className="h-12" />
                  <Input type="number" inputMode="numeric" placeholder={`${t('amount')} (CFA)`} value={amount} onChange={e => setAmount(e.target.value)} className="h-14 text-2xl font-bold" />
                  <CategoryGrid items={categories} selected={category} onSelect={setCategory} onAdd={() => setAddOpen(true)} />
                  <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-12" />
                  <Button onClick={handleSave} className="w-full h-12 text-base font-semibold" disabled={!amount}>{t('save')}</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="photo">
          <Card>
            <CardContent className="pt-6 pb-6 flex flex-col items-center gap-4">
              {!photoPreview ? (
                <div className="w-full flex gap-3">
                  <Button onClick={() => openPicker(true)} variant="outline" disabled={scanning} className="flex-1 h-14 text-base gap-2">
                    <Camera className="w-5 h-5" />{t('takePhoto')}
                  </Button>
                  <Button onClick={() => openPicker(false)} variant="outline" disabled={scanning} className="flex-1 h-14 text-base gap-2">
                    <Upload className="w-5 h-5" />{t('uploadPhoto')}
                  </Button>
                </div>
              ) : (
                <div className="w-full space-y-2">
                  <img src={photoPreview} alt="receipt" className="w-full max-h-56 object-contain rounded-xl border border-border bg-muted" />
                  <Button onClick={() => openPicker(false)} variant="outline" disabled={scanning} className="w-full h-10 gap-2">
                    <RotateCcw className="w-4 h-4" />{t('retake')}
                  </Button>
                </div>
              )}

              {scanning && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />{t('scanning')}
                </div>
              )}

              {lowConfidence && !scanning && (
                <p className="text-xs text-destructive text-center">{t('verifyValues')}</p>
              )}

              <div className="w-full space-y-3">
                <Input type="number" inputMode="numeric" placeholder={`${t('amount')} (CFA)`} value={amount} onChange={e => setAmount(e.target.value)} className="h-14 text-2xl font-bold" disabled={scanning} />
                <Input placeholder={t('description')} value={description} onChange={e => setDescription(e.target.value)} className="h-12" disabled={scanning} />
                <CategoryGrid items={categories} selected={category} onSelect={setCategory} onAdd={() => setAddOpen(true)} />
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-12" disabled={scanning} />
                <Button onClick={handleSave} className="w-full h-12 text-base font-semibold" disabled={!amount || scanning}>{t('save')}</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <AddCategoryDialog open={addOpen} onOpenChange={setAddOpen} onAdd={handleAddCategory} />
    </div>
  );
}
