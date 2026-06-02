import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link, useSearchParams } from 'react-router-dom';
import { Wallet, GraduationCap, Building2, ArrowRight, Sparkles, Clock, CheckCircle2, MapPin } from 'lucide-react';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { demoStats, demoClients, readyBorrowers } from '@/lib/partnerDemoData';

export default function PartnerDemoDashboard() {
  const { language } = useLanguage(); // re-render on language flip
  const [params] = useSearchParams();
  const qs = params.get('for') ? `?for=${encodeURIComponent(params.get('for')!)}` : '';
  void language;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold">{t('pd_hero_title')}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t('pd_hero_sub')}</p>
      </header>

      {/* Three pillar KPI groups */}
      <PillarBlock
        icon={<Wallet className="w-4 h-4" />}
        title={t('pd_pillar_book')}
        sub={t('pd_pillar_book_sub')}
        kpis={[
          { label: t('pd_kpi_clients'), value: String(demoStats.clientsTracking) },
          { label: t('pd_kpi_tx_logged'), value: demoStats.txLogged30d.toLocaleString() },
          { label: t('pd_kpi_avg_days'), value: String(demoStats.avgDaysVerified) },
        ]}
      />
      <PillarBlock
        icon={<GraduationCap className="w-4 h-4" />}
        title={t('pd_pillar_edu')}
        sub={t('pd_pillar_edu_sub')}
        kpis={[
          { label: t('pd_kpi_lessons'), value: String(demoStats.lessonsThisMonth) },
          { label: t('pd_kpi_active_learners'), value: String(demoStats.activeLearners) },
        ]}
      />
      <PillarBlock
        icon={<Building2 className="w-4 h-4" />}
        title={t('pd_pillar_loan')}
        sub={t('pd_pillar_loan_sub')}
        kpis={[
          { label: t('pd_kpi_avg_score'), value: 'Soon' },
          { label: t('pd_kpi_active_loans'), value: String(demoStats.activeLoans) },
          { label: t('pd_kpi_on_time'), value: `${demoStats.onTimeRate}%` },
        ]}
      />

      {/* Existing book reframe */}
      <Card>
        <CardContent className="pt-4 space-y-1">
          <h3 className="font-semibold text-sm">{t('pd_existing_book_title')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('pd_existing_book_body', { count: demoClients.length, days: demoStats.avgDaysVerified })}
          </p>
        </CardContent>
      </Card>

      {/* Loan timeline graphic */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <h3 className="font-semibold text-sm">{t('pd_timeline_title')}</h3>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-destructive text-xs font-bold uppercase tracking-wide">
                <Clock className="w-3.5 h-3.5" /> {t('pd_timeline_old_label')}
              </div>
              <p className="text-sm">{t('pd_timeline_old_body')}</p>
            </div>
            <div className="rounded-lg border border-success/30 bg-success/5 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-success text-xs font-bold uppercase tracking-wide">
                <CheckCircle2 className="w-3.5 h-3.5" /> {t('pd_timeline_new_label')}
              </div>
              <p className="text-sm">{t('pd_timeline_new_body')}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ready borrowers pipeline — the punchline */}
      <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-secondary/5">
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="font-bold">{t('pd_ready_title')}</h3>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{t('pd_ready_sub')}</p>
            </div>
            <Badge variant="secondary" className="shrink-0">{readyBorrowers.length}</Badge>
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {readyBorrowers.map((b) => (
              <div key={b.id} className="bg-card border border-border rounded-lg p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{b.name}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" /> {t(b.neighborhoodKey)} · {t(b.businessKey)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{t('pd_ready_days', { n: b.daysTracked })}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[10px] uppercase text-muted-foreground tracking-wide">{t('pd_ready_score')}</p>
                  <p className="text-lg font-bold leading-none text-muted-foreground/60 select-none">•••</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground italic">{t('pd_ready_demo_only')}</p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Link to={`/partner-demo/impact${qs}`}>
          <Button className="gap-1.5">{t('pd_nav_impact')} <ArrowRight className="w-4 h-4" /></Button>
        </Link>
      </div>
    </div>
  );
}

function PillarBlock({
  icon, title, sub, kpis,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  kpis: { label: string; value: string }[];
}) {
  return (
    <Card>
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">{icon}</div>
            <div>
              <h3 className="font-bold text-sm">{title}</h3>
              <p className="text-xs text-muted-foreground">{sub}</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-md bg-muted/40 p-2.5">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground leading-tight">{k.label}</p>
              <p className="text-xl font-bold leading-tight mt-0.5">{k.value}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
