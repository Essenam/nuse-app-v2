import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calculator, PenSquare, Sparkles, Lock, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { t } from '@/lib/i18n';
import CircularProgress from './CircularProgress';
import LockedLenderPreview from './LockedLenderPreview';
import { getLenders } from '@/lib/loansApi';
import { getSetting, SETTING_ADMIN_WHATSAPP } from '@/lib/appSettings';
import { openWhatsApp } from '@/lib/whatsapp';
import { useAuth } from '@/hooks/useAuth';
import type { NuseScoreResult } from '@/lib/nuseScore';
import { tierColor } from '@/lib/nuseScore';

export default function EligibilityProgress({ score }: { score: NuseScoreResult }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const daysTracked = score.daysTracked;
  const daysRemaining = Math.max(0, 90 - daysTracked);
  const pct = Math.min(100, (daysTracked / 90) * 100);

  const { data: lenders = [] } = useQuery({
    queryKey: ['lenders'],
    queryFn: getLenders,
  });

  const { data: adminWhatsApp } = useQuery({
    queryKey: ['admin-whatsapp'],
    queryFn: () => getSetting(SETTING_ADMIN_WHATSAPP),
  });

  const handleContactAdmin = () => {
    if (!adminWhatsApp) {
      toast.error(t('contactUnavailable'));
      return;
    }
    const userName = user?.user_metadata?.name || '';
    const msg = t('contactAdminMessage')
      .replace('{name}', userName)
      .replace('{days}', String(daysTracked));
    openWhatsApp(adminWhatsApp, msg);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* HERO — circular progress + preview score */}
      <Card className="overflow-hidden border-primary/20">
        <CardContent className="pt-6 pb-5 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-medium">
            <Sparkles className="w-3 h-3" />
            {t('loanReadinessHub')}
          </div>

          <div className="flex justify-center">
            <CircularProgress value={pct} size={180} strokeWidth={12}>
              <div className="text-center">
                <div className="text-4xl font-bold leading-none">{daysTracked}</div>
                <div className="text-[11px] text-muted-foreground mt-1">/ 90 {t('daysTracked').toLowerCase()}</div>
              </div>
            </CircularProgress>
          </div>

          <div>
            <p className="text-base font-semibold">
              {daysRemaining} {daysRemaining === 1 ? t('daysUntilUnlock_one') : t('daysUntilUnlock')}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{t('keepGrowing')}</p>
          </div>

          {/* Preview score strip */}
          <div className="bg-muted/40 rounded-lg p-3 flex items-center justify-between">
            <div className="text-left">
              <p className="text-[10px] uppercase text-muted-foreground tracking-wide">{t('previewScore')}</p>
              <p className="text-2xl font-bold text-primary leading-tight">{score.score}</p>
            </div>
            <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${tierColor(score.tier)}`}>
              {t('buildingTier')}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Daily action */}
      <Card className="bg-gradient-to-br from-primary/5 to-secondary/5 border-primary/20">
        <CardContent className="py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
            <PenSquare className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{t('trackTodayCta')}</p>
          </div>
          <Button size="sm" onClick={() => navigate('/record')}>
            {t('recordNow')}
          </Button>
        </CardContent>
      </Card>

      {/* Plan ahead — calculator */}
      <Card
        className="cursor-pointer hover:border-primary/40 transition-colors"
        onClick={() => navigate('/loans/calculator')}
      >
        <CardContent className="py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-secondary/15 flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5 text-secondary-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">{t('planAhead')}</p>
            <p className="text-xs text-muted-foreground line-clamp-2">{t('tryCalculator')}</p>
          </div>
        </CardContent>
      </Card>

      {/* What you'll unlock — locked lender previews */}
      {lenders.length > 0 && (
        <div>
          <h2 className="font-semibold text-sm mb-2 px-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
            {t('whatYouUnlock')} ({lenders.length})
          </h2>
          <div className="space-y-2">
            {lenders.slice(0, 4).map(l => (
              <LockedLenderPreview key={l.id} lender={l} daysRemaining={daysRemaining} />
            ))}
          </div>
        </div>
      )}

      {/* Learn about loans */}
      <div>
        <h2 className="font-semibold text-sm mb-2 px-1">{t('learnAboutLoans')}</h2>
        <div className="grid grid-cols-1 gap-2">
          <Card
            className="cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => navigate('/learn')}
          >
            <CardContent className="py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">{t('learnTitle1')}</p>
                <p className="text-xs text-muted-foreground line-clamp-1">{t('learnBody1')}</p>
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => navigate('/learn')}
          >
            <CardContent className="py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">{t('learnTitle2')}</p>
                <p className="text-xs text-muted-foreground line-clamp-1">{t('learnBody2')}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
