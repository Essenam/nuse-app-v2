// Demo client detail — cash-flow chart, learning strip, NUSE Score breakdown, loan history.

import { useParams, Link, useSearchParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Sparkles, GraduationCap, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useToast } from '@/hooks/use-toast';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/LanguageContext';
import { demoClients, generateCashflow } from '@/lib/partnerDemoData';

export default function DemoClientDetail() {
  const { id } = useParams<{ id: string }>();
  const { language } = useLanguage(); void language;
  const { toast } = useToast();
  const [params] = useSearchParams();
  const qs = params.get('for') ? `?for=${encodeURIComponent(params.get('for')!)}` : '';
  const client = demoClients.find((c) => c.id === id);

  if (!client) {
    return (
      <div className="space-y-4">
        <Link to={`/partner-demo/clients${qs}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← {t('pd_back_clients')}
        </Link>
        <p className="text-sm">Not found.</p>
      </div>
    );
  }

  const series = generateCashflow(client);

  // Score breakdown weights (illustrative)
  const breakdown = [
    { key: 'pd_score_cashflow_consistency', value: 88 },
    { key: 'pd_score_savings_rate', value: 72 },
    { key: 'pd_score_learning', value: Math.round((client.lessonsCompleted / 6) * 100) },
    { key: 'pd_score_history', value: client.loanStatus === 'active' ? 95 : 70 },
  ];

  return (
    <div className="space-y-4">
      <Link to={`/partner-demo/clients${qs}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" /> {t('pd_back_clients')}
      </Link>

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{client.name}</h1>
          <p className="text-sm text-muted-foreground">{t(client.businessKey)} · {t(client.neighborhoodKey)}</p>
        </div>
        <Badge variant="secondary" className="shrink-0">{t(`pd_impact_loan_${client.loanStatus}`)}</Badge>
      </div>

      {/* NUSE Score card */}
      <Card className="bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary" />
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">NUSE Score</p>
              </div>
              <p className="text-4xl font-bold leading-none mt-1">{client.nuseScore}</p>
              <p className="text-xs text-muted-foreground mt-1">{client.daysTracked} {t('pd_ready_days', { n: client.daysTracked }).split(' ').slice(1).join(' ')}</p>
            </div>
            <Button
              size="sm"
              onClick={() => toast({ title: t('pd_demo_badge'), description: t('pd_ready_demo_only'), duration: 2200 })}
            >
              {t('pd_prequalify')}
            </Button>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-primary/10">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('pd_score_breakdown')}</p>
            {breakdown.map((b) => (
              <div key={b.key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span>{t(b.key)}</span>
                  <span className="font-semibold">{b.value}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${b.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Cash-flow chart */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex items-center gap-1.5 mb-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h3 className="font-semibold text-sm">{t('pd_cashflow_title')}</h3>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={series}>
              <XAxis dataKey="day" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} width={40} />
              <Tooltip formatter={(v: number) => `${v.toLocaleString()} CFA`} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="income"  name={t('pd_cashflow_income')}  stroke="hsl(var(--success))" fill="hsl(var(--success) / 0.2)" />
              <Area type="monotone" dataKey="expense" name={t('pd_cashflow_expense')} stroke="hsl(var(--destructive))" fill="hsl(var(--destructive) / 0.15)" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Learning strip */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex items-center gap-1.5 mb-3">
            <GraduationCap className="w-4 h-4 text-primary" />
            <h3 className="font-semibold text-sm">{t('pd_learning_title')}</h3>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label={t('pd_learning_lessons_done')} value={`${client.lessonsCompleted}/6`} />
            <Stat label={t('pd_learning_streak')} value={`${Math.min(client.daysTracked, 28)}d`} />
            <Stat label={t('pd_learning_topics')} value={String(client.lessonsCompleted)} />
          </div>
        </CardContent>
      </Card>

      {/* Loan history */}
      <Card>
        <CardContent className="pt-4">
          <h3 className="font-semibold text-sm mb-2">{t('pd_loan_history')}</h3>
          {client.loanStatus === 'active' ? (
            <div className="text-sm space-y-1">
              <div className="flex justify-between"><span className="text-muted-foreground">Principal</span><span className="font-semibold">350,000 CFA</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Term</span><span>12 mo</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t('pd_kpi_on_time')}</span><span className="font-semibold text-success">100%</span></div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t('pd_loan_history_empty')}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted/40 p-2.5">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground leading-tight">{label}</p>
      <p className="text-lg font-bold leading-tight mt-0.5">{value}</p>
    </div>
  );
}
