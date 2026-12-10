import { countEntries } from '@/lib/pagination';

type ToastFn = ReturnType<typeof useToast>['toast'];

import { Card, CardContent } from '@/components/ui/card';

import { AlertTriangle, TrendingUp, TrendingDown, Activity, Users } from 'lucide-react';

import { getAllProfiles, getAllTransactionOverview } from '@/lib/api';

import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function PartnerViewTab() {
  const { data: profiles = [] } = useQuery({ queryKey: ['admin-profiles'], queryFn: getAllProfiles });
  const { data: transactions = [] } = useQuery({ queryKey: ['admin-transactions', 'overview'], queryFn: getAllTransactionOverview });

  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const prevWeekAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  // Per-client stats
  const clients = profiles.map((p) => {
    const txs = transactions.filter((tx) => tx.user_id === p.id);
    const thisWeekTxs = txs.filter((tx) => tx.date >= weekAgo);
    const prevWeekTxs = txs.filter((tx) => tx.date >= prevWeekAgo && tx.date < weekAgo);
    const thisWeekSales = thisWeekTxs.filter((tx) => tx.type === 'income').reduce((s: number, tx) => s + Number(tx.amount), 0);
    const prevWeekSales = prevWeekTxs.filter((tx) => tx.type === 'income').reduce((s: number, tx) => s + Number(tx.amount), 0);
    const thisWeekSavings = thisWeekTxs.filter((tx) => tx.category === 'savings').reduce((s: number, tx) => s + Number(tx.amount), 0);
    const totalSavings = txs.filter((tx) => tx.category === 'savings').reduce((s: number, tx) => s + Number(tx.amount), 0);
    const lastDate = txs.length > 0 ? txs.reduce((l, tx) => tx.date > l ? tx.date : l, txs[0].date) : null;
    const daysSinceLast = lastDate ? Math.floor((Date.now() - new Date(lastDate).getTime()) / 86400000) : null;
    const daysActive = new Set(txs.map((tx) => tx.date)).size;
    const salesTrend = prevWeekSales > 0 ? ((thisWeekSales - prevWeekSales) / prevWeekSales) * 100 : null;
    const loggedToday = lastDate === today;
    const isAtRisk = daysSinceLast !== null && daysSinceLast >= 3;
    return { ...p, txs, thisWeekTxs, thisWeekSales, prevWeekSales, thisWeekSavings, totalSavings, lastDate, daysSinceLast, daysActive, salesTrend, loggedToday, isAtRisk };
  });

  // Portfolio KPIs
  const totalClients = clients.length;
  const activeThisWeek = clients.filter(c => c.thisWeekTxs?.length > 0 || c.txs.some((tx) => tx.date >= weekAgo)).length;
  const atRiskCount = clients.filter(c => c.isAtRisk).length;
  const totalSalesThisWeek = clients.reduce((s, c) => s + c.thisWeekSales, 0);
  const totalSavingsAllTime = clients.reduce((s, c) => s + c.totalSavings, 0);
  const engagementRate = totalClients > 0 ? Math.round((activeThisWeek / totalClients) * 100) : 0;

  // Sort: at-risk first, then by last activity
  const sortedClients = [...clients].sort((a, b) => {
    if (a.isAtRisk !== b.isAtRisk) return a.isAtRisk ? -1 : 1;
    return (b.daysSinceLast ?? 0) - (a.daysSinceLast ?? 0);
  });

  return (
    <div className="space-y-5">
      {/* Header label */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold">Partner portfolio view</h2>
          <p className="text-xs text-muted-foreground mt-0.5">What your MFI partner sees when they log in — powered by real pilot data</p>
        </div>
        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">Live preview</span>
      </div>

      {/* Portfolio KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <KpiCard icon={<Users className="w-4 h-4" />} label="Total clients" value={String(totalClients)} />
        <KpiCard icon={<Activity className="w-4 h-4" />} label="Active this week" value={`${activeThisWeek} (${engagementRate}%)`} color={engagementRate >= 70 ? 'text-success' : engagementRate >= 40 ? 'text-warning' : 'text-destructive'} />
        <KpiCard icon={<AlertTriangle className="w-4 h-4" />} label="At risk (3+ days)" value={String(atRiskCount)} color={atRiskCount > 0 ? 'text-destructive' : 'text-success'} />
        <KpiCard icon={<TrendingUp className="w-4 h-4" />} label="Sales this week" value={`${totalSalesThisWeek.toLocaleString()} CFA`} color="text-success" />
        <KpiCard icon={<TrendingUp className="w-4 h-4" />} label="Total savings tracked" value={`${totalSavingsAllTime.toLocaleString()} CFA`} color="text-primary" />
      </div>

      {/* Alerts */}
      {atRiskCount > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="pt-3 pb-3">
            <p className="text-xs font-semibold text-destructive mb-2 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> {atRiskCount} client{atRiskCount !== 1 ? 's' : ''} haven't recorded in 3+ days
            </p>
            <div className="space-y-1">
              {clients.filter(c => c.isAtRisk).map((c) => (
                <p key={c.id} className="text-xs text-muted-foreground">
                  • {c.name || c.phone} — last entry {c.daysSinceLast}d ago
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Client cards */}
      <div className="space-y-3">
        {sortedClients.map((client) => {
          const trendUp = client.salesTrend !== null && client.salesTrend > 0;
          const trendDown = client.salesTrend !== null && client.salesTrend < 0;
          return (
            <Card key={client.id} className={client.isAtRisk ? 'border-warning ' : ''}>
              <CardContent className="pt-3 pb-3 px-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{client.name || '—'}</p>
                      {client.loggedToday
                        ? <span className="text-[10px] bg-success/10 text-success px-1.5 py-0.5 rounded-full font-medium">Active today</span>
                        : client.isAtRisk
                          ? <span className="text-[10px] bg-destructive/10 text-destructive px-1.5 py-0.5 rounded-full font-medium">At risk</span>
                          : <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full font-medium">Inactive</span>
                      }
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{client.phone || '—'} · {client.daysActive} days recorded</p>
                  </div>
                  {client.salesTrend !== null && (
                    <div className={`flex items-center gap-0.5 text-xs font-semibold ${trendUp ? 'text-success' : trendDown ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {trendUp ? <TrendingUp className="w-3.5 h-3.5" /> : trendDown ? <TrendingDown className="w-3.5 h-3.5" /> : null}
                      {client.salesTrend !== null ? `${trendUp ? '+' : ''}${Math.round(client.salesTrend)}%` : '—'}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-muted/40 rounded-lg py-1.5 px-1">
                    <p className="text-xs font-bold text-success">{client.thisWeekSales.toLocaleString()}</p>
                    <p className="text-[10px] text-muted-foreground">Sales (7d) CFA</p>
                  </div>
                  <div className="bg-muted/40 rounded-lg py-1.5 px-1">
                    <p className="text-xs font-bold text-primary">{client.totalSavings.toLocaleString()}</p>
                    <p className="text-[10px] text-muted-foreground">Total savings CFA</p>
                  </div>
                  <div className="bg-muted/40 rounded-lg py-1.5 px-1">
                    <p className="text-xs font-bold">{countEntries(client.txs)}</p>
                    <p className="text-[10px] text-muted-foreground">Entries total</p>
                  </div>
                </div>
                {client.lastDate && (
                  <p className="text-[10px] text-muted-foreground mt-2">Last entry: {client.lastDate} {client.daysSinceLast !== null ? `(${client.daysSinceLast}d ago)` : ''}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
        {sortedClients.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No clients yet. Add participants in the Users tab.</p>
        )}
      </div>
    </div>
  );
}

function KpiCard({ icon, label, value, color = '' }: { icon: React.ReactNode; label: string; value: string; color?: string }) {
  return (
    <Card>
      <CardContent className="pt-3 pb-3 px-3">
        <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
          {icon}
          <p className="text-[10px] font-medium uppercase tracking-wide">{label}</p>
        </div>
        <p className={`text-base font-bold leading-tight ${color}`}>{value}</p>
      </CardContent>
    </Card>
  );
}

/* ── Pilot Tracker ── */
