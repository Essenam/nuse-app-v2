import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Lock, BookOpen, PenSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { t } from '@/lib/i18n';

export default function EligibilityProgress({ daysTracked }: { daysTracked: number }) {
  const navigate = useNavigate();
  const pct = Math.min(100, (daysTracked / 90) * 100);
  return (
    <Card>
      <CardContent className="pt-6 space-y-4 text-center">
        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7 text-primary" />
        </div>
        <div>
          <h2 className="font-bold text-lg">{t('loanNotReadyTitle')}</h2>
          <p className="text-sm text-muted-foreground mt-1">{t('loanNotReadyBody')}</p>
        </div>

        <div className="text-left bg-muted/40 rounded-lg p-3">
          <div className="flex justify-between text-sm mb-1">
            <span>{t('daysTracked')}</span>
            <span className="font-semibold">{daysTracked} / 90</span>
          </div>
          <Progress value={pct} className="h-2" />
        </div>

        <ul className="text-sm text-muted-foreground space-y-1 text-left">
          <li>✓ {t('loanUnlock1')}</li>
          <li>✓ {t('loanUnlock2')}</li>
          <li>✓ {t('loanUnlock3')}</li>
        </ul>

        <div className="flex flex-col gap-2 pt-2">
          <Button onClick={() => navigate('/record')} className="gap-2">
            <PenSquare className="w-4 h-4" /> {t('continueTracking')}
          </Button>
          <Button variant="outline" onClick={() => navigate('/learn')} className="gap-2">
            <BookOpen className="w-4 h-4" /> {t('learnAboutLoans')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
