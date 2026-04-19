import { Card, CardContent } from '@/components/ui/card';

export default function PartnerPayments() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Payments</h1>
        <p className="text-sm text-muted-foreground">Track due dates, overdue amounts, and record payments</p>
      </div>
      <Card><CardContent className="pt-6 pb-6 text-center text-sm text-muted-foreground">
        No payments yet. Once your clients have active loans, due dates will show up here.
      </CardContent></Card>
    </div>
  );
}
