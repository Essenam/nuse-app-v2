// Demo loans page — portfolio overview + a few mock active loans. Light page; the real loan
// pillar value prop lives on the Dashboard (timeline + ready borrowers).

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles } from 'lucide-react';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { demoClients, demoStats } from '@/lib/partnerDemoData';

export default function DemoLoans() {
  const { language } = useLanguage(); void language;
  const active = demoClients.filter((c) => c.loanStatus === 'active');
  const eligible = demoClients.filter((c) => c.loanStatus === 'eligible');

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('pd_nav_loans')}</h1>
        <Badge variant="secondary" className="gap-1"><Sparkles className="w-3 h-3" /> NUSE Score</Badge>
      </header>

      <div className="grid grid-cols-3 gap-2">
        <Kpi label={t('pd_kpi_active_loans')} value={String(demoStats.activeLoans)} />
        <Kpi label={t('pd_impact_loan_eligible')} value={String(eligible.length)} />
        <Kpi label={t('pd_kpi_on_time')} value={`${demoStats.onTimeRate}%`} />
      </div>

      <Card>
        <CardContent className="pt-4 space-y-3">
          <h3 className="font-semibold text-sm">{t('pd_impact_loan_active')}</h3>
          {active.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <div className="space-y-2">
              {active.map((c) => (
                <div key={c.id} className="flex items-center justify-between border-t border-border pt-2 first:border-0 first:pt-0">
                  <div>
                    <p className="text-sm font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{t(c.businessKey)} · {t(c.neighborhoodKey)}</p>
                  </div>
                  <p className="text-sm font-semibold">350,000 CFA</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 space-y-3">
          <h3 className="font-semibold text-sm">{t('pd_impact_loan_eligible')}</h3>
          {eligible.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <div className="space-y-2">
              {eligible.map((c) => (
                <div key={c.id} className="flex items-center justify-between border-t border-border pt-2 first:border-0 first:pt-0">
                  <div>
                    <p className="text-sm font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.daysTracked} d tracked · NUSE Score coming soon</p>
                  </div>
                  <Badge variant="outline">{t('pd_impact_loan_eligible')}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="pt-3 pb-3 px-3">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground leading-tight">{label}</p>
        <p className="text-xl font-bold leading-tight mt-1">{value}</p>
      </CardContent>
    </Card>
  );
}
