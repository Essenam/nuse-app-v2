// Demo client list — six fake sponsored clients. Click through to client detail.

import { Card, CardContent } from '@/components/ui/card';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { t } from '@/lib/i18n';
import { useLanguage } from '@/lib/useLanguage';
import { demoClients } from '@/lib/partnerDemoData';

export default function DemoClients() {
  const { language } = useLanguage(); void language;
  const [params] = useSearchParams();
  const qs = params.get('for') ? `?for=${encodeURIComponent(params.get('for')!)}` : '';

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{t('pd_nav_clients')}</h1>
        <p className="text-sm text-muted-foreground">{demoClients.length} · {t('pd_pillar_book_sub')}</p>
      </header>

      <div className="space-y-2">
        {demoClients.map((c) => (
          <Link key={c.id} to={`/partner-demo/clients/${c.id}${qs}`}>
            <Card className="hover:bg-accent/40 transition-colors">
              <CardContent className="py-3 px-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{c.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {t(c.businessKey)} · {t(c.neighborhoodKey)}
                  </p>
                </div>
                <div className="text-right shrink-0 flex items-center gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t('pd_ready_score')}</p>
                    <p className="text-lg font-bold leading-none text-muted-foreground/60 select-none">•••</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
