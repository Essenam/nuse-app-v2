// MFI Impact Report — funder-facing page with three pillars + per-client table + PDF download.

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Wallet, GraduationCap, Building2 } from 'lucide-react';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { useSearchParams } from 'react-router-dom';
import { demoClients, demoStats } from '@/lib/partnerDemoData';
import { loadWithReload } from '@/lib/lazyPage';

export default function DemoImpactReport() {
  const { language } = useLanguage(); void language;
  const [params] = useSearchParams();
  const partnerName = params.get('for')?.trim() || t('pd_default_partner');

  const eligibleCount = demoClients.filter((c) => c.loanStatus !== 'building').length;

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">{t('pd_impact_title')}</h1>
          <p className="text-sm text-muted-foreground">{t('pd_impact_sub')}</p>
        </div>
        <Button onClick={async () => (await loadWithReload(() => import('@/lib/partnerDemoPdf'))).generateImpactReportPdf(partnerName)} className="gap-1.5">
          <Download className="w-4 h-4" /> {t('pd_impact_download')}
        </Button>
      </header>

      <Section icon={<Wallet className="w-4 h-4" />} title={t('pd_impact_book_section')}>
        <Row label={t('pd_impact_revenue_lift')} value={`+${demoStats.avgRevenueLift}%`} />
        <Row label={t('pd_impact_positive_cashflow')} value={`${demoStats.positiveCashflowPct}%`} />
        <Row label={t('pd_impact_women_led')} value={String(demoStats.womenLed)} />
      </Section>

      <Section icon={<GraduationCap className="w-4 h-4" />} title={t('pd_impact_edu_section')}>
        <Row label={t('pd_impact_lessons_total')} value={String(demoStats.lessonsThisMonth)} />
        <Row label={t('pd_impact_quiz_avg')} value="82%" />
      </Section>

      <Section icon={<Building2 className="w-4 h-4" />} title={t('pd_impact_loan_section')}>
        <Row label={t('pd_impact_ready_count')} value={String(eligibleCount)} />
        <Row label={t('pd_impact_avg_score')} value="Coming soon" />
      </Section>

      <Card>
        <CardContent className="pt-4">
          <h3 className="font-semibold text-sm mb-3">{t('pd_impact_table_title')}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground uppercase tracking-wide">
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-3">{t('pd_impact_col_name')}</th>
                  <th className="text-right py-2 px-3">{t('pd_impact_col_revenue')}</th>
                  <th className="text-right py-2 px-3">{t('pd_impact_col_lift')}</th>
                  <th className="text-right py-2 px-3">{t('pd_impact_col_lessons')}</th>
                  <th className="text-right py-2 px-3">{t('pd_impact_col_score')}</th>
                  <th className="text-right py-2 pl-3">{t('pd_impact_col_loan')}</th>
                </tr>
              </thead>
              <tbody>
                {demoClients.map((c) => (
                  <tr key={c.id} className="border-b border-border last:border-0">
                    <td className="py-2 pr-3 font-medium">{c.name}</td>
                    <td className="py-2 px-3 text-right">{c.monthlyRevenue.toLocaleString()} CFA</td>
                    <td className="py-2 px-3 text-right text-success font-semibold">+{c.revenueLiftPct}%</td>
                    <td className="py-2 px-3 text-right">{c.lessonsCompleted}</td>
                    <td className="py-2 px-3 text-right font-semibold text-muted-foreground/60 select-none">•••</td>
                    <td className="py-2 pl-3 text-right">{t(`pd_impact_loan_${c.loanStatus}`)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-muted-foreground italic mt-3">{t('pd_impact_footer')}</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="pt-4 space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-primary/10 text-primary flex items-center justify-center">{icon}</div>
          <h3 className="font-semibold text-sm">{title}</h3>
        </div>
        <div className="divide-y divide-border">{children}</div>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
