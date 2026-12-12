import { useNavigate } from 'react-router-dom';
import { ChevronRight, Target, Volume2, Crown, Store, Bell, Headphones } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getTransactionOverview, getLessonProgress, isPendingTx } from '@/lib/api';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useQuery } from '@tanstack/react-query';
import { computeStreak } from '@/lib/gamification';
import { AchievementsCard } from '@/components/AchievementsCard';
import { WelcomeBackDialog } from '@/components/WelcomeBackDialog';
import RemindersCard from '@/components/RemindersCard';
import DayCloseCard from '@/components/DayCloseCard';
import { useNavModules } from '@/lib/navPrefs';
import { welcomeOnce, say, stopTalking, spokenNumber } from '@/lib/talkBack';
import { listDebts, totalOwed } from '@/lib/debtsApi';
import { readShopName } from '@/lib/shopName';
import { useAvatar } from '@/hooks/useAvatar';
import { useEffect, useState } from 'react';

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

  const { data: debts = [], isSuccess: debtsReady } = useQuery({
    queryKey: ['debts', user?.id],
    queryFn: () => listDebts(user!.id),
    enabled: !!user,
  });
  const [voiceOn, setVoiceOn] = useState(false);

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

  const owed = totalOwed(debts);
  const firstName = profile?.name?.trim().split(/\s+/)[0] || t('friend');
  const fmt = (n: number) => n.toLocaleString(locale);
  const summary = t('homeVoiceSummary', {
    name: profile?.name?.trim() ? ` ${firstName}` : '',
    cash: spokenNumber(balance), in: spokenNumber(moneyIn), out: spokenNumber(moneyOut), owed: spokenNumber(owed),
  });
  const toggleVoice = () => {
    const on = !voiceOn;
    setVoiceOn(on);
    if (on) say(summary); else stopTalking();
  };

  return (
    <div className="relative pb-[calc(6.5rem+env(safe-area-inset-bottom))] px-5 pt-2 max-w-lg mx-auto flex flex-col gap-3">

      {/* ── Top row: voice + streak ── */}
      <div className="flex items-center justify-end gap-2">
        <button
          onClick={toggleVoice}
          aria-pressed={voiceOn}
          aria-label={t('homeVoiceOn')}
          className={`w-11 h-11 rounded-full flex items-center justify-center ${voiceOn ? 'bg-primary text-[#F6D77A] border-[2.5px] border-[#E8C66A]' : 'bg-white text-primary border-2 border-[#D9B8E3]'}`}
        >
          <Volume2 className="w-[22px] h-[22px]" strokeWidth={2.4} />
        </button>
        {streak > 0 && (
          <span className="flex items-center gap-1.5 rounded-full bg-primary text-[#F6D77A] pl-2 pr-3 py-1.5 text-sm font-black">
            <Crown className="w-[22px] h-[22px]" fill="#F6D77A" strokeWidth={0} />
            {streak === 1 ? t('homeStreakOne') : t('homeStreakDays', { n: streak })}
          </span>
        )}
      </div>

      {/* ── Gold-framed hero ── */}
      <section className="nuse-gold-frame">
        <div className="nuse-gold-card relative overflow-hidden p-5 flex flex-col gap-3">
          <Sparkle className="absolute right-[26px] top-[22px]" size={22} color="#F6D77A" />
          <Sparkle className="absolute right-[60px] top-[50px]" size={12} color="#FBE9B0" />
          <Sparkle className="absolute right-[18px] top-[64px]" size={9} color="#F6D77A" />
          <div className="flex items-center gap-3 pr-16">
            {avatar.url && (
              <img src={avatar.url} alt="" className="w-12 h-12 rounded-full object-cover ring-2 ring-[#F6D77A] shrink-0" />
            )}
            <div className="min-w-0">
              <button onClick={() => navigate('/you')} className="inline-flex items-center gap-1.5 text-[26px] font-black leading-tight text-white text-left break-words">
                {t('hello')}, {firstName} <span className="text-xl text-[#F6D77A]">›</span>
              </button>
              {shop && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-2xl border-[1.5px] border-[#F6D77A] text-[#F6D77A] px-2.5 py-1 text-sm font-extrabold break-words">
                  <Store className="w-4 h-4 shrink-0" strokeWidth={2.2} />{shop}
                </div>
              )}
            </div>
          </div>
          <div>
            <p className="text-[13px] font-extrabold text-[#E9D5F0]">{t('homeInCash')}</p>
            <p className="mt-0.5 text-[46px] font-black leading-none text-[#F6D77A] break-words">
              {hasActivityToday ? fmt(balance) : '—'} <span className="text-lg text-white">CFA</span>
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <HeroChip label={t('homeIn')} value={hasActivityToday ? fmt(moneyIn) : '—'} onClick={() => navigate('/history')} />
            <HeroChip label={t('homeOut')} value={hasActivityToday ? fmt(moneyOut) : '—'} onClick={() => navigate('/history')} />
            <HeroChip label={t('homeToReceive')} value={debtsReady ? fmt(owed) : '—'} onClick={() => navigate('/debts')} />
          </div>
        </div>
      </section>

      <WelcomeBackDialog
        transactions={transactions}
        lessonProgress={lessonProgress}
        ready={txReady && lpReady}
      />

      {/* ── Two big tiles: VENTES / DÉPENSES ── */}
      <div className="grid grid-cols-2 gap-3 h-[104px]">
        <button
          onClick={() => navigate('/record?open=sale')}
          className="rounded-3xl text-white flex flex-col items-center justify-center gap-2 bg-[linear-gradient(145deg,#1F8A5E_0%,#17694A_100%)] shadow-[0_12px_24px_-14px_rgba(23,105,74,0.9)] active:scale-[0.98] transition"
        >
          <svg width="58" height="58" viewBox="0 0 64 64" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 24h48l-5 30H13z" fill="rgba(255,255,255,0.15)" /><path d="M20 24l8-14M44 24l-8-14" /><path d="M32 32v14M25 39h14" /></svg>
          <span className="text-[21px] font-black">{t('homeSales')}</span>
        </button>
        <button
          onClick={() => navigate('/record?open=business_expense')}
          className="rounded-3xl flex flex-col items-center justify-center gap-2 bg-[#FBE3D6] border-2 border-[#F4C3A8] text-[#8A3A14] active:scale-[0.98] transition"
        >
          <svg width="58" height="58" viewBox="0 0 64 64" fill="none" stroke="#B4461A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="8" y="16" width="48" height="34" rx="6" fill="#FFFFFF" /><path d="M8 26h48" /><path d="M32 33v12M26 40l6 6 6-6" /></svg>
          <span className="text-xl font-black">{t('homeExpenses')}</span>
        </button>
      </div>

      {/* ── À ne pas manquer ── */}
      <section className="bg-white border-2 border-[#F1E1B4] rounded-[22px] p-3 flex flex-col gap-2">
        <p className="mx-1 text-[15px] font-black flex items-center gap-2">
          <Bell className="w-5 h-5 text-[#B4461A]" strokeWidth={2.2} />{t('homeDontMiss')}
        </p>
        {nextLesson ? (
          <button onClick={() => navigate('/learn')} className="flex items-center gap-2.5 rounded-2xl bg-[#F6EEF9] px-2.5 py-2 min-h-[52px] text-left">
            <span className="w-[38px] h-[38px] rounded-full bg-[#E9D5F0] text-[#8E2C99] flex items-center justify-center shrink-0"><Headphones className="w-[22px] h-[22px]" strokeWidth={2.2} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-black">{t('homeNextLesson', { title: t(nextLesson.titleKey) })}</span>
              <span className="block text-xs font-extrabold text-[#8E2C99]">{t('homeLessonListen')}</span>
            </span>
            <ChevronRight className="w-[18px] h-[18px] text-muted-foreground shrink-0" strokeWidth={2.6} />
          </button>
        ) : (
          <p className="mx-1 text-sm font-bold text-muted-foreground">{t('homeNothingToMiss')}</p>
        )}
      </section>

      <RemindersCard />

      <DayCloseCard moneyIn={moneyIn} moneyOut={moneyOut} hasActivityToday={hasActivityToday} />

      {/* ── Mes services: optional sections, toggled per phone (navPrefs) ── */}
      {(navMods.loans || navMods.savings) && (
        <div className="flex items-center justify-end gap-2.5">
          <span className="text-xs font-extrabold text-muted-foreground">{t('homeMyServices')}</span>
          {navMods.loans && (
            <button onClick={() => navigate('/loans')} aria-label={t('loansTitle')} className="w-11 h-11 rounded-full bg-[#F1E3F6] border-2 border-[#D9B8E3] flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 64 64" fill="none" strokeWidth="8" strokeLinecap="round" aria-hidden="true"><path d="M12 44a20 20 0 0 1 8-16" stroke="#C2531F" /><path d="M24 25a20 20 0 0 1 16 0" stroke="#E8C66A" /><path d="M44 28a20 20 0 0 1 8 16" stroke="#17694A" /></svg>
            </button>
          )}
          {navMods.savings && (
            <button onClick={() => navigate('/health')} aria-label={t('navSavings')} className="w-11 h-11 rounded-full bg-[#E3F3EA] border-2 border-[#A9D9BF] flex items-center justify-center">
              <Target className="w-6 h-6 text-[#17694A]" strokeWidth={2.2} />
            </button>
          )}
        </div>
      )}

      {/* ── Achievements ── */}
      {hasAnyActivity && (
        <AchievementsCard transactions={transactions} lessonProgress={lessonProgress} />
      )}

      {/* ── « Nuse vous parle » panel ── */}
      {voiceOn && (
        <div role="status" className="absolute left-3.5 right-3.5 top-14 z-10 bg-white border-[2.5px] border-[#E8C66A] rounded-[22px] p-3.5 shadow-[0_18px_40px_-12px_rgba(61,26,82,0.55)] flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <span className="w-[34px] h-[34px] rounded-full bg-primary text-[#F6D77A] flex items-center justify-center"><Volume2 className="w-[22px] h-[22px]" strokeWidth={2.4} /></span>
            <span className="flex-1 text-[15px] font-black">{t('homeVoiceTitle')}</span>
            <button onClick={toggleVoice} aria-label={t('homeVoiceClose')} className="w-9 h-9 rounded-full bg-[#F1E6EE] text-primary text-lg font-black">×</button>
          </div>
          <p className="m-0 text-[15px] font-extrabold leading-snug">« {summary} »</p>
          <button onClick={() => say(summary)} className="min-h-12 rounded-full bg-primary text-white text-[15px] font-black">{t('homeVoiceReplay')}</button>
        </div>
      )}
    </div>
  );
}

/* ── Hero chip (Entré / Sorti / À recevoir) ── */
function HeroChip({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-left rounded-[14px] bg-white/[0.12] px-2 py-2 min-w-0">
      <p className="text-[11px] font-extrabold text-[#E9D5F0] whitespace-nowrap">{label}</p>
      <p className="text-base font-black text-white truncate">{value}</p>
    </button>
  );
}

function Sparkle({ className, size, color }: { className?: string; size: number; color: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" />
    </svg>
  );
}
