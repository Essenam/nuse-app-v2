import { errorMessage, type ToastFn } from '@/lib/errors';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2, ChevronRight } from 'lucide-react';
import { listAllOrganizations, createOrganization, Organization } from '@/lib/mfiApi';
import MfiOrgDetailSheet from './MfiOrgDetailSheet';

export default function MfiOrgsTab({ toast }: { toast: ToastFn }) {
  const qc = useQueryClient();
  const { data: orgs = [] } = useQuery({ queryKey: ['all-orgs'], queryFn: listAllOrganizations });
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const slugify = (s: string) =>
    s.toLowerCase().trim()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const effectiveSlug = slugTouched ? slug : slugify(name);

  const handleCreate = async () => {
    const finalSlug = effectiveSlug.trim();
    if (!name.trim()) return toast({ title: 'Name is required', variant: 'destructive' });
    if (!finalSlug) return toast({ title: 'Slug is required', variant: 'destructive' });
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
    } catch (err: unknown) {
      toast({ title: errorMessage(err) ?? 'Failed to create organization', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const openOrg = (org: Organization) => {
    setSelectedOrg(org);
    setSheetOpen(true);
  };

  // Keep selectedOrg fresh when query refetches (so saves persist visible state)
  const liveSelected = selectedOrg ? orgs.find((o) => o.id === selectedOrg.id) ?? selectedOrg : null;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Building2 className="w-4 h-4" /> Create MFI organization
          </h3>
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
          <p className="text-xs text-muted-foreground mt-2">
            After creating, tap the organization below to add details and owners.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3">Organizations ({orgs.length})</h3>
          <div className="space-y-2">
            {orgs.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => openOrg(o)}
                className="w-full border rounded-lg p-3 flex items-center justify-between hover:bg-muted/40 transition text-left"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{o.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {o.slug} · {o.status}
                    {o.address_city && ` · ${o.address_city}`}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </button>
            ))}
            {orgs.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No organizations yet.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <MfiOrgDetailSheet
        org={liveSelected}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        toast={toast}
      />
    </div>
  );
}
