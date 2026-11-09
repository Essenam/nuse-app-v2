import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { listMyLoans, listGoals, listInsurance, dueReminders, todayISO, type Reminder } from '@/lib/planningApi';
import { fmtDate } from '@/pages/Loans';

function whenText(r: Reminder, lang: string) {
  if (r.days <= 0) return t('whenToday');
  if (r.days === 1) return t('whenTomorrow');
  return t('whenOn', { date: fmtDate(r.date, lang) });
}

export function reminderText(r: Reminder, lang: string): string {
  if (r.kind === 'loan') return t('reminderLoanDue', { lender: r.data.lender_name, amount: Math.round(r.data.monthly_payment ?? 0).toLocaleString(), when: whenText(r, lang) });
  if (r.kind === 'goal') return t('reminderGoal', { name: r.data.name });
  return t('reminderInsurance', { insurer: r.data.insurer, what: t(r.what === 'renewal' ? 'reminderInsRenewal' : 'reminderInsPayment'), when: whenText(r, lang) });
}

export default function RemindersCard() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const on = !!user;
  const { data: loans = [] } = useQuery({ queryKey: ['my-loans', user?.id], queryFn: () => listMyLoans(user!.id), enabled: on });
  const { data: goals = [] } = useQuery({ queryKey: ['goals', user?.id], queryFn: () => listGoals(user!.id), enabled: on });
  const { data: ins = [] } = useQuery({ queryKey: ['insurance', user?.id], queryFn: () => listInsurance(user!.id), enabled: on });
  const items = dueReminders(todayISO(), loans, goals, ins);

  // Phone notification once per item per day, when the app is open and allowed.
  useEffect(() => {
    if (!items.length || typeof Notification === 'undefined') return;
    const show = () => {
      for (const r of items) {
        const key = `nuse-notified-${r.id}-${todayISO()}`;
        if (localStorage.getItem(key)) continue;
        try { new Notification('Nuse', { body: reminderText(r, language) }); localStorage.setItem(key, '1'); } catch { /* ignore */ }
      }
    };
    if (Notification.permission === 'granted') show();
    else if (Notification.permission === 'default') Notification.requestPermission().then(p => p === 'granted' && show()).catch(() => {});
  }, [items.map(i => i.id).join(','), language]);

  if (!items.length) return null;
  return (
    <Card className="mb-4 border-2 border-primary/30 bg-primary/5">
      <CardContent className="py-3 px-4 space-y-2">
        <p className="font-bold flex items-center gap-2"><Bell className="w-5 h-5 text-primary" /> {t('remindersTitle')}</p>
        {items.map(r => (
          <button key={r.id} onClick={() => navigate(r.kind === 'loan' ? '/loans' : '/health')} className="w-full text-left text-sm min-h-11 rounded-lg bg-card px-3 py-2 border">
            {reminderText(r, language)}
          </button>
        ))}
      </CardContent>
    </Card>
  );
}
