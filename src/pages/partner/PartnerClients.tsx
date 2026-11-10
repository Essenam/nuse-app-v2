import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { listManagedClients } from '@/lib/mfiApi';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useState } from 'react';
import { Search, UserPlus, Link as LinkIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function PartnerClients() {
  const { mfiOrgId } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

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
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Clients</h1>
          <p className="text-sm text-muted-foreground">{clients.length} client{clients.length === 1 ? '' : 's'} sponsored</p>
        </div>
        <Button size="sm" onClick={() => setShowAdd((v) => !v)} className="gap-1.5">
          <UserPlus className="w-4 h-4" /> Add client
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="pt-4 space-y-2">
            <p className="text-sm">
              To add a client, send her phone number to the NUSE team. We link clients only after
              checking with her, so her records are shared with your organization with her agreement.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or phone…" className="pl-9" />
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="pt-6 pb-6 text-center text-sm text-muted-foreground">
          {clients.length === 0
            ? 'No clients yet. Add a client below to link a borrower you sponsor.'
            : 'No clients match your search.'}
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
