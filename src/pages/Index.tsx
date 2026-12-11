import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Mic,
  ChevronRight,
  GraduationCap,
  ArrowUpCircle,
  ArrowDownCircle,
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
import { readShopName } from '@/lib/shopName';
import { useAvatar } from '@/hooks/useAvatar';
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
  const avatar = useAvatar(user?.id);
  const shop = readShopName(user?.id, profile);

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
    <div className="pb-[calc(6rem+env(safe-area-inset-bottom))] px-4 pt-2 max-w-lg mx-auto">

      {/* ── 1. Hero: greeting + today ── */}
      <section className="nuse-hero rounded-3xl p-5 mb-4 shadow-lg relative overflow-hidden">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/you')} aria-label={t('profileTitle')} className="w-14 h-14 rounded-full ring-2 ring-white/70 overflow-hidden shrink-0 bg-white/20 flex items-center justify-center text-xl font-black">
            {avatar.url ? <img src={avatar.url} alt="" className="w-full h-full object-cover" /> : (profile?.name || '?').slice(0, 1).toUpperCase()}
          </button>
          <div className="min-w-0">
            <h1 className="text-xl min-[380px]:text-2xl font-extrabold leading-tight break-words">
              {t('hello')}, <span className="whitespace-nowrap">{profile?.name?.trim().split(/\s+/)[0] || t('friend')} 👋</span>
            </h1>
            {shop && <p className="text-sm font-bold mt-0.5 break-words">🏪 {shop}</p>}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p className="text-sm opacity-80 capitalize">{todayStr}</p>
          {streak > 0 && <StreakChip days={streak} className="bg-white/20 text-white" />}
        </div>

        <div className="mt-5 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider opacity-80">{t('balanceToday')}</p>
            <p className="text-4xl font-black leading-none mt-1 break-words">
              {hasActivityToday ? balance.toLocaleString(locale) : '—'}
              <span className="text-base font-bold opacity-80 ml-1">CFA</span>
            </p>
          </div>
          <SpeakButton textKey="balanceToday" className="w-9 h-9 shrink-0 bg-white/15 hover:bg-white/30" />
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4">
          <HeroChip icon={<ArrowUpCircle className="w-4 h-4" />} label={t('moneyInToday')} value={moneyIn} hasData={hasActivityToday} tone="in" locale={locale} />
          <HeroChip icon={<ArrowDownCircle className="w-4 h-4" />} label={t('moneyOutToday')} value={moneyOut} hasData={hasActivityToday} tone="out" locale={locale} />
        </div>
      </section>

      <WelcomeBackDialog
        transactions={transactions}
        lessonProgress={lessonProgress}
        ready={txReady && lpReady}
      />

      {/* ── 2. Primary CTA ── */}
      <div className="relative mb-6">
        <Button
          onClick={() => navigate('/record')}
          className="nuse-cta w-full h-16 text-lg font-extrabold gap-3 rounded-2xl hover:opacity-95"
          size="lg"
        >
          <span className="nuse-pulse w-9 h-9 rounded-full bg-white/20 flex items-center justify-center"><Mic className="w-5 h-5" /></span>
          {t('recordActivity')}
        </Button>
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <SpeakButton textKey="recordActivity" className="bg-white/20 hover:bg-white/40" />
        </div>
      </div>

      <RemindersCard />

      <DayCloseCard moneyIn={moneyIn} moneyOut={moneyOut} hasActivityToday={hasActivityToday} />

      <button
        onClick={() => navigate('/debts')}
        className="nuse-tile tile-coral"
      >
        <span className="nuse-tile-icon">🤝</span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-base">{t('debtsTitle')}</span>
          <span className="block text-xs text-muted-foreground">{t('debtsHomeSub')}</span>
        </span>
        <span className="text-xl text-muted-foreground">›</span>
      </button>

      {navMods.stock && (
        <button
          onClick={() => navigate('/stock')}
          className="nuse-tile tile-teal"
        >
          <span className="nuse-tile-icon">📦</span>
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
        className="nuse-tile tile-rose"
      >
        <span className="nuse-tile-icon"><Target className="w-6 h-6" /></span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-base">{t('healthHomeCard')}</span>
          <span className="block text-xs text-muted-foreground">{t('healthHomeCardSub')}</span>
        </span>
        <span className="text-xl text-muted-foreground">›</span>
      </button>

      <button
        onClick={() => navigate('/loans')}
        className="nuse-tile tile-gold mb-6"
      >
        <span className="nuse-tile-icon">📒</span>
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

/* ── Hero chip (money in / out today) ── */
function HeroChip({ icon, label, value, hasData, tone, locale }: {
  icon: React.ReactNode; label: string; value: number; hasData: boolean; tone: 'in' | 'out'; locale: string;
}) {
  return (
    <div className="rounded-2xl bg-white/15 backdrop-blur-sm px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold opacity-90 leading-tight">
        <span className={tone === 'in' ? 'text-emerald-300' : 'text-amber-200'}>{icon}</span>{label}
      </p>
      <p className="text-lg font-extrabold leading-tight mt-0.5 break-words">
        {hasData ? value.toLocaleString(locale) : '—'}
      </p>
    </div>
  );
}
