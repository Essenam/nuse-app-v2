import { countEntries } from '@/lib/pagination';
import type { Tables } from '@/integrations/supabase/types';
import type { QueryClient } from '@tanstack/react-query';
type ToastFn = ReturnType<typeof useToast>['toast'];
import { errorMessage } from '@/lib/errors';
import { useEffect, useRef, useState } from 'react';
import { csvCell } from '@/lib/csv';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserPlus, Trash2, Plus, KeyRound, LogOut, MessageCircle, Download, AlertTriangle, CheckCircle2, Clock, TrendingUp, TrendingDown, Activity, Users, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  getAllProfiles, getAllTransactions, getAllTransactionOverview, getCustomCategories, addCustomCategory,
  deleteCustomCategory, getAllLessonProgress, adminCreateUser, adminResetPin, adminDeleteUser,
  adminRotateLegacyPasswords,
} from '@/lib/api';

import { listPinResetRequests, markPinResetHandled } from '@/lib/pilotAuth';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import SendPinDialog from '@/components/SendPinDialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { getSetting, setSetting, SETTING_ADMIN_WHATSAPP, SETTING_ADMIN_NOTIFY_EMAIL } from '@/lib/appSettings';
import { supabase } from '@/integrations/supabase/client';
import VoiceCorrectionsTab from '@/components/admin/VoiceCorrectionsTab';
import LearnAdminTab from '@/components/admin/LearnAdminTab';
import LoansTab from '@/components/admin/LoansTab';
import DemoCodesTab from '@/components/admin/DemoCodesTab';
import MfiOrgsTab from '@/components/admin/MfiOrgsTab';
import PhoneCodesTab from '@/components/admin/PhoneCodesTab';
import PartnerDemoLinksTab from '@/components/admin/PartnerDemoLinksTab';
import ProContentTab from '@/components/admin/ProContentTab';
import PartnerRequestsTab from '@/components/admin/PartnerRequestsTab';
import * as XLSX from 'xlsx';
import LoanPartnerTab from '@/components/admin/LoanPartnerTab';

