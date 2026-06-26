import { Card, CardContent } from '@/components/ui/card';
import { Bell } from 'lucide-react';

export default function PartnerAlerts() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Alerts</h1>
        <p className="text-sm text-muted-foreground">Notifications and reminders</p>
      </div>
      <Card>
        <CardContent className="pt-8 pb-8 text-center space-y-3">
          <Bell className="w-8 h-8 text-muted-foreground mx-auto" />
          <p className="text-sm font-medium text-muted-foreground">Alerts coming soon</p>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
            You'll receive alerts here when clients miss entries, have overdue payments, or need follow-up.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
