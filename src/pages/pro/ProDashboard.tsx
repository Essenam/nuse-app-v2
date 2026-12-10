import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, TrendingDown, Wallet, Target, CalendarDays, ArrowUpCircle, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getTransactionOverview } from '@/lib/api';

type Tx = { date: string; type: string; amount: number; category?: string; pending?: boolean };

const DAY_LABELS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

function fmtMoney(n: number) {
  return Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, ' ');
}

function MetricCard({ label, value, icon: Icon, color }: { label: string; value: string; icon: LucideIcon; color: string }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${color}`}>
          <Icon className="w-4 h-4 text-white" />
        </div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-bold mt-0.5 tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}

export default function ProDashboard() {
  const { user, profile } = useAuth();
  const { data: transactions = [] } = useQuery<Tx[]>({
    queryKey: ['transactions', user?.id, 'overview'],
    queryFn: () => getTransactionOverview(user!.id),
    enabled: !!user,
  });

  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';

  const confirmed = useMemo(() => transactions.filter((t) => !('pending' in t && t.pending)), [transactions]);

  const todayTxs = confirmed.filter((t) => t.date === today);
  const weekTxs  = confirmed.filter((t) => t.date >= weekAgo);
  const monthTxs = confirmed.filter((t) => t.date >= monthStart);

  const sum = (txs: Tx[], type: string) => txs.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amount), 0);

  const todaySales    = sum(todayTxs, 'income');
  const weekSales     = sum(weekTxs, 'income');
  const monthSales    = sum(monthTxs, 'income');
  const monthExpenses = sum(monthTxs, 'expense');
  const monthSavings  = sum(monthTxs, 'savings');
  const monthProfit   = monthSales - monthExpenses;

  // Weekly bar chart: last 7 days
  const weekChart = useMemo(() => {
    const days: { label: string; sales: number; expenses: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86_400_000);
      const dateStr = d.toISOString().slice(0, 10);
      const dayTxs = confirmed.filter((t) => t.date === dateStr);
      days.push({
        label: DAY_LABELS[d.getDay()],
        sales: sum(dayTxs, 'income'),
        expenses: sum(dayTxs, 'expense'),
      });
    }
    return days;
  }, [confirmed]);

  // Best sales day this month
  const bestDay = useMemo(() => {
    const byDay: Record<string, number> = {};
    monthTxs.filter((t) => t.type === 'income').forEach((t) => {
      byDay[t.date] = (byDay[t.date] ?? 0) + Number(t.amount);
    });
    const [date, amount] = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0] ?? ['—', 0];
    return { date, amount };
  }, [monthTxs]);

  // Top expense category this month
  const topCat = useMemo(() => {
    const byCat: Record<string, number> = {};
    monthTxs.filter((t) => t.type === 'expense').forEach((t) => {
      const cat = t.category || 'other';
      byCat[cat] = (byCat[cat] ?? 0) + Number(t.amount);
    });
    const [cat, amount] = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0] ?? ['—', 0];
    return { cat, amount };
  }, [monthTxs]);

  const currency = profile?.currency ?? 'CFA';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Bonjour, {profile?.name?.split(' ')[0]} 👋</h1>
        <p className="text-sm text-muted-foreground">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Ventes aujourd'hui" value={`${fmtMoney(todaySales)} ${currency}`} icon={ArrowUpCircle} color="bg-green-500" />
        <MetricCard label="Ventes cette semaine" value={`${fmtMoney(weekSales)} ${currency}`} icon={TrendingUp} color="bg-blue-500" />
        <MetricCard label="Bénéfice ce mois" value={`${fmtMoney(monthProfit)} ${currency}`} icon={Wallet} color={monthProfit >= 0 ? 'bg-primary' : 'bg-destructive'} />
        <MetricCard label="Épargne ce mois" value={`${fmtMoney(monthSavings)} ${currency}`} icon={Target} color="bg-amber-500" />
      </div>

      {/* Weekly chart */}
      <Card>
        <CardHeader className="pb-2 pt-4">
          <CardTitle className="text-sm font-semibold">7 derniers jours</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weekChart} barSize={14} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} width={50} tickFormatter={(v) => v >= 1000 ? `${Math.round(v/1000)}k` : v} />
              <Tooltip formatter={(v: number) => `${fmtMoney(v)} ${currency}`} />
              <Bar dataKey="sales" name="Ventes" fill="hsl(var(--primary))" radius={[3,3,0,0]} />
              <Bar dataKey="expenses" name="Dépenses" fill="hsl(var(--destructive))" radius={[3,3,0,0]} opacity={0.7} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Monthly summary + insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card>
          <CardContent className="pt-4 space-y-3">
            <h3 className="text-sm font-semibold">Résumé du mois</h3>
            {[
              { label: 'Ventes', amount: monthSales, color: 'text-green-600' },
              { label: 'Dépenses', amount: monthExpenses, color: 'text-red-500' },
              { label: 'Bénéfice net', amount: monthProfit, color: monthProfit >= 0 ? 'text-primary' : 'text-destructive' },
              { label: 'Épargne', amount: monthSavings, color: 'text-amber-600' },
            ].map(({ label, amount, color }) => (
              <div key={label} className="flex items-center justify-between text-sm border-b pb-2 last:border-0 last:pb-0">
                <span className="text-muted-foreground">{label}</span>
                <span className={`font-semibold tabular-nums ${color}`}>{fmtMoney(amount)} {currency}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-3">
          <Card>
            <CardContent className="pt-4 flex items-start gap-3">
              <CalendarDays className="w-8 h-8 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Meilleur jour ce mois</p>
                <p className="font-semibold text-sm">{bestDay.date !== '—' ? new Date(bestDay.date + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'}</p>
                {bestDay.amount > 0 && <p className="text-xs text-muted-foreground">{fmtMoney(bestDay.amount)} {currency} de ventes</p>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4 flex items-start gap-3">
              <TrendingDown className="w-8 h-8 text-destructive mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Principale dépense</p>
                <p className="font-semibold text-sm capitalize">{topCat.cat === '—' ? '—' : topCat.cat.replace(/_/g, ' ')}</p>
                {topCat.amount > 0 && <p className="text-xs text-muted-foreground">{fmtMoney(topCat.amount)} {currency} ce mois</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
