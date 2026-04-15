import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Mic, MicOff, Camera, Upload } from 'lucide-react';
import { saveTransaction, generateId } from '@/lib/storage';
import { t } from '@/lib/i18n';
import { useToast } from '@/hooks/use-toast';

const incomeCategories = ['sales', 'salary', 'other'];
const expenseCategories = ['transport', 'food', 'supplies', 'rent', 'other'];

export default function Record() {
  const [type, setType] = useState<'income' | 'expense'>('income');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const categories = type === 'income' ? incomeCategories : expenseCategories;

  const resetForm = () => {
    setAmount('');
    setDescription('');
    setCategory('');
    setDate(new Date().toISOString().slice(0, 10));
  };

  const handleSave = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return;

    saveTransaction({
      id: generateId(),
      type,
      amount: amt,
      description: description.trim(),
      category: category || 'other',
      date,
      createdAt: new Date().toISOString(),
      synced: false,
    });

    toast({ title: t('saved'), duration: 2000 });
    resetForm();
    navigate('/');
  };

  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: 'Voice input not supported on this browser', variant: 'destructive' });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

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

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const handlePhoto = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (file) {
        toast({ title: 'Photo captured! OCR coming soon.', duration: 3000 });
      }
    };
    input.click();
  };

  return (
    <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">{t('record')}</h1>

      {/* Type Toggle */}
      <div className="flex gap-2 mb-4">
        <Button
          onClick={() => { setType('income'); setCategory(''); }}
          variant={type === 'income' ? 'default' : 'outline'}
          className={`flex-1 h-12 text-base font-semibold ${type === 'income' ? 'bg-success hover:bg-success/90' : ''}`}
        >
          {t('income')}
        </Button>
        <Button
          onClick={() => { setType('expense'); setCategory(''); }}
          variant={type === 'expense' ? 'default' : 'outline'}
          className={`flex-1 h-12 text-base font-semibold ${type === 'expense' ? 'bg-destructive hover:bg-destructive/90' : ''}`}
        >
          {t('expense')}
        </Button>
      </div>

      <Tabs defaultValue="manual">
        <TabsList className="w-full mb-4">
          <TabsTrigger value="manual" className="flex-1">{t('manual')}</TabsTrigger>
          <TabsTrigger value="voice" className="flex-1">{t('voice')}</TabsTrigger>
          <TabsTrigger value="photo" className="flex-1">{t('photo')}</TabsTrigger>
        </TabsList>

        <TabsContent value="manual">
          <Card>
            <CardContent className="pt-4 space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">{t('amount')} (CFA)</label>
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="0"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className="h-14 text-2xl font-bold mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">{t('description')}</label>
                <Input
                  placeholder={t('description')}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="h-12 mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">{t('category')}</label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-12 mt-1">
                    <SelectValue placeholder={t('category')} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat} value={cat}>{t(cat)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">{t('date')}</label>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-12 mt-1" />
              </div>
              <Button onClick={handleSave} className="w-full h-12 text-base font-semibold" disabled={!amount}>
                {t('save')}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="voice">
          <Card>
            <CardContent className="pt-6 pb-6 flex flex-col items-center gap-4">
              <button
                onClick={listening ? stopVoice : startVoice}
                className={`w-24 h-24 rounded-full flex items-center justify-center transition-all ${
                  listening
                    ? 'bg-destructive text-destructive-foreground animate-pulse'
                    : 'bg-primary text-primary-foreground'
                }`}
              >
                {listening ? <MicOff className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
              </button>
              <p className="text-sm text-muted-foreground">
                {listening ? t('listening') : t('tapToRecord')}
              </p>
              {description && (
                <div className="w-full space-y-3">
                  <Input
                    placeholder={t('description')}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="h-12"
                  />
                  <Input
                    type="number"
                    inputMode="numeric"
                    placeholder={`${t('amount')} (CFA)`}
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="h-14 text-2xl font-bold"
                  />
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder={t('category')} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat} value={cat}>{t(cat)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-12" />
                  <Button onClick={handleSave} className="w-full h-12 text-base font-semibold" disabled={!amount}>
                    {t('save')}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="photo">
          <Card>
            <CardContent className="pt-6 pb-6 flex flex-col items-center gap-4">
              <div className="w-full flex gap-3">
                <Button onClick={handlePhoto} variant="outline" className="flex-1 h-14 text-base gap-2">
                  <Camera className="w-5 h-5" />
                  {t('takePhoto')}
                </Button>
                <Button onClick={handlePhoto} variant="outline" className="flex-1 h-14 text-base gap-2">
                  <Upload className="w-5 h-5" />
                  {t('uploadPhoto')}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                Photo receipt scanning coming soon. For now, enter details manually.
              </p>
              <div className="w-full space-y-3">
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder={`${t('amount')} (CFA)`}
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  className="h-14 text-2xl font-bold"
                />
                <Input
                  placeholder={t('description')}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="h-12"
                />
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder={t('category')} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat} value={cat}>{t(cat)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="h-12" />
                <Button onClick={handleSave} className="w-full h-12 text-base font-semibold" disabled={!amount}>
                  {t('save')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
