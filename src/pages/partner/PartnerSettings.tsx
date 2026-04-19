import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { getMyOrg } from '@/lib/mfiApi';

export default function PartnerSettings() {
  const { data: org } = useQuery({ queryKey: ['my-org'], queryFn: getMyOrg });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Organization profile and team</p>
      </div>

      <Card>
        <CardContent className="pt-4 space-y-2">
          <h2 className="font-semibold">Organization</h2>
          <Row label="Name" value={org?.name} />
          <Row label="Slug" value={org?.slug} />
          <Row label="Contact email" value={org?.contact_email ?? '—'} />
          <Row label="Contact phone" value={org?.contact_phone ?? '—'} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <h2 className="font-semibold mb-2">Team</h2>
          <p className="text-sm text-muted-foreground">Staff invites coming soon. Contact a Nuse super admin to add officers.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value || '—'}</span>
    </div>
  );
}
