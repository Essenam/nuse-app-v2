import { countEntries } from '@/lib/pagination';

type ToastFn = ReturnType<typeof useToast>['toast'];

import { Card, CardContent } from '@/components/ui/card';

import { getAllProfiles, getAllTransactionOverview } from '@/lib/api';

import { t } from '@/lib/i18n';

import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function StatsTab() {
  const { data: profiles = [] } = useQuery({ queryKey: ['admin-profiles'], queryFn: getAllProfiles });
  const { data: transactions = [] } = useQuery({ queryKey: ['admin-transactions', 'overview'], queryFn: getAllTransactionOverview });

  const totalIncome = transactions.filter(tx => tx.type === 'income').reduce((s, tx) => s + Number(tx.amount), 0);
  const totalExpenses = transactions.filter(tx => tx.type === 'expense').reduce((s, tx) => s + Number(tx.amount), 0);

  const categoryBreakdown = transactions.reduce((acc, tx) => {
    const key = `${tx.type}:${tx.category || 'other'}`;
    acc[key] = (acc[key] || 0) + Number(tx.amount);
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <StatBox label={t('totalUsers')} value={String(profiles.length)} />
        <StatBox label={t('totalTransactions')} value={String(countEntries(transactions))} />
        <StatBox label={t('totalIncome')} value={`${totalIncome.toLocaleString()} CFA`} className="text-success" />
        <StatBox label={t('totalExpenses')} value={`${totalExpenses.toLocaleString()} CFA`} className="text-destructive" />
      </div>

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Category Breakdown</h3>
          <div className="space-y-2">
            {Object.entries(categoryBreakdown).sort((a, b) => b[1] - a[1]).map(([key, amount]) => {
              const [type, cat] = key.split(':');
              return (
                <div key={key} className="flex justify-between items-center text-sm">
                  <span className="capitalize">{t(cat)} ({type})</span>
                  <span className={`font-bold ${type === 'income' ? 'text-success' : 'text-destructive'}`}>{amount.toLocaleString()} CFA</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatBox({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className={`text-center p-3 ${className}`}>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}
