import { Card, CardContent } from '@/components/ui/card';

export default function PartnerHelp() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Help</h1>
        <p className="text-sm text-muted-foreground">Guides and support</p>
      </div>
      <Card><CardContent className="pt-4 space-y-3 text-sm">
        <p><strong>Estimated vs Verified scores:</strong> Every client's Nuse Score starts as <em>Estimated</em>, calculated from their in-app transactions. Run a <strong>Score Inquiry</strong> from the client detail page to verify documentation (ID, ROSCA, supplier references). Verifications are valid for 90 days.</p>
        <p><strong>Need more help?</strong> Contact your Nuse account manager.</p>
      </CardContent></Card>
    </div>
  );
}
