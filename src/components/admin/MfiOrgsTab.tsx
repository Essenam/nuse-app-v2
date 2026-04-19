import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2, UserPlus, ChevronDown } from 'lucide-react';
import { listAllOrganizations, createOrganization, provisionMfiOwner } from '@/lib/mfiApi';

export default function MfiOrgsTab({ toast }: { toast: any }) {
  const qc = useQueryClient();
  const { data: orgs = [] } = useQuery({ queryKey: ['all-orgs'], queryFn: listAllOrganizations });
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  // Per-org owner provisioning state
  const [openOrgId, setOpenOrgId] = useState<string | null>(null);
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [ownerBusy, setOwnerBusy] = useState(false);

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
    } catch (err: any) {
      toast({ title: err?.message ?? 'Failed to create organization', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const toggleOwnerForm = (orgId: string) => {
    setOpenOrgId(openOrgId === orgId ? null : orgId);
    setOwnerName(''); setOwnerEmail(''); setOwnerPassword('');
  };

  const handleProvisionOwner = async (orgId: string) => {
    if (!ownerEmail.trim() || !ownerPassword) {
      toast({ title: 'Email and password are required', variant: 'destructive' });
      return;
    }
    if (ownerPassword.length < 8) {
      toast({ title: 'Password must be at least 8 characters', variant: 'destructive' });
      return;
    }
    setOwnerBusy(true);
    try {
      const res = await provisionMfiOwner({
        org_id: orgId,
        email: ownerEmail.trim(),
        password: ownerPassword,
        name: ownerName.trim() || undefined,
      });
      toast({
        title: res.reused ? 'Existing user linked as owner' : 'Owner account created',
        description: ownerEmail,
      });
      setOpenOrgId(null);
      setOwnerName(''); setOwnerEmail(''); setOwnerPassword('');
    } catch (err: any) {
      toast({ title: err?.message ?? 'Failed to provision owner', variant: 'destructive' });
    } finally {
      setOwnerBusy(false);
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
          <p className="text-xs text-muted-foreground mt-2">After creating an organization, expand it below to add an owner account.</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3">Organizations ({orgs.length})</h3>
          <div className="space-y-2">
            {orgs.map((o) => (
              <div key={o.id} className="border rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleOwnerForm(o.id)}
                  className="w-full flex items-center justify-between p-3 hover:bg-muted/40 transition text-left"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{o.name}</p>
                    <p className="text-xs text-muted-foreground">{o.slug} · {o.status}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString()}</p>
                    <ChevronDown className={`w-4 h-4 transition ${openOrgId === o.id ? 'rotate-180' : ''}`} />
                  </div>
                </button>

                {openOrgId === o.id && (
                  <div className="border-t bg-muted/20 p-3 space-y-2">
                    <p className="text-xs font-semibold flex items-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5" /> Add owner account for {o.name}
                    </p>
                    <Input
                      placeholder="Owner name (optional)"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                    />
                    <Input
                      type="email"
                      placeholder="Owner email"
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                    />
                    <Input
                      type="password"
                      placeholder="Password (min 8 chars)"
                      value={ownerPassword}
                      onChange={(e) => setOwnerPassword(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleProvisionOwner(o.id)}
                        disabled={ownerBusy}
                        className="flex-1"
                      >
                        {ownerBusy ? '…' : 'Create owner & link to org'}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setOpenOrgId(null)}>Cancel</Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Creates an email/password account, grants <code>mfi_staff</code> role, and seats them as owner. If the email already exists, it will be linked instead.
                    </p>
                  </div>
                )}
              </div>
            ))}
            {orgs.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No organizations yet.</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
