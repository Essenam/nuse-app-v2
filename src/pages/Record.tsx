import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { CalendarDays } from 'lucide-react';
import { getTransactionOverview, getTransactionPage, isPendingTx, stripPendingPrefix, resolvePendingTx } from '@/lib/api';

import { StreakChip } from '@/components/StreakChip';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { ArrowUpCircle } from 'lucide-react';
import { computeStreak } from '@/lib/gamification';
import { useAuth } from '@/hooks/useAuth';

import { getCategoriesFor, addUserCategory } from '@/lib/userCategories';
import { t, catLabel, getLanguage } from '@/lib/i18n';

import { useToast } from '@/hooks/use-toast';

import { ACTIVITIES, type ActivityId, type ActivityDef, type TxType } from '@/components/record/activities';
import { AddCategoryDialog } from '@/components/record/EntryControls';
import EntrySheet from '@/components/record/EntrySheet';
import ActivityCard from '@/components/record/ActivityCard';
/* -------------------------------------------------------------------------- */
/*  Main page                                                                  */
/* -------------------------------------------------------------------------- */

export default function Record() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [openActivity, setOpenActivity] = useState<ActivityId | null>(null);
  const [addOpenIncome, setAddOpenIncome] = useState(false);
  const [addOpenExpense, setAddOpenExpense] = useState(false);
  const [catVersion, setCatVersion] = useState(0);

  const incomeCats = useMemo(
    () => getCategoriesFor('income', user?.id, profile?.business_types),
    [user?.id, profile?.business_types, catVersion],
  );
  const expenseCats = useMemo(
    () => getCategoriesFor('expense', user?.id, profile?.business_types),
    [user?.id, profile?.business_types, catVersion],
  );

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', user?.id, 'overview'],
    queryFn: () => user ? getTransactionOverview(user.id) : Promise.resolve([]),
    enabled: !!user,
  });

  const todays = transactions.filter((tx) => tx.date === date);
  const { data: recentTransactions = [] } = useQuery({
    queryKey: ['transactions', user?.id, 'recent'],
    queryFn: () => user ? getTransactionPage(user.id, 0, 5) : Promise.resolve([]),
    enabled: !!user,
  });
  // Confirmed = not pending (pending entries are tracked separately, not in totals)
  const confirmedTxs = transactions.filter((tx) => !isPendingTx(tx));
  const confirmedTodays = todays.filter((tx) => !isPendingTx(tx));
  const pendingTxs = transactions.filter((tx) => isPendingTx(tx));
  const hasAnyActivity = confirmedTxs.length > 0;
  const { current: streak } = computeStreak(confirmedTxs);

  // Week chart data — confirmed transactions only
  const days = [t('dayMon'), t('dayTue'), t('dayWed'), t('dayThu'), t('dayFri'), t('daySat'), t('daySun')];
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const weekData = days.map((name, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const ds = d.toISOString().slice(0, 10);
    const dayTxs = confirmedTxs.filter((tx) => tx.date === ds);
    return {
      name,
      income:   dayTxs.filter((tx) => tx.type === 'income').reduce((s: number, tx) => s + Number(tx.amount), 0),
      expenses: dayTxs.filter((tx) => tx.type === 'expense').reduce((s: number, tx) => s + Number(tx.amount), 0),
    };
  });

  // Per-activity totals for today — confirmed only
  const totals: Record<ActivityId, number> = {
    sale: confirmedTodays
      .filter((tx) => tx.type === 'income')
      .reduce((s: number, tx) => s + Number(tx.amount), 0),
    business_expense: confirmedTodays
      .filter(
        (tx) =>
          tx.type === 'expense' &&
          tx.category !== 'home_withdrawal' &&
          tx.category !== 'savings',
      )
      .reduce((s: number, tx) => s + Number(tx.amount), 0),
    home_withdrawal: confirmedTodays
      .filter((tx) => tx.category === 'home_withdrawal')
      .reduce((s: number, tx) => s + Number(tx.amount), 0),
    savings: confirmedTodays
      .filter((tx) => tx.category === 'savings')
      .reduce((s: number, tx) => s + Number(tx.amount), 0),
  };

  const handleAddCategory = (type: TxType) => (icon: string, label: string) => {
    if (!user) return;
    addUserCategory(user.id, type, { icon, label });
    setCatVersion((v) => v + 1);
  };

  const activeActivity = ACTIVITIES.find((a) => a.id === openActivity) ?? null;
  const getCatsForActivity = (a: ActivityDef) =>
    a.txType === 'income' ? incomeCats : expenseCats;

  const dateLabel = (() => {
    if (date === today) return t('today');
    try {
      return new Date(date).toLocaleDateString(getLanguage() === 'en' ? 'en-US' : 'fr-FR', { day: 'numeric', month: 'short' });
    } catch {
      return date;
    }
  })();

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-2 max-w-lg mx-auto">

      {/* Greeting */}
      <div className="flex items-start justify-between gap-2 mb-5">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight break-words">
            {t('hello')}, {profile?.name?.trim().split(/\s+/)[0] || t('friend')} 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5 first-letter:uppercase">{dateLabel}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {streak > 0 && <StreakChip days={streak} />}
          {/* Date picker trigger */}
          <button
            onClick={() => setShowDatePicker((v) => !v)}
            aria-label={t('date')}
            className="inline-flex w-11 h-11 items-center justify-center rounded-full border border-border bg-card text-xs font-medium text-muted-foreground hover:bg-accent/50 transition-colors"
          >
            <CalendarDays className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      {showDatePicker && (
        <div className="mb-4 flex items-center gap-2">
          <Input
            type="date"
            value={date}
            onChange={(e) => { setDate(e.target.value); setShowDatePicker(false); }}
            className="h-10 max-w-[200px]"
          />
          <Button variant="ghost" size="sm" onClick={() => { setDate(today); setShowDatePicker(false); }}>
            {t('cancel')}
          </Button>
        </div>
      )}

      {/* 2×2 activity type grid */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {ACTIVITIES.map((a) => (
          <ActivityCard
            key={a.id}
            activity={a}
            todayTotal={totals[a.id]}
            onClick={() => setOpenActivity(a.id)}
          />
        ))}
      </div>

      {/* ── Pending items ── */}
      {pendingTxs.length > 0 && (
        <Card className="mb-4 border-warning bg-warning/10/50 ">
          <CardContent className="pt-4 pb-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-warning animate-pulse" />
              <h3 className="text-sm font-semibold text-warning ">
                {t('pendingSection')}
              </h3>
              <span className="ml-auto text-xs font-bold bg-warning/20 text-warning px-2 py-0.5 rounded-full">
                {pendingTxs.length}
              </span>
            </div>
            <div className="divide-y divide-amber-100 dark:divide-amber-900 -mx-1">
              {pendingTxs.map((tx) => {
                const isIncome = tx.type === 'income';
                const label = stripPendingPrefix(tx.description) || catLabel(tx.category || 'other');
                const actionLabel = isIncome ? t('markReceived') : t('markPaid');
                return (
                  <div key={tx.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 py-2.5 px-1">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm bg-warning/10 ">
                      {isIncome ? '⏳' : '🕐'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{label || catLabel(tx.category || 'other')}</p>
                      <p className="text-xs text-muted-foreground">
                        {Number(tx.amount).toLocaleString()} CFA · {tx.date}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="col-start-2 min-h-10 justify-self-start text-xs border-warning text-warning hover:bg-warning/10 whitespace-normal"
                      onClick={async () => {
                        await resolvePendingTx(tx.id, tx.description);
                        queryClient.invalidateQueries({ queryKey: ['transactions', user?.id] });
                        toast({ title: t('resolvedSuccess'), duration: 2000 });
                      }}
                    >
                      {actionLabel}
                    </Button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── This Week chart ── */}
      {hasAnyActivity && (
        <Card className="mb-4 mt-6">
          <CardContent className="pt-4 pb-2">
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">{t('weeklyOverview')}</h3>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={weekData} barGap={2}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis hide />
                <Tooltip
                  formatter={(val: number) => `${val.toLocaleString()} CFA`}
                  contentStyle={{ borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="income"   fill="hsl(var(--success))" radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar dataKey="expenses" fill="hsl(var(--secondary))"   radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* ── Recent transactions ── */}
      {hasAnyActivity && (
        <Card className="mb-4">
          <CardContent className="pt-4 pb-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-muted-foreground">{t('recentTransactions')}</h3>
              <button
                onClick={() => navigate('/history')}
                className="text-xs font-medium text-primary inline-flex items-center gap-0.5 min-h-[32px]"
              >
                {t('seeAll')} <ArrowUpCircle className="w-3 h-3 ml-0.5 rotate-90" />
              </button>
            </div>
            <div className="divide-y divide-border -mx-1">
              {recentTransactions.filter(tx => !isPendingTx(tx)).map((tx) => {
                const isIncome = tx.type === 'income';
                const emoji =
                  tx.category === 'home_withdrawal' ? '🏠'
                  : tx.category === 'savings' ? '🏦'
                  : isIncome ? '💰' : '💸';
                const desc = stripPendingPrefix(tx.description);
                const label = desc || catLabel(tx.category || 'other');
                return (
                  <button
                    key={tx.id}
                    onClick={() => navigate('/history')}
                    className="w-full flex items-center gap-3 py-2.5 px-1 hover:bg-accent/30 rounded transition-colors text-left"
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-base ${isIncome ? 'bg-success/10' : 'bg-destructive/10'}`}>
                      {emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{label}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(tx.date).toLocaleDateString()} · {catLabel(tx.category || 'other')}
                      </p>
                    </div>
                    <span className={`font-bold text-sm whitespace-nowrap ${isIncome ? 'text-success' : 'text-destructive'}`}>
                      {isIncome ? '+' : '−'}{Number(tx.amount).toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Entry sheet — only rendered when an activity is open */}
      {activeActivity && (
        <EntrySheet
          open={openActivity !== null}
          onClose={() => setOpenActivity(null)}
          activity={activeActivity}
          date={date}
          categories={getCatsForActivity(activeActivity)}
          onAddCategoryClick={() =>
            activeActivity.txType === 'income'
              ? setAddOpenIncome(true)
              : setAddOpenExpense(true)
          }
        />
      )}

      <AddCategoryDialog
        open={addOpenIncome}
        onOpenChange={setAddOpenIncome}
        onAdd={handleAddCategory('income')}
      />
      <AddCategoryDialog
        open={addOpenExpense}
        onOpenChange={setAddOpenExpense}
        onAdd={handleAddCategory('expense')}
      />
    </div>
  );
}
