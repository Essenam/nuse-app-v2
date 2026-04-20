// Read-only mock of the real /partner workspace, populated with demo data.
// Reuses existing partner UI primitives (Card, ScoreDisclaimerBanner, ScoreStatusBadge,
// NuseScoreCard) — no JSX duplicated from the real partner pages.

import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Users, CreditCard, AlertTriangle, TrendingUp, Lock } from 'lucide-react';
import ScoreDisclaimerBanner from '@/components/partner/ScoreDisclaimerBanner';
import ScoreStatusBadge from '@/components/partner/ScoreStatusBadge';
import NuseScoreCard from '@/components/loans/NuseScoreCard';
import { computeNuseScore } from '@/lib/nuseScore';
import { demoClients, demoStats, generateCashflow, type DemoClient } from '@/lib/partnerDemoData';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';

type Tab = 'dashboard' | 'clients' | 'loans';

export default function DemoLivePreview() {
  const { language } = useLanguage();
  const [tab, setTab] = useState<Tab>('dashboard');
  const [selected, setSelected] = useState<DemoClient | null>(null);

  return (
    <div className="space-y-4" key={language}>
      <div>
        <h1 className="text-2xl font-bold">{t('pd_nav_live_preview')}</h1>
        <p className="text-sm text-muted-foreground">{t('pd_lp_intro')}</p>
      </div>

      {/* Device frame */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
        <div className="flex items-center gap-2 px-3 py-2 border-b bg-muted/40">
          <div className="flex gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-destructive/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-primary/40" />
            <span className="w-2.5 h-2.5 rounded-full bg-success/60" />
          </div>
          <div className="flex-1 text-center text-xs text-muted-foreground flex items-center justify-center gap-1.5">
            <Lock className="w-3 h-3" /> {t('pd_lp_frame_url')}
          </div>
          <Badge variant="secondary" className="text-[10px]">{t('pd_lp_readonly_badge')}</Badge>
        </div>

        {/* In-frame tab strip */}
        <div className="flex gap-1 px-3 pt-3 border-b bg-background">
          {(['dashboard', 'clients', 'loans'] as Tab[]).map((key) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3 py-2 text-sm font-medium rounded-t-md transition-colors ${
                tab === key
                  ? 'bg-card border border-b-0 text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t(`pd_lp_tab_${key}` as any)}
            </button>
          ))}
        </div>

        <div className="p-4 md:p-6 bg-background pointer-events-auto">
          {tab === 'dashboard' && <DashboardPane />}
          {tab === 'clients' && <ClientsPane onOpen={setSelected} />}
          {tab === 'loans' && <LoansPane onOpen={setSelected} />}
        </div>
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          {selected && <ClientDetailPane client={selected} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function DashboardPane() {
  const stats = [
    { label: 'Total clients', value: demoStats.clientsTracking, icon: Users, color: 'text-primary' },
    { label: 'Active loans', value: demoStats.activeLoans, icon: CreditCard, color: 'text-success' },
    { label: 'On-time rate', value: `${demoStats.onTimeRate}%`, icon: AlertTriangle, color: 'text-secondary-foreground' },
    { label: 'Avg Nuse Score', value: demoStats.avgScore, icon: TrendingUp, color: 'text-primary' },
  ];
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Dashboard</h2>
        <p className="text-sm text-muted-foreground">Overview of your portfolio</p>
      </div>
      <ScoreDisclaimerBanner />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <s.icon className={`w-4 h-4 ${s.color}`} />
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
              <p className="text-2xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="pt-4">
          <h3 className="font-semibold mb-2">Recent activity</h3>
          <ul className="space-y-2 text-sm">
            {demoClients.slice(0, 4).map((c) => (
              <li key={c.id} className="flex justify-between text-muted-foreground">
                <span>{c.name} logged a sale</span>
                <span>{Math.round(c.monthlyRevenue / 30).toLocaleString()} CFA</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function ClientsPane({ onOpen }: { onOpen: (c: DemoClient) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Clients</h2>
        <p className="text-sm text-muted-foreground">{demoClients.length} clients sponsored</p>
      </div>
      <div className="space-y-2">
        {demoClients.map((c) => (
          <Card
            key={c.id}
            className="hover:bg-accent/40 transition-colors cursor-pointer"
            onClick={() => onOpen(c)}
          >
            <CardContent className="py-3 px-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium truncate">{c.name}</p>
                <p className="text-xs text-muted-foreground">{t(c.businessKey as any)} · {t(c.neighborhoodKey as any)}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ScoreStatusBadge status="estimated" size="xs" />
                <span className="text-sm font-semibold">{c.nuseScore}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function LoansPane({ onOpen }: { onOpen: (c: DemoClient) => void }) {
  const loans = useMemo(
    () => demoClients.filter((c) => c.loanStatus !== 'building'),
    []
  );
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Loans</h2>
        <p className="text-sm text-muted-foreground">Pending applications and active loans</p>
      </div>
      {loans.map((c) => {
        const principal = Math.round(c.monthlyRevenue * 3);
        return (
          <Card key={c.id} className="cursor-pointer hover:bg-accent/40" onClick={() => onOpen(c)}>
            <CardContent className="pt-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium truncate">{c.name}</p>
                  <ScoreStatusBadge status={c.loanStatus === 'active' ? 'verified' : 'estimated'} size="xs" />
                </div>
                <p className="text-xs text-muted-foreground">
                  {principal.toLocaleString()} CFA · {c.loanStatus === 'active' ? 'Active' : 'Eligible'}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); onOpen(c); }}>
                View
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function ClientDetailPane({ client }: { client: DemoClient }) {
  // Synthesize transactions from cashflow so we can reuse computeNuseScore + NuseScoreCard.
  const txs = useMemo(() => {
    const cf = generateCashflow(client);
    const today = new Date();
    return cf.flatMap((d) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (cf.length - d.day));
      const iso = date.toISOString().slice(0, 10);
      return [
        { type: 'income', amount: d.income, date: iso } as any,
        { type: 'expense', amount: d.expense, date: iso } as any,
      ];
    });
  }, [client]);

  const result = computeNuseScore(txs);

  return (
    <>
      <SheetHeader>
        <SheetTitle>{client.name}</SheetTitle>
        <p className="text-sm text-muted-foreground">{t(client.businessKey as any)} · {t(client.neighborhoodKey as any)}</p>
      </SheetHeader>
      <div className="space-y-4 mt-4">
        <NuseScoreCard result={result} status="estimated" inquiry={null} onRunInquiry={() => {}} />
        <Card>
          <CardContent className="pt-4">
            <h3 className="font-semibold mb-2">Activity</h3>
            <p className="text-sm text-muted-foreground">{client.daysTracked} days tracked · {txs.length} entries</p>
            <p className="text-sm text-muted-foreground">Lessons completed: {client.lessonsCompleted}</p>
            <p className="text-sm text-muted-foreground">Revenue lift: +{client.revenueLiftPct}%</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
