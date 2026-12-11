import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Download } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getTransactions } from '@/lib/api';
import { loadWithReload } from '@/lib/lazyPage';
import * as XLSX from 'xlsx';

type Tx = { date: string; type: string; amount: number; category?: string; description?: string };

function fmtMoney(n: number) {
  return Math.round(n).toLocaleString('fr-FR');
}

export default function ProReports() {
  const { user, profile } = useAuth();
  const today = new Date().toISOString().slice(0, 10);
  const firstOfMonth = today.slice(0, 8) + '01';

  const [from, setFrom] = useState(firstOfMonth);
  const [to, setTo]     = useState(today);

  const { data: allTxs = [] } = useQuery<Tx[]>({
    queryKey: ['transactions', user?.id, 'report', from, to],
    queryFn: () => getTransactions(user!.id, { from, to }),
    enabled: !!user,
  });

  const txs = useMemo(
    () => allTxs.filter((t) => t.date >= from && t.date <= to),
    [allTxs, from, to]
  );

  const sales    = txs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expenses = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const savings  = txs.filter((t) => t.type === 'savings').reduce((s, t) => s + Number(t.amount), 0);
  const profit   = sales - expenses;

  // Category breakdown for expenses
  const expByCat = useMemo(() => {
    const m: Record<string, number> = {};
    txs.filter((t) => t.type === 'expense').forEach((t) => {
      const cat = t.category || 'other';
      m[cat] = (m[cat] ?? 0) + Number(t.amount);
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [txs]);

  const currency = profile?.currency ?? 'CFA';

  const handleExportPdf = async () => {
    const { generateUserReportPdf } = await loadWithReload(() => import('@/lib/userReportPdf'));
    generateUserReportPdf(
      profile?.name ?? '',
      txs.map(tx => ({ ...tx, category: tx.category ?? '' })),
      {},
      profile?.language === 'en' ? 'en' : 'fr'
    );
  };

  const handleExportXlsx = () => {
    const rows = txs.map((t) => ({
      Date: t.date,
      Type: t.type,
      Catégorie: t.category ?? '',
      Montant: Number(t.amount),
      Note: t.description ?? '',
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
    XLSX.writeFile(wb, `nuse-rapport-${from}-${to}.xlsx`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Rapports</h1>
          <p className="text-sm text-muted-foreground">Analyse sur une période</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportXlsx} className="gap-1.5">
            <Download className="w-4 h-4" /> Excel
          </Button>
          <Button size="sm" onClick={handleExportPdf} className="gap-1.5">
            <Download className="w-4 h-4" /> PDF
          </Button>
        </div>
      </div>

      {/* Date range picker */}
      <Card>
        <CardContent className="pt-4 flex flex-wrap gap-4">
          <div className="space-y-1">
            <Label className="text-xs">Du</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Au</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
          </div>
          <div className="self-end flex gap-1">
            {[
              { label: 'Ce mois', from: firstOfMonth, to: today },
              { label: '7j', from: new Date(Date.now()-7*86400000).toISOString().slice(0,10), to: today },
              { label: '30j', from: new Date(Date.now()-30*86400000).toISOString().slice(0,10), to: today },
            ].map((p) => (
              <Button key={p.label} variant="outline" size="sm" onClick={() => { setFrom(p.from); setTo(p.to); }}>
                {p.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* P&L summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Ventes', value: sales, color: 'text-success' },
          { label: 'Dépenses', value: expenses, color: 'text-destructive' },
          { label: 'Bénéfice', value: profit, color: profit >= 0 ? 'text-primary' : 'text-destructive' },
          { label: 'Épargne', value: savings, color: 'text-warning' },
        ].map(({ label, value, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className={`text-xl font-bold mt-0.5 tabular-nums ${color}`}>{fmtMoney(value)} {currency}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Expense breakdown */}
      {expByCat.length > 0 && (
        <Card>
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm">Dépenses par catégorie</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {expByCat.map(([cat, amount]) => (
              <div key={cat} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="capitalize text-muted-foreground">{cat.replace(/_/g,' ')}</span>
                  <span className="font-medium tabular-nums">{fmtMoney(amount)} {currency}</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-destructive/70 rounded-full"
                    style={{ width: `${Math.round((amount / expenses) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Transaction table */}
      <Card>
        <CardHeader className="pb-2 pt-4">
          <CardTitle className="text-sm">Transactions ({txs.length})</CardTitle>
        </CardHeader>
        <CardContent className="pt-0 overflow-x-auto">
          {txs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">Aucune transaction sur cette période.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 pr-3 text-left font-medium">Date</th>
                  <th className="py-2 pr-3 text-left font-medium">Catégorie</th>
                  <th className="py-2 text-right font-medium">Montant</th>
                </tr>
              </thead>
              <tbody>
                {[...txs].sort((a, b) => b.date.localeCompare(a.date)).map((t, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-2 pr-3 text-muted-foreground whitespace-nowrap">{t.date}</td>
                    <td className="py-2 pr-3 capitalize">{(t.category ?? t.type).replace(/_/g,' ')}</td>
                    <td className={`py-2 text-right tabular-nums font-medium ${
                      t.type === 'income' ? 'text-success' : t.type === 'expense' ? 'text-destructive' : 'text-warning'
                    }`}>
                      {t.type === 'expense' ? '−' : '+'}{fmtMoney(Number(t.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
