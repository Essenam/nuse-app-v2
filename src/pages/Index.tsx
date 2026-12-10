import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Mic,
  ChevronRight,
  GraduationCap,
  ArrowUpCircle,
  ArrowDownCircle,
  Scale,
  Target,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getTransactionOverview, getLessonProgress, isPendingTx } from '@/lib/api';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useQuery } from '@tanstack/react-query';
import { computeStreak } from '@/lib/gamification';
import { StreakChip } from '@/components/StreakChip';
import { AchievementsCard } from '@/components/AchievementsCard';
import { WelcomeBackDialog } from '@/components/WelcomeBackDialog';
import { SpeakButton } from '@/components/SpeakButton';
import RemindersCard from '@/components/RemindersCard';
import DayCloseCard from '@/components/DayCloseCard';
import { useNavModules } from '@/lib/navPrefs';
import { welcomeOnce } from '@/lib/talkBack';
import { useEffect } from 'react';

const LESSONS = [
  { id: '1', titleKey: 'lesson1Title', descKey: 'lesson1Desc' },
  { id: '2', titleKey: 'lesson2Title', descKey: 'lesson2Desc' },
  { id: '3', titleKey: 'lesson3Title', descKey: 'lesson3Desc' },
  { id: '4', titleKey: 'lesson4Title', descKey: 'lesson4Desc' },
  { id: '5', titleKey: 'lesson5Title', descKey: 'lesson5Desc' },
  { id: '6', titleKey: 'lesson6Title', descKey: 'lesson6Desc' },
];

