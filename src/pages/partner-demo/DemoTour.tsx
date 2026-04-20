// Six-step guided tour. Pure client-side state, no overlay — uses the page itself as the canvas.
// Final CTA: "Book a partnership call" (mailto fallback).

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronRight, MapPin, PhoneCall } from 'lucide-react';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';

export default function DemoTour() {
  const { language } = useLanguage(); void language;
  const [step, setStep] = useState(0);

  const steps = [
    { title: t('pd_tour_step1_title'), body: t('pd_tour_step1_body') },
    { title: t('pd_tour_step2_title'), body: t('pd_tour_step2_body') },
    { title: t('pd_tour_step3_title'), body: t('pd_tour_step3_body') },
    { title: t('pd_tour_step4_title'), body: t('pd_tour_step4_body') },
    { title: t('pd_tour_step5_title'), body: t('pd_tour_step5_body') },
    { title: t('pd_tour_step6_title'), body: t('pd_tour_step6_body') },
  ];

  const isLast = step === steps.length - 1;
  const current = steps[step];

  return (
    <div className="space-y-4 max-w-xl mx-auto">
      <header className="flex items-center gap-2">
        <MapPin className="w-5 h-5 text-primary" />
        <h1 className="text-2xl font-bold">{t('pd_nav_tour')}</h1>
      </header>

      <div className="flex items-center gap-1.5">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-primary' : 'bg-muted'}`}
          />
        ))}
      </div>

      <Card>
        <CardContent className="pt-6 space-y-3 min-h-[180px]">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            {step + 1} / {steps.length}
          </p>
          <h2 className="text-xl font-bold">{current.title}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{current.body}</p>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setStep(0)} disabled={step === 0}>
          {t('pd_tour_skip')}
        </Button>
        {isLast ? (
          <a href="mailto:hello@nuse.app?subject=Partnership%20call">
            <Button className="gap-1.5">
              <PhoneCall className="w-4 h-4" /> {t('pd_tour_done')}
            </Button>
          </a>
        ) : (
          <Button onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))} className="gap-1.5">
            {t('pd_tour_next')} <ChevronRight className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
