import { Card, CardContent } from '@/components/ui/card';
import { Users, CreditCard, AlertTriangle, TrendingUp } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { listManagedClients } from '@/lib/mfiApi';
import ScoreDisclaimerBanner from '@/components/partner/ScoreDisclaimerBanner';

export default function PartnerDashboard() {
  const { mfiOrgId } = useAuth();
  const { data: clients = [] } = useQuery({
    queryKey: ['mfi-clients', mfiOrgId],
    queryFn: () => listManagedClients(mfiOrgId!),
    enabled: !!mfiOrgId,
  });

  // Mock KPIs (Phase 1)
  const stats = [
    { label: 'Total clients', value: clients.length, icon: Users, color: 'text-primary' },
    { label: 'Active loans', value: 0, icon: CreditCard, color: 'text-success' },
    { label: 'Overdue payments', value: 0, icon: AlertTriangle, color: 'text-destructive' },
    { label: 'Avg NUSE Score', value: 'Soon', icon: TrendingUp, color: 'text-secondary-foreground' },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of your portfolio</p>
      </div>

      <ScoreDisclaimerBanner />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <s.icon className={`w-4 h-4 ${s.color}`} />
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
              <p className="text-2xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="pt-4">
          <h2 className="font-semibold mb-2">Recent activity</h2>
          <p className="text-sm text-muted-foreground">No recent activity yet. Activity will appear here as clients log transactions and apply for loans.</p>
        </CardContent>
      </Card>
    </div>
  );
}
