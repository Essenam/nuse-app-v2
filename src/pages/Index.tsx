import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, Wallet, CalendarDays, Plus, ChevronRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { useAuth } from '@/hooks/useAuth';
import { getTransactions, getLessonProgress } from '@/lib/api';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { useQuery } from '@tanstack/react-query';
import { computeStreak } from '@/lib/gamification';
import { StreakChip } from '@/components/StreakChip';
import { WelcomeBackDialog } from '@/components/WelcomeBackDialog';

export default function Index() {
  const { language } = useLanguage();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const { data: transactions = [], isSuccess: txReady } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: () => getTransactions(user!.id),
    enabled: !!user,
  });

  const { data: lessonProgress = [], isSuccess: lpReady } = useQuery({
    queryKey: ['lessonProgress', user?.id],
    queryFn: () => getLessonProgress(user!.id),
    enabled: !!user,
  });

  const { current: streak } = computeStreak(transactions);

  const today = new Date().toISOString().slice(0, 10);
  const todayTxs = transactions.filter(tx => tx.date === today);
  const incomeToday = todayTxs.filter(tx => tx.type === 'income').reduce((s, tx) => s + Number(tx.amount), 0);
  const expensesToday = todayTxs.filter(tx => tx.type === 'expense').reduce((s, tx) => s + Number(tx.amount), 0);
  const profitToday = incomeToday - expensesToday;
  const daysTracked = new Set(transactions.map(tx => tx.date)).size;

  const profitMargin = incomeToday > 0 ? (profitToday / incomeToday) * 100 : 0;
  const profitColor = profitMargin > 50 ? 'text-success' : profitMargin > 40 ? 'text-primary' : 'text-destructive';
  const profitTip = profitMargin > 50 ? t('profitTipHealthy') : profitMargin > 40 ? t('profitTipWatch') : incomeToday === 0 ? t('profitTipRecord') : t('profitTipHigh');

  const milestoneMsg = daysTracked >= 90 ? t('milestoneQualify') : t('milestoneTracking').replace('{days}', String(daysTracked));

  // Week data
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));

  const weekData = days.map((name, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    const dateStr = date.toISOString().slice(0, 10);
    const dayTxs = transactions.filter(tx => tx.date === dateStr);
    const income = dayTxs.filter(tx => tx.type === 'income').reduce((s, tx) => s + Number(tx.amount), 0);
    const expenses = dayTxs.filter(tx => tx.type === 'expense').reduce((s, tx) => s + Number(tx.amount), 0);
    return { name, income, expenses };
  });

  const locale = language === 'fr' ? 'fr-FR' : language === 'ewe' ? 'en-GH' : 'en-US';
  const todayStr = new Date().toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">{t('hello')}, {profile?.name || t('friend')} 👋</h1>
          <StreakChip days={streak} />
        </div>
        <p className="text-muted-foreground text-sm">{todayStr}</p>
      </div>

      <WelcomeBackDialog
        transactions={transactions}
        lessonProgress={lessonProgress}
        ready={txReady && lpReady}
      />

      <div className="grid grid-cols-2 gap-3 mb-4">
        <StatCard icon={<TrendingUp className="w-5 h-5 text-success" />} label={t('incomeToday')} value={`${incomeToday.toLocaleString()} CFA`} />
        <StatCard icon={<TrendingDown className="w-5 h-5 text-destructive" />} label={t('expensesToday')} value={`${expensesToday.toLocaleString()} CFA`} />
        <StatCard icon={<Wallet className="w-5 h-5 text-primary" />} label={t('profitToday')} value={`${profitToday.toLocaleString()} CFA`} />
        <StatCard icon={<CalendarDays className="w-5 h-5 text-secondary" />} label={t('daysTracked')} value={String(daysTracked)} />
      </div>

      <Card className="mb-4">
        <CardContent className="pt-4 pb-2">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">{t('weeklyOverview')}</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={weekData} barGap={2}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip formatter={(val: number) => `${val.toLocaleString()} CFA`} />
              <Bar dataKey="income" fill="hsl(43, 78%, 46%)" radius={[4, 4, 0, 0]} maxBarSize={20} />
              <Bar dataKey="expenses" fill="hsl(14, 55%, 50%)" radius={[4, 4, 0, 0]} maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardContent className="pt-4 pb-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-1">{t('profitHealth')}</h3>
          <p className={`text-2xl font-bold ${profitColor}`}>{incomeToday > 0 ? `${Math.round(profitMargin)}%` : '—'}</p>
          <p className="text-xs text-muted-foreground mt-1">{profitTip}</p>
        </CardContent>
      </Card>

      <Card className="mb-4 border-primary/30 bg-accent/50">
        <CardContent className="pt-4 pb-4">
          <h3 className="text-sm font-semibold text-primary mb-1">{t('milestone')}</h3>
          <p className="text-sm">{milestoneMsg}</p>
        </CardContent>
      </Card>

      {transactions.length > 0 && (
        <Card className="mb-6">
          <CardContent className="pt-4 pb-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-muted-foreground">{t('recentTransactions')}</h3>
              <button
                onClick={() => navigate('/history')}
                className="text-xs font-medium text-primary inline-flex items-center gap-0.5 min-h-[32px]"
              >
                {t('seeAll')} <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-border -mx-1">
              {transactions.slice(0, 5).map(tx => (
                <button
                  key={tx.id}
                  onClick={() => navigate('/history')}
                  className="w-full flex items-center gap-3 py-2.5 px-1 hover:bg-accent/30 rounded transition-colors text-left"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${tx.type === 'income' ? 'bg-success/10' : 'bg-destructive/10'}`}>
                    {tx.type === 'income' ? <TrendingUp className="w-4 h-4 text-success" /> : <TrendingDown className="w-4 h-4 text-destructive" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">{tx.description || t(tx.category || 'other')}</p>
                    <p className="text-xs text-muted-foreground">{new Date(tx.date).toLocaleDateString()} · {t(tx.category || 'other')}</p>
                  </div>
                  <span className={`font-bold text-sm whitespace-nowrap ${tx.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                    {tx.type === 'income' ? '+' : '-'}{Number(tx.amount).toLocaleString()}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Button onClick={() => navigate('/record')} className="w-full h-14 text-lg font-semibold gap-2" size="lg">
        <Plus className="w-5 h-5" />
        {t('recordTransaction')}
      </Button>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4 px-4">
        <div className="flex items-center gap-2 mb-1">{icon}<span className="text-xs text-muted-foreground">{label}</span></div>
        <p className="text-lg font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}
