// Evening "close my day" summary + optional daily reminder (shown when the
// app is opened after the chosen hour and nothing was recorded today).
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Moon, Volume2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { listDebts, totalOwed, suggestedSaving } from '@/lib/debtsApi';
import { listGoals, addContribution } from '@/lib/planningApi';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { talk, spokenNumber } from '@/lib/talkBack';
import { playQuizAudio } from '@/lib/quizAudio';

const KEY = 'nuse_day_reminder_hour';
const HOURS = ['off', '18', '19', '20', '21'];
export const EVENING_HOUR = 17;

export function getReminderHour(): string { return localStorage.getItem(KEY) || 'off'; }

export default function DayCloseCard({ moneyIn, moneyOut, hasActivityToday }: { moneyIn: number; moneyOut: number; hasActivityToday: boolean }) {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [hour, setHour] = useState(getReminderHour);
  const { data: debts = [] } = useQuery({ queryKey: ['debts', user?.id], queryFn: () => listDebts(user!.id), enabled: !!user });
  const qc = useQueryClient();
  const { data: goals = [] } = useQuery({ queryKey: ['goals', user?.id], queryFn: () => listGoals(user!.id), enabled: !!user });
  const healthGoal = goals.find(g => g.goal_type === 'health');
  const dayKey = `nuse-save-offer-${new Date().toISOString().slice(0, 10)}`;
  const [offerDone, setOfferDone] = useState(() => !!localStorage.getItem(dayKey));
  const [saving, setSaving] = useState(false);
  const owed = totalOwed(debts);
  const left = moneyIn - moneyOut;
  const now = new Date();
  const evening = now.getHours() >= EVENING_HOUR;

  useEffect(() => {
    if (hour === 'off' || hasActivityToday || typeof Notification === 'undefined') return;
    if (now.getHours() < Number(hour)) return;
    const k = `nuse-day-reminder-${now.toISOString().slice(0, 10)}`;
    if (localStorage.getItem(k) || Notification.permission !== 'granted') return;
    try { const n = new Notification('Nuse', { body: t('dayReminderMsg') }); n.onclick = () => navigate('/record'); localStorage.setItem(k, '1'); } catch { /* ignore */ }
  }, [hour, hasActivityToday]);

  function pickHour(h: string) {
    localStorage.setItem(KEY, h);
    setHour(h);
    if (h !== 'off' && typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
  }

  if (!evening) return null;
  const offer = suggestedSaving(moneyIn - moneyOut, healthGoal?.rhythm_amount ?? null);
  const closeOffer = () => { localStorage.setItem(dayKey, '1'); setOfferDone(true); };
  async function acceptOffer() {
    if (!user || !healthGoal || saving) return;
    setSaving(true);
    try {
      await addContribution(user.id, healthGoal, offer, true, healthGoal.name);
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['contribs'] });
      toast.success(t('saveOfferDone', { amount: offer.toLocaleString() }));
      talk(user.id, 'talkSaving', { amount: spokenNumber(offer) });
      closeOffer();
    } catch { toast.error(t('debtsSaveError')); } finally { setSaving(false); }
  }

  const fmt = (n: number) => n.toLocaleString(language === 'en' ? 'en-US' : 'fr-FR');
  const speech = t('dayCloseSpeech', { in: fmt(moneyIn), out: fmt(moneyOut), left: fmt(left), owed: owed > 0 ? t('dayCloseSpeechOwed', { owed: fmt(owed) }) : '' });
  const speakLang = language === 'en' ? 'en' : 'fr';

  return (
    <Card className="mb-6 border-2 border-secondary/30 bg-secondary/5">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-bold text-lg flex items-center gap-2"><Moon className="w-5 h-5 text-secondary" /> {t('dayCloseTitle')}</p>
          <Button variant="outline" className="h-11 gap-1" onClick={() => playQuizAudio(speakLang, `dayclose:${speech}`, speech)}>
            <Volume2 className="w-4 h-4" /> {t('dayCloseListen')}
          </Button>
        </div>
        {hasActivityToday ? (
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Row label={t('dayCloseIn')} value={fmt(moneyIn)} cls="text-success" />
            <Row label={t('dayCloseOut')} value={fmt(moneyOut)} cls="text-destructive" />
            <Row label={t('dayCloseLeft')} value={fmt(left)} cls={left >= 0 ? 'text-primary' : 'text-destructive'} />
            <button onClick={() => navigate('/debts')} className="text-left"><Row label={t('dayCloseOwed')} value={fmt(owed)} cls="text-foreground" /></button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('dayCloseNone')}</p>
        )}
        {hasActivityToday && offer > 0 && !offerDone && (
          <div className="rounded-xl border-2 border-secondary/40 bg-card p-3 space-y-2">
            <p className="font-semibold">❤️ {t(healthGoal ? 'saveOfferAsk' : 'saveOfferAskNoGoal', { amount: offer.toLocaleString() })}</p>
            <p className="text-xs text-muted-foreground">{t('saveOfferWhy')}</p>
            <div className="flex gap-2">
              {healthGoal
                ? <Button className="flex-1 h-12" disabled={saving} onClick={acceptOffer}>{t('saveOfferYes', { amount: offer.toLocaleString() })}</Button>
                : <Button className="flex-1 h-12" onClick={() => navigate('/health')}>{t('saveOfferCreate')}</Button>}
              <Button variant="ghost" className="h-12" onClick={closeOffer}>{t('saveOfferNo')}</Button>
            </div>
          </div>
        )}
        <div className="pt-1">
          <p className="text-xs font-semibold mb-1">{t('dayReminderLabel')}</p>
          <div className="flex flex-wrap gap-1.5">
            {HOURS.map(h => (
              <button key={h} onClick={() => pickHour(h)} className={`min-h-9 px-3 rounded-full border text-sm ${hour === h ? 'bg-primary text-primary-foreground border-primary' : 'bg-card'}`}>
                {h === 'off' ? t('dayReminderOff') : `${h}h`}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">{t('dayReminderNote')}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Row({ label, value, cls }: { label: string; value: string; cls: string }) {
  return (
    <div className="rounded-lg bg-card border px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`font-bold ${cls}`}>{value} <span className="text-[10px] font-normal text-muted-foreground">CFA</span></p>
    </div>
  );
}
