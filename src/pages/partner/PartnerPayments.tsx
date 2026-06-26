import { Card, CardContent } from '@/components/ui/card';
import { CreditCard } from 'lucide-react';

export default function PartnerPayments() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Payments</h1>
        <p className="text-sm text-muted-foreground">Track due dates, overdue amounts, and record payments</p>
      </div>
      <Card>
        <CardContent className="pt-8 pb-8 text-center space-y-3">
          <CreditCard className="w-8 h-8 text-muted-foreground mx-auto" />
          <p className="text-sm font-medium text-muted-foreground">Payment tracking coming soon</p>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
            Once your clients have active loans, repayment schedules and overdue amounts will appear here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