export default function Admin() {
  useLanguage();
  const { isAdmin, isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  if (!isAdmin) return <div className="p-8 text-center text-muted-foreground">Access denied</div>;

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold flex items-center gap-2">
          🛡️ {t('admin')}
          <span className={`text-xs px-2 py-0.5 rounded-full ${isSuperAdmin ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            {isSuperAdmin ? 'Super Admin' : 'Admin'}
          </span>
        </h1>
        <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1">
          <LogOut className="w-4 h-4" /> {t('logout')}
        </Button>
      </div>

      <Tabs defaultValue="pilot">
        <div className="overflow-x-auto mb-4">
          <TabsList className="inline-flex h-auto gap-0.5 min-w-full">
            <TabsTrigger value="pilot">🎯 Pilot</TabsTrigger>
            <TabsTrigger value="loanpartner">🤝 {t('adminLoanPartner')}</TabsTrigger>
            <TabsTrigger value="learn">🎓 {t('laTab')}</TabsTrigger>
            <TabsTrigger value="partner-view">🏦 Org</TabsTrigger>
            <TabsTrigger value="users">{t('users')}</TabsTrigger>
            <TabsTrigger value="categories">{t('categories')}</TabsTrigger>
            <TabsTrigger value="stats">{t('stats')}</TabsTrigger>
            <TabsTrigger value="content">{t('content')}</TabsTrigger>
            <TabsTrigger value="voice">Voice</TabsTrigger>
            <TabsTrigger value="loans">Loans</TabsTrigger>
            <TabsTrigger value="phone">Phone</TabsTrigger>
            <TabsTrigger value="demo">Demo</TabsTrigger>
            <TabsTrigger value="partner-links">Links</TabsTrigger>
            <TabsTrigger value="pro">✨ Pro</TabsTrigger>
            <TabsTrigger value="partner-requests">🤝 Requests</TabsTrigger>
            {isSuperAdmin && <TabsTrigger value="mfis">MFIs</TabsTrigger>}
            <TabsTrigger value="settings">{t('settings')}</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="pilot"><PilotTab toast={toast} /></TabsContent>
        <TabsContent value="loanpartner"><LoanPartnerTab toast={toast} /></TabsContent>
        <TabsContent value="learn"><LearnAdminTab toast={toast} /></TabsContent>
        <TabsContent value="partner-view"><PartnerViewTab /></TabsContent>
        <TabsContent value="users"><UsersTab queryClient={queryClient} toast={toast} isSuperAdmin={isSuperAdmin} /></TabsContent>
        <TabsContent value="categories"><CategoriesTab queryClient={queryClient} toast={toast} isSuperAdmin={isSuperAdmin} /></TabsContent>
        <TabsContent value="stats"><StatsTab /></TabsContent>
        <TabsContent value="content"><ContentTab /></TabsContent>
        <TabsContent value="voice"><VoiceCorrectionsTab toast={toast} /></TabsContent>
        <TabsContent value="loans"><LoansTab toast={toast} /></TabsContent>
        <TabsContent value="phone"><PhoneCodesTab toast={toast} /></TabsContent>
        <TabsContent value="demo"><DemoCodesTab toast={toast} /></TabsContent>
        <TabsContent value="partner-links"><PartnerDemoLinksTab toast={toast} /></TabsContent>
        <TabsContent value="pro"><ProContentTab toast={toast} /></TabsContent>
        <TabsContent value="partner-requests"><PartnerRequestsTab toast={toast} /></TabsContent>
        {isSuperAdmin && <TabsContent value="mfis"><MfiOrgsTab toast={toast} /></TabsContent>}
        <TabsContent value="settings"><SettingsTab toast={toast} /></TabsContent>
      </Tabs>
    </div>
  );
}

/* ── Partner / Org View ── what an MFI partner sees, with real pilot data ── */
function PartnerViewTab() {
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
        <KpiCard icon={<Activity className="w-4 h-4" />} label="Active this week" value={`${activeThisWeek} (${engagementRate}%)`} color={engagementRate >= 70 ? 'text-success' : engagementRate >= 40 ? 'text-amber-600' : 'text-destructive'} />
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
            <Card key={client.id} className={client.isAtRisk ? 'border-amber-200 dark:border-amber-900' : ''}>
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
function PilotTab({ toast }: { toast: ToastFn }) {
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
function PinResetRequestsCard({
  toast,
  onReset,
  profiles,
}: {
  toast: ToastFn;
  onReset: (userId: string, phone: string | null) => void;
  profiles: Tables<'profiles'>[];
}) {
  const qc = useQueryClient();
  const { data: requests = [] } = useQuery({
    queryKey: ['pin-reset-requests'],
    queryFn: listPinResetRequests,
    refetchInterval: 60_000,
  });

  const pending = requests.filter((r) => r.status === 'pending');

  const handleHandled = async (id: string) => {
    try {
      await markPinResetHandled(id);
      qc.invalidateQueries({ queryKey: ['pin-reset-requests'] });
    } catch (err: unknown) {
      toast({ title: errorMessage(err), variant: 'destructive' });
    }
  };

  const matchProfile = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    return profiles.find((p) => (p.phone || '').replace(/\D/g, '').endsWith(digits.slice(-8)));
  };

  return (
    <Card className={pending.length > 0 ? 'border-primary/50' : undefined}>
      <CardContent className="pt-4 space-y-2">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <KeyRound className="w-4 h-4" /> {t('pinResetRequests')}
          {pending.length > 0 && (
            <span className="text-xs bg-primary text-primary-foreground rounded-full px-2 py-0.5">
              {pending.length}
            </span>
          )}
        </h3>

        {requests.length === 0 && (
          <p className="text-xs text-muted-foreground">{t('noPinResetRequests')}</p>
        )}

        {requests.slice(0, 10).map((r) => {
          const prof = matchProfile(r.phone);
          return (
            <div key={r.id} className="border rounded-lg p-3 flex flex-wrap items-center gap-2 justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {r.name} · {r.phone}
                  {r.status !== 'pending' && (
                    <span className="ml-2 text-xs text-success">{t('handled')}</span>
                  )}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {new Date(r.created_at).toLocaleString()}
                  {!prof && ' · no matching account'}
                </p>
              </div>
              <div className="flex gap-1">
                {prof && (
                  <Button size="sm" variant="outline" className="h-7 gap-1" onClick={() => onReset(prof.id, prof.phone)}>
                    <KeyRound className="w-3 h-3" /> {t('resetPin')}
                  </Button>
                )}
                {r.status === 'pending' && (
                  <Button size="sm" variant="ghost" className="h-7" onClick={() => handleHandled(r.id)}>
                    {t('markHandled')}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function UsersTab({ queryClient, toast, isSuperAdmin }: { queryClient: QueryClient; toast: ToastFn; isSuperAdmin: boolean }) {
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [adding, setAdding] = useState(false);
  const [pinDialog, setPinDialog] = useState<{ pin: string; phone: string | null; title: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState<{ userId: string; phone: string | null } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ userId: string; name: string | null; phone: string | null } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [rotating, setRotating] = useState(false);


  const { data: profiles = [] } = useQuery({ queryKey: ['admin-profiles'], queryFn: getAllProfiles });

  const handleAddUser = async () => {
    if (!newName.trim() || !newPhone.trim()) return;
    setAdding(true);
    try {
      const phone = newPhone.trim();
      const { pin } = await adminCreateUser(newName.trim(), phone);
      setNewName(''); setNewPhone('');
      queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      setPinDialog({ pin, phone, title: t('userCreatedPin') });
    } catch (err: unknown) {
      toast({ title: errorMessage(err), variant: 'destructive' });
    } finally {
      setAdding(false);
    }
  };

  const doResetPin = async () => {
    if (!confirmReset) return;
    const { userId, phone } = confirmReset;
    setConfirmReset(null);
    try {
      const { pin } = await adminResetPin(userId);
      queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      setPinDialog({ pin, phone, title: t('pinResetTo') });
    } catch (err: unknown) {
      toast({ title: errorMessage(err), variant: 'destructive' });
    }
  };

  const doRotateLegacyPasswords = async () => {
    setConfirmRotate(false);
    setRotating(true);
    try {
      const { rotated, failed } = await adminRotateLegacyPasswords();
      toast({
        title: `Rotated ${rotated} legacy password${rotated === 1 ? '' : 's'}${failed ? ` — ${failed} failed` : ''}`,
        duration: 4000,
      });
    } catch (err: unknown) {
      toast({ title: errorMessage(err) || 'Rotation failed', variant: 'destructive' });
    } finally {
      setRotating(false);
    }
  };


  return (
    <div className="space-y-4">
      <PinResetRequestsCard
        toast={toast}
        onReset={(userId, phone) => setConfirmReset({ userId, phone })}
        profiles={profiles}
      />

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><UserPlus className="w-4 h-4" /> {t('addUser')}</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input placeholder={t('name')} value={newName} onChange={e => setNewName(e.target.value)} className="h-10" />
            <Input placeholder={t('phone')} type="tel" value={newPhone} onChange={e => setNewPhone(e.target.value)} className="h-10" />
            <Button onClick={handleAddUser} disabled={adding} className="h-10 whitespace-nowrap">{adding ? '...' : t('addUser')}</Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">A 4-digit PIN will be generated. You can send it via WhatsApp.</p>
        </CardContent>
      </Card>

      {isSuperAdmin && (
        <Card className="border-amber-200 dark:border-amber-900">
          <CardContent className="pt-4">
            <h3 className="text-sm font-semibold mb-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Rotate legacy passwords
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              One-off cleanup for women's accounts created before server-side PIN checking: replaces
              their old, guessable internal password with a random one. Safe to run more than once.
              Partner, staff and admin logins are never touched, and no app data changes. Each
              affected woman still needs a "reset PIN" from you before she can log in again.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setConfirmRotate(true)}
              disabled={rotating}
              className="gap-1 border-amber-300 text-amber-900 hover:bg-amber-50 dark:text-amber-200 dark:hover:bg-amber-950"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> {rotating ? 'Rotating...' : 'Rotate legacy passwords'}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-4 p-0 sm:p-4">
          <h3 className="text-sm font-semibold mb-3 px-4 sm:px-0">{t('totalUsers')}: {profiles.length}</h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('name')}</TableHead>
                  <TableHead>{t('phone')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('date')}</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((p) => {
                  const pending = p.must_change_pin;
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name || '—'}</TableCell>
                      <TableCell>{p.phone || '—'}</TableCell>
                      <TableCell>
                        {pending ? (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                            {t('pinPending')}
                          </span>
                        ) : (
                          <span className="text-xs bg-success/10 text-success px-2 py-0.5 rounded-full">
                            {t('active')}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{new Date(p.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          <Button size="sm" variant="outline" onClick={() => setConfirmReset({ userId: p.id, phone: p.phone })} className="gap-1 h-7">
                            <KeyRound className="w-3 h-3" /> {t('resetPin')}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setConfirmDelete({ userId: p.id, name: p.name, phone: p.phone })} className="gap-1 h-7 text-destructive hover:text-destructive">
                            <Trash2 className="w-3 h-3" /> Delete
                          </Button>
                        </div>

                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <SendPinDialog
        open={!!pinDialog}
        onOpenChange={(o) => !o && setPinDialog(null)}
        pin={pinDialog?.pin ?? null}
        phone={pinDialog?.phone ?? null}
        title={pinDialog?.title ?? ''}
      />

      <AlertDialog open={confirmRotate} onOpenChange={(o) => !o && !rotating && setConfirmRotate(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rotate legacy passwords?</AlertDialogTitle>
            <AlertDialogDescription>
              This scrambles the old internal password on every account that predates PIN
              hashing, so it can no longer be used to sign in. Those accounts will need a "reset
              PIN" afterward — same flow as always. This does not touch any profile or transaction
              data, and is safe to run more than once.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rotating}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={rotating} onClick={doRotateLegacyPasswords}>
              {rotating ? 'Rotating...' : 'Rotate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmReset} onOpenChange={(o) => !o && setConfirmReset(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('resetPin')}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirmResetPin')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={doResetPin}>{t('resetPin')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && !deleting && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDelete?.name || confirmDelete?.phone || 'This user'} will lose access immediately and all their profile data will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={async (e) => {
                e.preventDefault();
                if (!confirmDelete) return;
                setDeleting(true);
                try {
                  await adminDeleteUser(confirmDelete.userId);
                  queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
                  toast({ title: 'User deleted' });
                  setConfirmDelete(null);
                } catch (err: unknown) {
                  toast({ title: errorMessage(err) || 'Delete failed', variant: 'destructive' });
                } finally {
                  setDeleting(false);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? '...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>

  );
}

function CategoriesTab({ queryClient, toast, isSuperAdmin }: { queryClient: QueryClient; toast: ToastFn; isSuperAdmin: boolean }) {
  const [catType, setCatType] = useState<string>('business_type');
  const [newId, setNewId] = useState('');
  const [newIcon, setNewIcon] = useState('');
  const [newLabel, setNewLabel] = useState('');

  const { data: categories = [] } = useQuery({ queryKey: ['admin-categories'], queryFn: getCustomCategories });

  const filtered = categories.filter(c => c.type === catType);

  const handleAdd = async () => {
    if (!newId || !newLabel) return;
    await addCustomCategory({
      type: catType,
      category_id: newId.trim(),
      icon: newIcon || '➕',
      label_key: newLabel.trim(),
      sort_order: filtered.length,
    });
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    setNewId(''); setNewIcon(''); setNewLabel('');
    toast({ title: 'Category added!', duration: 2000 });
  };

  const handleDelete = async (id: string) => {
    await deleteCustomCategory(id);
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    toast({ title: t('deleted'), duration: 2000 });
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {['business_type', 'income', 'expense', 'work_location'].map(ct => (
          <Button key={ct} variant={catType === ct ? 'default' : 'outline'} size="sm" onClick={() => setCatType(ct)}>
            {ct.replace('_', ' ')}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><Plus className="w-4 h-4" /> {t('addCategory')}</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input placeholder="ID (e.g. crafts)" value={newId} onChange={e => setNewId(e.target.value)} className="h-10" />
            <Input placeholder="Icon (emoji)" value={newIcon} onChange={e => setNewIcon(e.target.value)} className="h-10 w-20" />
            <Input placeholder="Display label (e.g. Crafts)" value={newLabel} onChange={e => setNewLabel(e.target.value)} className="h-10" />
            <Button onClick={handleAdd} className="h-10">{t('addCategory')}</Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {filtered.map(c => (
          <Card key={c.id}>
            <CardContent className="py-3 px-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{c.icon}</span>
                <div>
                  <p className="font-medium text-sm">{c.label_key}</p>
                  <p className="text-xs text-muted-foreground">{c.category_id}</p>
                </div>
              </div>
              {isSuperAdmin && (
                <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)} className="text-destructive hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No custom categories yet</p>}
      </div>
    </div>
  );
}

function StatsTab() {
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

function ContentTab() {
  const { data: lessonProgress = [] } = useQuery({ queryKey: ['admin-lesson-progress'], queryFn: getAllLessonProgress });

  const lessonStats = lessonProgress.reduce((acc, lp) => {
    if (!acc[lp.lesson_id]) acc[lp.lesson_id] = { completed: 0, total: 0, totalScore: 0 };
    acc[lp.lesson_id].total++;
    if (lp.completed) acc[lp.lesson_id].completed++;
    acc[lp.lesson_id].totalScore += lp.quiz_score || 0;
    return acc;
  }, {} as Record<string, { completed: number; total: number; totalScore: number }>);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Lesson Completion Stats</h3>
          {Object.keys(lessonStats).length === 0 ? (
            <p className="text-sm text-muted-foreground">No lesson data yet</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(lessonStats).map(([lessonId, stats]) => (
                <div key={lessonId} className="flex justify-between items-center">
                  <span className="text-sm font-medium">Lesson {lessonId}</span>
                  <div className="text-xs text-muted-foreground">
                    {stats.completed}/{stats.total} completed · Avg score: {stats.total > 0 ? Math.round(stats.totalScore / stats.total) : 0}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsTab({ toast }: { toast: ToastFn }) {
  const [adminWa, setAdminWa] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      getSetting(SETTING_ADMIN_WHATSAPP).catch(() => null),
      getSetting(SETTING_ADMIN_NOTIFY_EMAIL).catch(() => null),
    ]).then(([wa, em]) => {
      setAdminWa(wa ?? '');
      setAdminEmail(em ?? '');
      setLoaded(true);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setSetting(SETTING_ADMIN_WHATSAPP, adminWa.trim());
      await setSetting(SETTING_ADMIN_NOTIFY_EMAIL, adminEmail.trim());
      toast({ title: t('settingsSaved'), duration: 2000 });
    } catch (err: unknown) {
      toast({ title: errorMessage(err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4 space-y-3">
          <h3 className="text-sm font-semibold">{t('appSettings')}</h3>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">{t('adminWhatsappSetting')}</label>
            <Input
              type="tel"
              placeholder="+228..."
              value={adminWa}
              onChange={e => setAdminWa(e.target.value)}
            />
            <p className="text-xs text-muted-foreground mt-1">{t('adminWhatsappHelp')}</p>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Notify email</label>
            <Input
              type="email"
              placeholder="admin@example.com"
              value={adminEmail}
              onChange={e => setAdminEmail(e.target.value)}
            />
          </div>
          <Button onClick={handleSave} disabled={saving || !loaded} className="w-full h-12">
            {saving ? '...' : t('saveSettings')}
          </Button>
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
