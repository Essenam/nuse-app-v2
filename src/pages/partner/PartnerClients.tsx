import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { listManagedClients } from '@/lib/mfiApi';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Search } from 'lucide-react';

export default function PartnerClients() {
  const { mfiOrgId } = useAuth();
  const [q, setQ] = useState('');
  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['mfi-clients', mfiOrgId],
    queryFn: () => listManagedClients(mfiOrgId!),
    enabled: !!mfiOrgId,
  });

  const filtered = clients.filter((c) =>
    `${c.name} ${c.phone}`.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Clients</h1>
        <p className="text-sm text-muted-foreground">{clients.length} client{clients.length === 1 ? '' : 's'} managed</p>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or phone…" className="pl-9" />
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="pt-6 pb-6 text-center text-sm text-muted-foreground">
          {clients.length === 0 ? 'No clients yet. Invite borrowers to link with your MFI.' : 'No matches.'}
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((c) => (
            <Link key={c.id} to={`/partner/clients/${c.id}`}>
              <Card className="hover:bg-accent/40 transition-colors">
                <CardContent className="py-3 px-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium">{c.name || '—'}</p>
                    <p className="text-xs text-muted-foreground">{c.phone}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
