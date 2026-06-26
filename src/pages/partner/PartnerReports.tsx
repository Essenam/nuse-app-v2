import { Card, CardContent } from '@/components/ui/card';
import { BarChart3 } from 'lucide-react';
import ScoreDisclaimerBanner from '@/components/partner/ScoreDisclaimerBanner';

export default function PartnerReports() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground">KPIs, trends, and exports</p>
      </div>
      <ScoreDisclaimerBanner />
      <Card>
        <CardContent className="pt-8 pb-8 text-center space-y-3">
          <BarChart3 className="w-8 h-8 text-muted-foreground mx-auto" />
          <p className="text-sm font-medium text-muted-foreground">Portfolio reports coming soon</p>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
            Charts, trends, and CSV/Excel exports of your portfolio performance will be available here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
