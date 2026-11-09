import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Phone, MessageCircle, Volume2, Mic, Search, Flag, BadgeCheck, MapPin, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { playQuizAudio } from '@/lib/quizAudio';
import { buildWhatsAppLink } from '@/lib/whatsapp';
import { SpeakButton } from '@/components/SpeakButton';
import { WhatsAppHelpButton } from '@/components/WhatsAppHelpButton';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export const HEALTH_CATEGORIES = [
  { id: 'pharmacy', icon: '💊' },
  { id: 'maternity', icon: '👶' },
  { id: 'clinic', icon: '🏥' },
  { id: 'emergency', icon: '🚨' },
  { id: 'general', icon: '🩺' },
] as const;

const REASONS = ['phone', 'closed', 'price', 'other'] as const;

type Service = {
  id: string; name: string; category: string; neighborhood: string | null; address: string | null;
  phone: string | null; whatsapp: string | null; hours: string | null; accepts_amu: boolean;
  cost_note: string | null; verified: boolean; checked_at: string | null; services_note: string | null;
};

export default function Health() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const [cat, setCat] = useState<string>('all');
  const [q, setQ] = useState('');
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [listening, setListening] = useState(false);

  const { data: services = [], isLoading } = useQuery({
    queryKey: ['health_services'],
    queryFn: async () => {
      const { data, error } = await supabase.from('health_services').select('*').eq('status', 'published').order('name');
      if (error) throw error;
      return data as Service[];
    },
  });

  const { data: roster } = useQuery({
    queryKey: ['duty_roster'],
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const { data } = await supabase.from('pharmacy_duty_rosters').select('*, pharmacy_duty_entries(*)')
        .lte('valid_from', today).gte('valid_through', today).order('valid_from', { ascending: false }).limit(1);
      return data?.[0] ?? null;
    },
  });
  const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB');

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return services.filter(x =>
      (cat === 'all' || x.category === cat) &&
      (!s || [x.name, x.neighborhood, x.address].some(v => v?.toLowerCase().includes(s)))
    );
  }, [services, cat, q]);

  const SR: any = typeof window !== 'undefined' && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  const startVoice = () => {
    if (!SR) return;
    const rec = new SR();
    rec.lang = language === 'fr' ? 'fr-FR' : 'en-US';
    rec.onresult = (e: any) => setQ(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const speak = (s: Service) => {
    const parts = [s.name, t(`healthCat_${s.category}`), s.neighborhood, s.hours, s.accepts_amu ? t('healthAmu') : '', s.cost_note].filter(Boolean);
    playQuizAudio(language as 'fr' | 'en', `health_${s.id}_${language}`, parts.join('. '));
  };

  const report = async (serviceId: string, reason: string) => {
    setReportFor(null);
    const { error } = await supabase.from('health_service_reports').insert({ service_id: serviceId, reason, user_id: user!.id });
    toast({ title: error ? t('error') : t('healthReportThanks'), variant: error ? 'destructive' : undefined });
  };

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-lg mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-muted-foreground mb-3 min-h-[44px]">
        <ArrowLeft className="w-5 h-5" />
      </button>
      <div className="flex items-center gap-2 mb-1">
        <h1 className="text-2xl font-bold flex-1">🩺 {t('healthTitle')}</h1>
        <SpeakButton textKey="healthIntro" />
      </div>
      <p className="text-sm text-muted-foreground mb-4">{t('healthIntro')}</p>

      <div className="grid grid-cols-3 gap-2 mb-4">
        {[{ id: 'all', icon: '📋' }, ...HEALTH_CATEGORIES].map(c => (
          <button key={c.id} onClick={() => setCat(c.id)}
            className={cn('rounded-xl border-2 p-2 min-h-[76px] flex flex-col items-center justify-center gap-1 text-xs font-medium text-center',
              cat === c.id ? 'border-primary bg-primary/10' : 'border-border bg-card')}>
            <span className="text-2xl">{c.icon}</span>{t(`healthCat_${c.id}`)}
          </button>
        ))}
      </div>

      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder={t('healthSearch')} className="pl-9 h-12" />
        </div>
        {SR && (
          <button onClick={startVoice} aria-label="voice"
            className={cn('w-12 h-12 rounded-xl flex items-center justify-center', listening ? 'bg-destructive text-destructive-foreground animate-pulse' : 'bg-primary text-primary-foreground')}>
            <Mic className="w-5 h-5" />
          </button>
        )}
      </div>

      {(cat === 'all' || cat === 'pharmacy') && (
        <Card className="mb-4 border-primary/40"><CardContent className="p-4 space-y-2">
          <p className="font-semibold">💊 {language === 'fr' ? 'Pharmacies de garde' : 'Pharmacies on duty'}</p>
          {!roster ? (
            <p className="text-sm text-muted-foreground">{language === 'fr' ? 'Pas de liste à jour pour le moment.' : 'No current list yet.'}</p>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">{fmt(roster.valid_from)} → {fmt(roster.valid_through)} · {language === 'fr' ? 'Dernière vérification' : 'Last checked'} : {fmt(roster.checked_at)}</p>
              {roster.pharmacy_duty_entries.map((p: any) => (
                <div key={p.id} className="flex items-center gap-2 border-t border-border pt-2">
                  <div className="flex-1 text-sm"><p className="font-medium">{p.pharmacy_name}</p>{p.neighborhood && <p className="text-xs text-muted-foreground">{p.neighborhood}</p>}</div>
                  {p.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, '')}`} aria-label={t('healthCall')} className="w-11 h-11 rounded-lg bg-success text-success-foreground flex items-center justify-center"><Phone className="w-5 h-5" /></a>}
                </div>
              ))}
            </>
          )}
        </CardContent></Card>
      )}

      <div className="space-y-3 mb-6">
        {isLoading && <p className="text-center text-muted-foreground py-6">⏳</p>}
        {!isLoading && filtered.length === 0 && <p className="text-center text-muted-foreground py-6">{t('healthEmpty')}</p>}
        {filtered.map(s => (
          <Card key={s.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-2xl">{HEALTH_CATEGORIES.find(c => c.id === s.category)?.icon ?? '🩺'}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold leading-tight">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{t(`healthCat_${s.category}`)}</p>
                </div>
                <button onClick={() => speak(s)} aria-label={t('listen')} className="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
              {(s.neighborhood || s.address) && <p className="text-sm flex items-center gap-1.5"><MapPin className="w-4 h-4 text-muted-foreground" />{[s.neighborhood, s.address].filter(Boolean).join(' · ')}</p>}
              {s.hours && <p className="text-sm flex items-center gap-1.5"><Clock className="w-4 h-4 text-muted-foreground" />{s.hours}</p>}
              {s.cost_note && <p className="text-sm text-muted-foreground">{s.cost_note}</p>}
              {s.services_note && <p className="text-sm text-muted-foreground">{s.services_note}</p>}
              {s.checked_at && <p className="text-xs text-muted-foreground">{language === 'fr' ? 'Dernière vérification' : 'Last checked'} : {fmt(s.checked_at)}</p>}
              <div className="flex flex-wrap gap-1.5">
                {s.accepts_amu && <span className="text-xs px-2 py-0.5 rounded-full bg-success/10 text-success font-medium">{t('healthAmu')}</span>}
                {s.verified && <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium inline-flex items-center gap-1"><BadgeCheck className="w-3 h-3" />{t('healthVerified')}</span>}
              </div>
              <div className="flex gap-2 pt-1">
                {s.phone && <a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`} className="flex-1 h-12 rounded-lg bg-success text-success-foreground font-semibold flex items-center justify-center gap-2"><Phone className="w-5 h-5" />{t('healthCall')}</a>}
                {s.whatsapp && <a href={buildWhatsAppLink(s.whatsapp, '')} target="_blank" rel="noopener noreferrer" className="w-12 h-12 rounded-lg border-2 border-success text-success flex items-center justify-center"><MessageCircle className="w-5 h-5" /></a>}
              </div>
              {reportFor === s.id ? (
                <div className="pt-1">
                  <p className="text-sm font-medium mb-2">{t('healthReportTitle')}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {REASONS.map(r => <button key={r} onClick={() => report(s.id, r)} className="h-11 rounded-lg border border-border bg-muted text-sm">{t(`healthReason_${r}`)}</button>)}
                  </div>
                </div>
              ) : (
                <button onClick={() => setReportFor(s.id)} className="text-xs text-muted-foreground flex items-center gap-1 min-h-[36px]"><Flag className="w-3.5 h-3.5" />{t('healthReport')}</button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <WhatsAppHelpButton className="mb-4" />
      <div className="flex items-start gap-2 rounded-xl bg-destructive/5 border border-destructive/20 p-3">
        <p className="text-xs text-muted-foreground flex-1">{t('healthNotEmergency')}</p>
        <SpeakButton textKey="healthNotEmergency" />
      </div>
    </div>
  );
}
