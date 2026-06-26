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

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of your portfolio</p>
      </div>

      <ScoreDisclaimerBanner />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-primary" />
              <p className="text-xs text-muted-foreground">Total clients</p>
            </div>
            <p className="text-2xl font-bold">{clients.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <CreditCard className="w-4 h-4 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Active loans</p>
            </div>
            <p className="text-2xl font-bold text-muted-foreground">—</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Coming soon</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Overdue payments</p>
            </div>
            <p className="text-2xl font-bold text-muted-foreground">—</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Coming soon</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Avg NUSE Score</p>
            </div>
            <p className="text-2xl font-bold text-muted-foreground">—</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Run score inquiries to see</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
