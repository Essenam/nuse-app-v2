import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, Wallet, CalendarDays, Plus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { getUser, getTodayTransactions, getDaysTracked, getWeekData } from '@/lib/storage';
import { t } from '@/lib/i18n';

export default function Index() {
  const user = getUser();
  const todayTxs = getTodayTransactions();
  const daysTracked = getDaysTracked();
  const weekData = getWeekData();

  const incomeToday = todayTxs.filter(tx => tx.type === 'income').reduce((s, tx) => s + tx.amount, 0);
  const expensesToday = todayTxs.filter(tx => tx.type === 'expense').reduce((s, tx) => s + tx.amount, 0);
  const profitToday = incomeToday - expensesToday;

  const profitMargin = incomeToday > 0 ? (profitToday / incomeToday) * 100 : 0;
  const profitColor = profitMargin > 50 ? 'text-success' : profitMargin > 40 ? 'text-primary' : 'text-destructive';
  const profitTip = profitMargin > 50
    ? 'Great! Your profit margin is healthy.'
    : profitMargin > 40
    ? 'Good, but watch your expenses.'
    : incomeToday === 0
    ? 'Record your first income today!'
    : 'Your expenses are high. Review your spending.';

  const milestoneMsg = daysTracked >= 90
    ? '🎉 You now qualify for loan options!'
    : `You've tracked ${daysTracked} day${daysTracked !== 1 ? 's' : ''}. Keep building your financial history!`;

  const navigate = useNavigate();

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="pb-20 px-4 pt-4 max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{t('hello')}, {user?.name || 'Friend'} 👋</h1>
        <p className="text-muted-foreground text-sm">{today}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <StatCard icon={<TrendingUp className="w-5 h-5 text-success" />} label={t('incomeToday')} value={`${incomeToday.toLocaleString()} CFA`} />
        <StatCard icon={<TrendingDown className="w-5 h-5 text-destructive" />} label={t('expensesToday')} value={`${expensesToday.toLocaleString()} CFA`} />
        <StatCard icon={<Wallet className="w-5 h-5 text-primary" />} label={t('profitToday')} value={`${profitToday.toLocaleString()} CFA`} />
        <StatCard icon={<CalendarDays className="w-5 h-5 text-secondary" />} label={t('daysTracked')} value={String(daysTracked)} />
      </div>

      {/* Weekly Chart */}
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

      {/* Profit Health */}
      <Card className="mb-4">
        <CardContent className="pt-4 pb-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-1">{t('profitHealth')}</h3>
          <p className={`text-2xl font-bold ${profitColor}`}>
            {incomeToday > 0 ? `${Math.round(profitMargin)}%` : '—'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">{profitTip}</p>
        </CardContent>
      </Card>

      {/* Milestone */}
      <Card className="mb-6 border-primary/30 bg-accent/50">
        <CardContent className="pt-4 pb-4">
          <h3 className="text-sm font-semibold text-primary mb-1">{t('milestone')}</h3>
          <p className="text-sm">{milestoneMsg}</p>
        </CardContent>
      </Card>

      {/* Record Button */}
      <Button
        onClick={() => navigate('/record')}
        className="w-full h-14 text-lg font-semibold gap-2"
        size="lg"
      >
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
