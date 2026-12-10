import { errorMessage, type ToastFn } from '@/lib/errors';
import { t } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Building2, MoreVertical, UserPlus, Save, Mail, KeyRound, UserCog, Trash2, Shield, Users, Link as LinkIcon, Unlink } from 'lucide-react';
import {
  Organization, OrgStaffMember, listOrgStaff, updateOrganization, updateMfiStaff, provisionMfiOwner,
  listManagedClients, linkClientByPhone, unlinkClient,
} from '@/lib/mfiApi';

type Props = {
  org: Organization | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  toast: ToastFn;
};

const blockedPasswords = new Set([
  '12345678',
  'password',
  'password123',
  'qwerty123',
  'admin123',
  'letmein',
  'welcome123',
]);

function getPasswordMessage(password: string) {
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (blockedPasswords.has(password.trim().toLowerCase())) {
    return 'Choose a stronger, unique password — common passwords are blocked.';
  }
  return null;
}

function toFriendlyErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? 'Failed');
  if (message.includes('Password is known to be weak and easy to guess')) {
    return 'Choose a stronger, unique password — common passwords are blocked.';
  }
  return message;
}

export default function MfiOrgDetailSheet({ org, open, onOpenChange, toast }: Props) {
  const qc = useQueryClient();
  const [form, setForm] = useState<Organization | null>(org);
  const [savingDetails, setSavingDetails] = useState(false);

  // Owner add form
  const [showAdd, setShowAdd] = useState(false);
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [ownerBusy, setOwnerBusy] = useState(false);

  // Per-staff dialogs
  const [editingMember, setEditingMember] = useState<OrgStaffMember | null>(null);
  const [editMode, setEditMode] = useState<'name' | 'email' | 'password' | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<OrgStaffMember | null>(null);

  useEffect(() => { setForm(org); }, [org]);

  const { data: staff = [], isLoading: staffLoading } = useQuery({
    queryKey: ['org-staff', org?.id],
    queryFn: () => listOrgStaff(org!.id),
    enabled: !!org && open,
  });

  if (!org || !form) return null;

  const ownerPasswordMessage = ownerPassword ? getPasswordMessage(ownerPassword) : null;
  const editPasswordMessage = editMode === 'password' && editValue ? getPasswordMessage(editValue) : null;

  const set = <K extends keyof Organization>(k: K, v: Organization[K]) =>
    setForm((f) => (f ? { ...f, [k]: v } : f));

  const handleSaveDetails = async () => {
    setSavingDetails(true);
    try {
      const updated = await updateOrganization(org.id, {
        name: form.name,
        contact_email: form.contact_email ?? null,
        contact_phone: form.contact_phone ?? null,
        address_street: form.address_street ?? null,
        address_city: form.address_city ?? null,
        address_country: form.address_country ?? null,
        registration_number: form.registration_number ?? null,
        license_number: form.license_number ?? null,
        website: form.website ?? null,
        description: form.description ?? null,
        staff_count: form.staff_count ?? null,
        client_count_estimate: form.client_count_estimate ?? null,
      });
      toast({ title: 'Organization updated' });
      qc.invalidateQueries({ queryKey: ['all-orgs'] });
      setForm(updated);
    } catch (e: unknown) {
      toast({ title: errorMessage(e) ?? 'Failed to update', variant: 'destructive' });
    } finally {
      setSavingDetails(false);
    }
  };

  const handleAddOwner = async () => {
    if (!ownerEmail.trim()) {
      toast({ title: 'Email is required', variant: 'destructive' });
      return;
    }

    if (ownerPasswordMessage) {
      toast({ title: ownerPasswordMessage, variant: 'destructive' });
      return;
    }

    setOwnerBusy(true);
    try {
      const res = await provisionMfiOwner({
        org_id: org.id,
        email: ownerEmail.trim(),
        password: ownerPassword,
        name: ownerName.trim() || undefined,
      });
      toast({
        title: res.reused ? 'Existing user linked as owner' : 'Owner created',
        description: ownerEmail,
      });
      setOwnerName(''); setOwnerEmail(''); setOwnerPassword(''); setShowAdd(false);
      qc.invalidateQueries({ queryKey: ['org-staff', org.id] });
    } catch (e: unknown) {
      toast({ title: toFriendlyErrorMessage(e), variant: 'destructive' });
    } finally {
      setOwnerBusy(false);
    }
  };

  const openEdit = (m: OrgStaffMember, mode: 'name' | 'email' | 'password') => {
    setEditingMember(m);
    setEditMode(mode);
    setEditValue(mode === 'name' ? (m.name ?? '') : mode === 'email' ? (m.email ?? '') : '');
    setEditError(null);
  };

  const closeEdit = () => {
    setEditingMember(null);
    setEditMode(null);
    setEditValue('');
    setEditError(null);
  };

  const submitEdit = async () => {
    if (!editingMember || !editMode) return;

    if (editMode === 'password' && editPasswordMessage) {
      setEditError(editPasswordMessage);
      return;
    }

    setEditBusy(true);
    setEditError(null);
    try {
      if (editMode === 'name') {
        await updateMfiStaff({ action: 'update_name', user_id: editingMember.user_id, name: editValue });
      } else if (editMode === 'email') {
        await updateMfiStaff({ action: 'update_email', user_id: editingMember.user_id, email: editValue });
      } else if (editMode === 'password') {
        await updateMfiStaff({ action: 'reset_password', user_id: editingMember.user_id, password: editValue });
      }
      toast({ title: 'Updated' });
      closeEdit();
      qc.invalidateQueries({ queryKey: ['org-staff', org.id] });
    } catch (e: unknown) {
      const message = toFriendlyErrorMessage(e);
      if (editMode === 'password') setEditError(message);
      toast({ title: message, variant: 'destructive' });
    } finally {
      setEditBusy(false);
    }
  };

  const handleChangeRole = async (m: OrgStaffMember, role: 'owner' | 'officer' | 'viewer') => {
    try {
      await updateMfiStaff({ action: 'change_role', seat_id: m.seat_id, seat_role: role });
      toast({ title: `Role set to ${role}` });
      qc.invalidateQueries({ queryKey: ['org-staff', org.id] });
    } catch (e: unknown) {
      toast({ title: errorMessage(e) ?? 'Failed', variant: 'destructive' });
    }
  };

  const handleRemove = async () => {
    if (!confirmRemove) return;
    try {
      await updateMfiStaff({ action: 'remove_seat', seat_id: confirmRemove.seat_id });
      toast({ title: 'Seat removed' });
      setConfirmRemove(null);
      qc.invalidateQueries({ queryKey: ['org-staff', org.id] });
    } catch (e: unknown) {
      toast({ title: errorMessage(e) ?? 'Failed', variant: 'destructive' });
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Building2 className="w-4 h-4" /> {org.name}
            </SheetTitle>
            <p className="text-xs text-muted-foreground">{org.slug} · {org.status}</p>
          </SheetHeader>

          <section className="mt-4 space-y-3">
            <h4 className="text-sm font-semibold">Details</h4>

            <Field label="Name *">
              <Input value={form.name ?? ''} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Contact email">
                <Input value={form.contact_email ?? ''} onChange={(e) => set('contact_email', e.target.value)} />
              </Field>
              <Field label="Contact phone">
                <Input value={form.contact_phone ?? ''} onChange={(e) => set('contact_phone', e.target.value)} />
              </Field>
            </div>
            <Field label="Website">
              <Input placeholder="https://" value={form.website ?? ''} onChange={(e) => set('website', e.target.value)} />
            </Field>

            <div className="pt-2">
              <p className="text-xs font-semibold text-muted-foreground mb-2">Address</p>
              <div className="space-y-2">
                <Input placeholder="Street" value={form.address_street ?? ''} onChange={(e) => set('address_street', e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="City" value={form.address_city ?? ''} onChange={(e) => set('address_city', e.target.value)} />
                  <Input placeholder="Country" value={form.address_country ?? ''} onChange={(e) => set('address_country', e.target.value)} />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <p className="text-xs font-semibold text-muted-foreground mb-2">Legal</p>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Registration #">
                  <Input value={form.registration_number ?? ''} onChange={(e) => set('registration_number', e.target.value)} />
                </Field>
                <Field label="License #">
                  <Input value={form.license_number ?? ''} onChange={(e) => set('license_number', e.target.value)} />
                </Field>
              </div>
            </div>

            <div className="pt-2">
              <p className="text-xs font-semibold text-muted-foreground mb-2">Size</p>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Staff count">
                  <Input type="number" min="0" value={form.staff_count ?? ''} onChange={(e) => set('staff_count', e.target.value === '' ? null : Number(e.target.value))} />
                </Field>
                <Field label="Est. clients">
                  <Input type="number" min="0" value={form.client_count_estimate ?? ''} onChange={(e) => set('client_count_estimate', e.target.value === '' ? null : Number(e.target.value))} />
                </Field>
              </div>
            </div>

            <Field label="Description / notes">
              <Textarea rows={3} value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
            </Field>

            <Button onClick={handleSaveDetails} disabled={savingDetails} className="w-full gap-1.5">
              <Save className="w-4 h-4" /> {savingDetails ? 'Saving…' : 'Save details'}
            </Button>
          </section>

          <section className="mt-6 space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">Owners & staff ({staff.length})</h4>
              <Button size="sm" variant="outline" onClick={() => setShowAdd((v) => !v)} className="gap-1">
                <UserPlus className="w-3.5 h-3.5" /> Add owner
              </Button>
            </div>

            {showAdd && (
              <div className="border rounded-lg p-3 bg-muted/20 space-y-2">
                <Input placeholder="Name (optional)" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
                <Input type="email" placeholder="Email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} />
                <Input type="password" placeholder="Password (min 8)" value={ownerPassword} onChange={(e) => setOwnerPassword(e.target.value)} />
                <p className={ownerPasswordMessage ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
                  {ownerPasswordMessage ?? 'Use a unique password — common leaked passwords are blocked.'}
                </p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleAddOwner} disabled={ownerBusy} className="flex-1">
                    {ownerBusy ? '…' : 'Create owner'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
                </div>
              </div>
            )}

            {staffLoading && <p className="text-xs text-muted-foreground">Loading…</p>}

            <div className="space-y-2">
              {staff.map((m) => (
                <div key={m.seat_id} className="border rounded-lg p-3 flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-medium text-sm truncate">{m.name || m.email || 'Unnamed'}</p>
                      <Badge variant={m.seat_role === 'owner' ? 'default' : 'secondary'} className="text-[10px] h-4">
                        {m.seat_role}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{m.email ?? '—'}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Joined {new Date(m.joined_at).toLocaleDateString()}
                      {m.last_sign_in_at && ` · last login ${new Date(m.last_sign_in_at).toLocaleDateString()}`}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" variant="ghost" aria-label={t('ariaMemberActions')} className="h-7 w-7 shrink-0">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(m, 'name')}>
                        <UserCog className="w-3.5 h-3.5 mr-2" /> Edit name
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openEdit(m, 'email')}>
                        <Mail className="w-3.5 h-3.5 mr-2" /> Change email
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openEdit(m, 'password')}>
                        <KeyRound className="w-3.5 h-3.5 mr-2" /> Reset password
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {(['owner', 'officer', 'viewer'] as const).map((r) => (
                        <DropdownMenuItem
                          key={r}
                          disabled={m.seat_role === r}
                          onClick={() => handleChangeRole(m, r)}
                        >
                          <Shield className="w-3.5 h-3.5 mr-2" /> Set role: {r}
                        </DropdownMenuItem>
                      ))}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => setConfirmRemove(m)}
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-2" /> Remove from org
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
              {!staffLoading && staff.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-3">No staff yet.</p>
              )}
            </div>
          </section>

          <ClientsSection orgId={org.id} toast={toast} />
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!editingMember && !!editMode} onOpenChange={(o) => { if (!o) closeEdit(); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {editMode === 'name' && 'Edit name'}
              {editMode === 'email' && 'Change email'}
              {editMode === 'password' && 'Reset password'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {editingMember?.email}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Input
              type={editMode === 'password' ? 'password' : editMode === 'email' ? 'email' : 'text'}
              value={editValue}
              onChange={(e) => {
                setEditValue(e.target.value);
                if (editError) setEditError(null);
              }}
              placeholder={editMode === 'password' ? 'New password (min 8)' : ''}
            />
            {editMode === 'password' && (
              <p className={editError || editPasswordMessage ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
                {editError ?? editPasswordMessage ?? 'Use a unique password — common leaked passwords are blocked.'}
              </p>
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button onClick={submitEdit} disabled={editBusy}>
              {editBusy ? '…' : 'Save'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmRemove} onOpenChange={(o) => !o && setConfirmRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {confirmRemove?.name || confirmRemove?.email}?</AlertDialogTitle>
            <AlertDialogDescription>
              They will lose access to this organization. If they have no other seats, their MFI staff role is also revoked. The user account itself is not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function ClientsSection({ orgId, toast }: { orgId: string; toast: ToastFn }) {
  const qc = useQueryClient();
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState<{ id: string; name: string } | null>(null);

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['org-clients', orgId],
    queryFn: () => listManagedClients(orgId),
  });

  const handleLink = async () => {
    const trimmed = phone.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      const result = await linkClientByPhone(orgId, trimmed);
      if (result === 'linked') {
        toast({ title: 'Client linked', description: trimmed });
        setPhone('');
        qc.invalidateQueries({ queryKey: ['org-clients', orgId] });
      } else if (result === 'already_linked_same') {
        toast({ title: 'Already linked to this org', description: trimmed });
        setPhone('');
      } else if (result === 'already_linked_other') {
        toast({ title: 'Linked to another MFI', description: 'Ask them to unlink first.', variant: 'destructive' });
      } else {
        toast({ title: 'No NUSE account found for that phone', variant: 'destructive' });
      }
    } catch (e: unknown) {
      toast({ title: errorMessage(e) ?? 'Failed', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = async () => {
    if (!confirmUnlink) return;
    try {
      await unlinkClient(confirmUnlink.id);
      toast({ title: 'Client unlinked' });
      setConfirmUnlink(null);
      qc.invalidateQueries({ queryKey: ['org-clients', orgId] });
    } catch (e: unknown) {
      toast({ title: errorMessage(e) ?? 'Failed', variant: 'destructive' });
    }
  };

  return (
    <section className="mt-6 space-y-3 border-t pt-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold flex items-center gap-1.5">
          <Users className="w-4 h-4" /> Sponsored clients ({clients.length})
        </h4>
      </div>

      <div className="border rounded-lg p-3 bg-muted/20 space-y-2">
        <Label className="text-xs">Link a client by phone (only when MFI is paying for them)</Label>
        <div className="flex gap-2">
          <Input
            placeholder="+228…"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleLink(); }}
          />
          <Button size="sm" onClick={handleLink} disabled={busy || !phone.trim()} className="gap-1.5">
            <LinkIcon className="w-3.5 h-3.5" /> {busy ? '…' : 'Link'}
          </Button>
        </div>
      </div>

      {isLoading && <p className="text-xs text-muted-foreground">Loading…</p>}

      <div className="space-y-2">
        {clients.map((c) => (
          <div key={c.id} className="border rounded-lg p-3 flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-sm truncate">{c.name || '—'}</p>
              <p className="text-xs text-muted-foreground truncate">{c.phone}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Linked {new Date(c.created_at).toLocaleDateString()}
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 gap-1 text-destructive hover:text-destructive"
              onClick={() => setConfirmUnlink({ id: c.id, name: c.name || c.phone })}
            >
              <Unlink className="w-3.5 h-3.5" /> Unlink
            </Button>
          </div>
        ))}
        {!isLoading && clients.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-3">No sponsored clients yet.</p>
        )}
      </div>

      <AlertDialog open={!!confirmUnlink} onOpenChange={(o) => !o && setConfirmUnlink(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unlink {confirmUnlink?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This MFI will no longer see their data. The client's account is not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleUnlink} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Unlink
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
