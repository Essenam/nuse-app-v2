import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { listManagedClients, linkClientByPhone } from '@/lib/mfiApi';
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

  const handleLink = async () => {
    if (!mfiOrgId) return;
    const trimmed = phone.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      const result = await linkClientByPhone(mfiOrgId, trimmed);
      if (result === 'linked') {
        toast({ title: 'Client linked', description: trimmed });
        setPhone('');
        setShowAdd(false);
        qc.invalidateQueries({ queryKey: ['mfi-clients', mfiOrgId] });
      } else if (result === 'already_linked_same') {
        toast({ title: 'Already linked to your org' });
        setPhone('');
      } else if (result === 'already_linked_other') {
        toast({ title: 'Linked to another MFI', description: 'Ask them to unlink first.', variant: 'destructive' });
      } else {
        toast({ title: 'No NUSE account found for that phone', description: 'Ask the client to sign up first.', variant: 'destructive' });
      }
    } catch (e: any) {
      toast({ title: e?.message ?? 'Failed', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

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
            <Label className="text-xs text-muted-foreground">
              Link by phone — only when your MFI is paying for this client.
            </Label>
            <div className="flex gap-2">
              <Input
                placeholder="+228…"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleLink(); }}
              />
              <Button onClick={handleLink} disabled={busy || !phone.trim()} className="gap-1.5">
                <LinkIcon className="w-4 h-4" /> {busy ? '…' : 'Link'}
              </Button>
            </div>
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
