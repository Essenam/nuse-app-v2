import { Card, CardContent } from '@/components/ui/card';
import ScoreDisclaimerBanner from '@/components/partner/ScoreDisclaimerBanner';

export default function PartnerReports() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground">KPIs, trends, and exports</p>
      </div>
      <ScoreDisclaimerBanner />
      <Card><CardContent className="pt-6 pb-6 text-center text-sm text-muted-foreground">
        Charts and exports coming soon.
      </CardContent></Card>
    </div>
  );
}
