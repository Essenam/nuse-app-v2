import { countEntries } from '@/lib/pagination';

type ToastFn = ReturnType<typeof useToast>['toast'];

import { csvCell } from '@/lib/csv';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MessageCircle, Download, AlertTriangle, CheckCircle2, Clock, FileSpreadsheet } from 'lucide-react';

import { getAllProfiles, getAllTransactions, getAllTransactionOverview } from '@/lib/api';

import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

import * as XLSX from 'xlsx';

export default function PilotTab({ toast }: { toast: ToastFn }) {
  const { data: profiles = [] } = useQuery({ queryKey: ['admin-profiles'], queryFn: getAllProfiles });
  const { data: transactions = [] } = useQuery({ queryKey: ['admin-transactions', 'overview'], queryFn: getAllTransactionOverview });

  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  // Build per-user stats
  const userStats = profiles.map((p) => {
    const userTxs = transactions.filter((tx) => tx.user_id === p.id);
    const lastTx = userTxs.length > 0
      ? userTxs.reduce((latest, tx) => tx.date > latest.date ? tx : latest, userTxs[0])
      : null;
    const lastDate: string | null = lastTx?.date ?? null;
    const thisWeekCount = countEntries(userTxs.filter((tx) => tx.date >= weekAgo));
    const daysSinceLast = lastDate
      ? Math.floor((Date.now() - new Date(lastDate).getTime()) / (1000 * 60 * 60 * 24))
      : null;
    const loggedToday = lastDate === today;
    return { ...p, totalTx: countEntries(userTxs), thisWeekCount, lastDate, daysSinceLast, loggedToday };
  });

  // Sort: not-logged-today first, then by days since last (most overdue first)
  const sorted = [...userStats].sort((a, b) => {
    if (a.loggedToday !== b.loggedToday) return a.loggedToday ? 1 : -1;
    const da = a.daysSinceLast ?? 9999;
    const db = b.daysSinceLast ?? 9999;
    return db - da;
  });

  const loggedTodayCount = userStats.filter(u => u.loggedToday).length;
  const notLoggedCount = userStats.length - loggedTodayCount;

  // Export all transactions as CSV
  const handleExportCsv = async () => {
    const transactions = await getAllTransactions();
    const header = 'Name,Phone,Date,Type,Category,Amount,Description';
    const rows = transactions.map((tx) => {
      const p = profiles.find((pr) => pr.id === tx.user_id);
      return [
        csvCell(p?.name || ''),
        csvCell(p?.phone || ''),
        csvCell(tx.date || ''),
        csvCell(tx.type || ''),
        csvCell(tx.category || ''),
        Number(tx.amount) || 0,
        csvCell(tx.description || ''),
      ].join(',');
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nuse-pilot-export-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: `Exported ${countEntries(transactions)} transactions`, duration: 2000 });
  };

  // Export all transactions as XLSX
  const handleExportXlsx = async () => {
    const transactions = await getAllTransactions();
    const wb = XLSX.utils.book_new();

    // Transactions sheet
    const txRows = transactions.map((tx) => {
      const p = profiles.find((pr) => pr.id === tx.user_id);
      return {
        Name: p?.name || '',
        Phone: p?.phone || '',
        Date: tx.date || '',
        Type: tx.type || '',
        Category: tx.category || '',
        Amount: Number(tx.amount) || 0,
        Description: tx.description || '',
      };
    });
    const txSheet = XLSX.utils.json_to_sheet(txRows);
    txSheet['!cols'] = [{ wch: 18 }, { wch: 16 }, { wch: 12 }, { wch: 10 }, { wch: 18 }, { wch: 14 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, txSheet, 'Transactions');

    // Summary sheet (per participant)
    const summaryRows = profiles.map((p) => {
      const userTxs = transactions.filter((tx) => tx.user_id === p.id);
      const sales = userTxs.filter((tx) => tx.type === 'income').reduce((s: number, tx) => s + Number(tx.amount), 0);
      const expenses = userTxs.filter((tx) => tx.type === 'expense').reduce((s: number, tx) => s + Number(tx.amount), 0);
      const savings = userTxs.filter((tx) => tx.category === 'savings').reduce((s: number, tx) => s + Number(tx.amount), 0);
      return {
        Name: p.name || '',
        Phone: p.phone || '',
        'Total entries': countEntries(userTxs),
        'Total sales (CFA)': sales,
        'Total expenses (CFA)': expenses,
        'Total savings (CFA)': savings,
        'Balance (CFA)': sales - expenses,
      };
    });
    const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
    summarySheet['!cols'] = [{ wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 20 }, { wch: 18 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Participants');

    XLSX.writeFile(wb, `nuse-pilot-export-${today}.xlsx`);
    toast({ title: `Exported ${countEntries(transactions)} transactions as Excel`, duration: 2000 });
  };

  return (
    <div className="space-y-4">
      {/* Summary row */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="pt-3 pb-3 px-3 text-center">
            <p className="text-2xl font-bold text-success">{loggedTodayCount}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Logged today</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3 text-center">
            <p className="text-2xl font-bold text-destructive">{notLoggedCount}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Not yet today</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3 px-3 text-center">
            <p className="text-2xl font-bold">{profiles.length}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Total participants</p>
          </CardContent>
        </Card>
      </div>

      {/* Export buttons */}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={handleExportCsv} className="gap-2 flex-1">
          <Download className="w-4 h-4" /> CSV ({countEntries(transactions)})
        </Button>
        <Button variant="outline" size="sm" onClick={handleExportXlsx} className="gap-2 flex-1">
          <FileSpreadsheet className="w-4 h-4" /> Excel (.xlsx)
        </Button>
      </div>

      {/* Per-user table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Participant</TableHead>
                  <TableHead>Today?</TableHead>
                  <TableHead>Last entry</TableHead>
                  <TableHead>This week</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Contact</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((u) => {
                  const overdue = !u.loggedToday && u.daysSinceLast !== null && u.daysSinceLast >= 2;
                  const waLink = u.phone
                    ? `https://wa.me/${u.phone.replace(/\D/g, '')}?text=Bonsoir+${encodeURIComponent(u.name || '')}+!+N%27oublie+pas+d%27enregistrer+aujourd%27hui+sur+Nuse+%F0%9F%92%9C`
                    : null;
                  return (
                    <TableRow key={u.id} className={overdue ? 'bg-destructive/5' : ''}>
                      <TableCell>
                        <p className="font-medium text-sm">{u.name || '—'}</p>
                        <p className="text-xs text-muted-foreground">{u.phone || '—'}</p>
                      </TableCell>
                      <TableCell>
                        {u.loggedToday
                          ? <CheckCircle2 className="w-4 h-4 text-success" />
                          : u.totalTx === 0
                            ? <Clock className="w-4 h-4 text-muted-foreground" />
                            : <AlertTriangle className="w-4 h-4 text-destructive" />
                        }
                      </TableCell>
                      <TableCell>
                        {u.lastDate ? (
                          <span className={(u.daysSinceLast ?? 9999) >= 3 ? 'text-destructive text-xs font-semibold' : 'text-xs'}>
                            {u.lastDate} {u.daysSinceLast !== null && `(${u.daysSinceLast}d ago)`}
                          </span>
                        ) : (
                          <span className="text-xs text-destructive font-semibold">Never</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className={`text-sm font-semibold ${u.thisWeekCount === 0 ? 'text-muted-foreground' : 'text-foreground'}`}>
                          {u.thisWeekCount}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm font-semibold">{u.totalTx}</span>
                      </TableCell>
                      <TableCell>
                        {waLink && (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-success hover:underline"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {sorted.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8 text-sm">
                      No participants yet. Add users in the Users tab.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ── PIN reset requests queue (from the login screen "Forgot PIN" form) ── */
