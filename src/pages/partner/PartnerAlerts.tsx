import { Card, CardContent } from '@/components/ui/card';

export default function PartnerAlerts() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Alerts</h1>
        <p className="text-sm text-muted-foreground">Notifications and reminders</p>
      </div>
      <Card><CardContent className="pt-6 pb-6 text-center text-sm text-muted-foreground">
        You have no alerts.
      </CardContent></Card>
    </div>
  );
}