export default function Index() {
  const { language } = useLanguage();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const navMods = useNavModules();

  const { data: transactions = [], isSuccess: txReady } = useQuery({
    queryKey: ['transactions', user?.id, 'overview'],
    queryFn: () => getTransactionOverview(user!.id),
    enabled: !!user,
  });

  const { data: lessonProgress = [], isSuccess: lpReady } = useQuery({
    queryKey: ['lessonProgress', user?.id],
    queryFn: () => getLessonProgress(user!.id),
    enabled: !!user,
  });

  const today = new Date().toISOString().slice(0, 10);
  const confirmedTxs = transactions.filter(tx => !isPendingTx(tx));

  const { current: streak } = computeStreak(confirmedTxs);

  // Next uncompleted lesson to recommend
  const completedIds = new Set(lessonProgress.filter(p => p.completed).map(p => p.lesson_id));
  const nextLesson = LESSONS.find(l => !completedIds.has(l.id)) ?? null;
  const todayTxs = confirmedTxs.filter(tx => tx.date === today);
  const moneyIn  = todayTxs.filter(tx => tx.type === 'income').reduce((s, tx) => s + Number(tx.amount), 0);
  const moneyOut = todayTxs.filter(tx => tx.type === 'expense').reduce((s, tx) => s + Number(tx.amount), 0);
  const balance  = moneyIn - moneyOut;
  const hasActivityToday = todayTxs.length > 0;
  const hasAnyActivity   = confirmedTxs.length > 0;

  useEffect(() => {
    if (txReady) welcomeOnce(user?.id, profile?.name ?? undefined, moneyIn, hasActivityToday);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txReady, user?.id]);

  const locale = language === 'fr' ? 'fr-FR' : 'en-US';
  const todayStr = new Date().toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-5 max-w-lg mx-auto">

      {/* ── 1. Greeting ── */}
      <div className="flex items-start justify-between gap-3 mb-6">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight break-words">
            {t('hello')}, {profile?.name || t('friend')} 👋
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{todayStr}</p>
        </div>
        {streak > 0 && <StreakChip days={streak} />}
      </div>

      <WelcomeBackDialog
        transactions={transactions}
        lessonProgress={lessonProgress}
        ready={txReady && lpReady}
      />

      {/* ── 2. Today's Snapshot ── */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <SnapshotCard
          icon={<ArrowUpCircle className="w-5 h-5" />}
          iconBg="bg-success/10"
          iconColor="text-success"
          label={t('moneyInToday')}
          labelKey="moneyInToday"
          value={moneyIn}
          valueColor="text-success"
          hasData={hasActivityToday}
        />
        <SnapshotCard
          icon={<ArrowDownCircle className="w-5 h-5" />}
          iconBg="bg-destructive/10"
          iconColor="text-destructive"
          label={t('moneyOutToday')}
          labelKey="moneyOutToday"
          value={moneyOut}
          valueColor="text-destructive"
          hasData={hasActivityToday}
        />
        <SnapshotCard
          icon={<Scale className="w-5 h-5" />}
          iconBg="bg-primary/10"
          iconColor="text-primary"
          label={t('balanceToday')}
          labelKey="balanceToday"
          value={balance}
          valueColor={balance >= 0 ? 'text-primary' : 'text-destructive'}
          hasData={hasActivityToday}
        />
      </div>

      {/* ── 3. Primary CTA ── */}
      <div className="relative mb-6">
        <Button
          onClick={() => navigate('/record')}
          className="w-full h-14 text-lg font-bold gap-3 rounded-2xl shadow-md"
          size="lg"
        >
          <Mic className="w-5 h-5" />
          {t('recordActivity')}
        </Button>
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <SpeakButton textKey="recordActivity" className="bg-primary-foreground/20 hover:bg-primary-foreground/40" />
        </div>
      </div>

      <RemindersCard />

      <DayCloseCard moneyIn={moneyIn} moneyOut={moneyOut} hasActivityToday={hasActivityToday} />

      <button
        onClick={() => navigate('/debts')}
        className="w-full mb-6 rounded-2xl border-2 border-primary/25 bg-primary/5 p-4 flex items-center gap-3 text-left active:scale-[0.99] transition"
      >
        <span className="text-3xl">🤝</span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-base">{t('debtsTitle')}</span>
          <span className="block text-xs text-muted-foreground">{t('debtsHomeSub')}</span>
        </span>
        <span className="text-xl text-muted-foreground">›</span>
      </button>

      {navMods.stock && (
        <button
          onClick={() => navigate('/stock')}
          className="w-full mb-6 rounded-2xl border-2 border-primary/25 bg-primary/5 p-4 flex items-center gap-3 text-left active:scale-[0.99] transition"
        >
          <span className="text-3xl">📦</span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-base">{t('stockTitle')}</span>
            <span className="block text-xs text-muted-foreground">{t('stockHomeSub')}</span>
          </span>
          <span className="text-xl text-muted-foreground">›</span>
        </button>
      )}

      {/* ── Health & Savings ── */}
      <button
        onClick={() => navigate('/health')}
        className="w-full mb-6 rounded-2xl border-2 border-secondary/30 bg-secondary/5 p-4 flex items-center gap-3 text-left active:scale-[0.99] transition"
      >
        <span className="w-10 h-10 rounded-full bg-secondary/15 text-secondary flex items-center justify-center"><Target className="w-6 h-6" /></span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-base">{t('healthHomeCard')}</span>
          <span className="block text-xs text-muted-foreground">{t('healthHomeCardSub')}</span>
        </span>
        <span className="text-xl text-muted-foreground">›</span>
      </button>

      <button
        onClick={() => navigate('/loans')}
        className="w-full -mt-3 mb-6 rounded-2xl border-2 border-primary/25 bg-primary/5 p-4 flex items-center gap-3 text-left active:scale-[0.99] transition"
      >
        <span className="text-3xl">📒</span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-base">{t('loansTitle')}</span>
          <span className="block text-xs text-muted-foreground">{t('loansHaveOne')} · {t('loansLooking')}</span>
        </span>
        <span className="text-xl text-muted-foreground">›</span>
      </button>

      {/* ── Empty state ── */}
      {!hasAnyActivity && (
        <Card className="mb-6 border border-dashed border-primary/25 bg-primary/[0.03]">
          <CardContent className="py-8 text-center">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Mic className="w-6 h-6 text-primary" />
            </div>
            <p className="font-semibold text-sm text-foreground">{t('emptyStateTitle')}</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-[200px] mx-auto">{t('emptyStateDesc')}</p>
          </CardContent>
        </Card>
      )}

      {/* ── 4. Lesson of the Day ── */}
      {nextLesson && (
        <Card
          className="mb-4 cursor-pointer hover:shadow-md transition-shadow overflow-hidden"
          onClick={() => navigate('/learn')}
        >
          <CardContent className="p-0">
            <div className="flex items-center gap-4 p-4">
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <GraduationCap className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-primary uppercase tracking-wider mb-0.5">
                  {t('lessonOfTheDay')}
                </p>
                <p className="font-semibold text-sm text-foreground leading-snug">
                  {t(nextLesson.titleKey)}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{t(nextLesson.descKey)}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── 5. Achievements ── */}
      {hasAnyActivity && (
        <AchievementsCard transactions={transactions} lessonProgress={lessonProgress} />
      )}

    </div>
  );
}

/* ── Snapshot Card ── */
function SnapshotCard({
  icon,
  iconBg,
  iconColor,
  label,
  labelKey,
  value,
  valueColor,
  hasData,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  label: string;
  labelKey: string;
  value: number;
  valueColor: string;
  hasData: boolean;
}) {
  return (
    <Card className="overflow-hidden last:col-span-2">
      <CardContent className="p-3.5">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center shrink-0 ${iconColor}`}>
            {icon}
          </div>
          <SpeakButton textKey={labelKey} className="w-8 h-8 shrink-0 bg-transparent hover:bg-primary/10" />
        </div>
        <p className="min-h-7 text-xs text-muted-foreground leading-tight font-medium">{label}</p>
        {hasData ? (
          <>
            <p className={`text-lg font-bold leading-tight break-words ${valueColor}`}>
              {value.toLocaleString()}
            </p>
            <p className="text-[10px] text-muted-foreground">CFA</p>
          </>
        ) : (
          <p className="text-sm font-bold text-muted-foreground/40">—</p>
        )}
      </CardContent>
    </Card>
  );
}
