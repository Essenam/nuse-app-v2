import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2 } from 'lucide-react';
import { listAllOrganizations, createOrganization } from '@/lib/mfiApi';

export default function MfiOrgsTab({ toast }: { toast: any }) {
  const qc = useQueryClient();
  const { data: orgs = [] } = useQuery({ queryKey: ['all-orgs'], queryFn: listAllOrganizations });
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const slugify = (s: string) =>
    s.toLowerCase().trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const effectiveSlug = slugTouched ? slug : slugify(name);

  const handleCreate = async () => {
    const finalSlug = effectiveSlug.trim();
    if (!name.trim()) {
      toast({ title: 'Name is required', variant: 'destructive' });
      return;
    }
    if (!finalSlug) {
      toast({ title: 'Slug is required', variant: 'destructive' });
      return;
    }
    setBusy(true);
    try {
      await createOrganization({
        name: name.trim(),
        slug: finalSlug.toLowerCase(),
        contact_email: email.trim() || undefined,
        contact_phone: phone.trim() || undefined,
      });
      toast({ title: 'Organization created' });
      setName(''); setSlug(''); setSlugTouched(false); setEmail(''); setPhone('');
      qc.invalidateQueries({ queryKey: ['all-orgs'] });
    } catch (err: any) {
      toast({ title: err?.message ?? 'Failed to create organization', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><Building2 className="w-4 h-4" /> Create MFI organization</h3>
          <div className="grid grid-cols-2 gap-2">
            <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input
              placeholder="Slug (auto)"
              value={effectiveSlug}
              onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }}
            />
            <Input placeholder="Contact email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <Button onClick={handleCreate} disabled={busy} className="mt-3 w-full">
            {busy ? '…' : 'Create organization'}
          </Button>
          <p className="text-xs text-muted-foreground mt-2">Owner accounts are added separately by linking a user to this org in mfi_staff_orgs.</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3">Organizations ({orgs.length})</h3>
          <div className="space-y-2">
            {orgs.map((o) => (
              <div key={o.id} className="flex items-center justify-between border rounded-lg p-3">
                <div>
                  <p className="font-medium">{o.name}</p>
                  <p className="text-xs text-muted-foreground">{o.slug} · {o.status}</p>
                </div>
                <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString()}</p>
              </div>
            ))}
            {orgs.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No organizations yet.</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
