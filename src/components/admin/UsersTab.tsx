
import type { Tables } from '@/integrations/supabase/types';
import type { QueryClient } from '@tanstack/react-query';
type ToastFn = ReturnType<typeof useToast>['toast'];
import { errorMessage } from '@/lib/errors';
import { useState } from 'react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserPlus, Trash2, KeyRound, ShieldCheck } from 'lucide-react';

import { getAllProfiles, adminCreateUser, adminResetPin, adminDeleteUser, adminRotateLegacyPasswords } from '@/lib/api';

import { listPinResetRequests, markPinResetHandled } from '@/lib/pilotAuth';
import { t } from '@/lib/i18n';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import SendPinDialog from '@/components/SendPinDialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

function PinResetRequestsCard({
  toast,
  onReset,
  profiles,
}: {
  toast: ToastFn;
  onReset: (userId: string, phone: string | null) => void;
  profiles: Tables<'profiles'>[];
}) {
  const qc = useQueryClient();
  const { data: requests = [] } = useQuery({
    queryKey: ['pin-reset-requests'],
    queryFn: listPinResetRequests,
    refetchInterval: 60_000,
  });

  const pending = requests.filter((r) => r.status === 'pending');

  const handleHandled = async (id: string) => {
    try {
      await markPinResetHandled(id);
      qc.invalidateQueries({ queryKey: ['pin-reset-requests'] });
    } catch (err: unknown) {
      toast({ title: errorMessage(err), variant: 'destructive' });
    }
  };

  const matchProfile = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    // Exact match only; the new PIN is then sent to the account's own registered number.
    return digits.length >= 8 ? profiles.find((p) => (p.phone || '').replace(/\D/g, '') === digits) : undefined;
  };

  return (
    <Card className={pending.length > 0 ? 'border-primary/50' : undefined}>
      <CardContent className="pt-4 space-y-2">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <KeyRound className="w-4 h-4" /> {t('pinResetRequests')}
          {pending.length > 0 && (
            <span className="text-xs bg-primary text-primary-foreground rounded-full px-2 py-0.5">
              {pending.length}
            </span>
          )}
        </h3>

        {requests.length === 0 && (
          <p className="text-xs text-muted-foreground">{t('noPinResetRequests')}</p>
        )}

        {requests.slice(0, 10).map((r) => {
          const prof = matchProfile(r.phone);
          return (
            <div key={r.id} className="border rounded-lg p-3 flex flex-wrap items-center gap-2 justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {r.name} · {r.phone}
                  {r.status !== 'pending' && (
                    <span className="ml-2 text-xs text-success">{t('handled')}</span>
                  )}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {new Date(r.created_at).toLocaleString()}
                  {!prof && ' · no matching account'}
                </p>
              </div>
              <div className="flex gap-1">
                {prof && (
                  <Button size="sm" variant="outline" className="h-7 gap-1" onClick={() => onReset(prof.id, prof.phone)}>
                    <KeyRound className="w-3 h-3" /> {t('resetPin')}
                  </Button>
                )}
                {r.status === 'pending' && (
                  <Button size="sm" variant="ghost" className="h-7" onClick={() => handleHandled(r.id)}>
                    {t('markHandled')}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export default function UsersTab({ queryClient, toast, isSuperAdmin }: { queryClient: QueryClient; toast: ToastFn; isSuperAdmin: boolean }) {
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [adding, setAdding] = useState(false);
  const [pinDialog, setPinDialog] = useState<{ pin: string; phone: string | null; title: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState<{ userId: string; phone: string | null } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ userId: string; name: string | null; phone: string | null } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [rotating, setRotating] = useState(false);

  const { data: profiles = [] } = useQuery({ queryKey: ['admin-profiles'], queryFn: getAllProfiles });

  const handleAddUser = async () => {
    if (!newName.trim() || !newPhone.trim()) return;
    setAdding(true);
    try {
      const phone = newPhone.trim();
      const { pin } = await adminCreateUser(newName.trim(), phone);
      setNewName(''); setNewPhone('');
      queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      setPinDialog({ pin, phone, title: t('userCreatedPin') });
    } catch (err: unknown) {
      toast({ title: errorMessage(err), variant: 'destructive' });
    } finally {
      setAdding(false);
    }
  };

  const doResetPin = async () => {
    if (!confirmReset) return;
    const { userId, phone } = confirmReset;
    setConfirmReset(null);
    try {
      const { pin } = await adminResetPin(userId);
      queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
      setPinDialog({ pin, phone, title: t('pinResetTo') });
    } catch (err: unknown) {
      toast({ title: errorMessage(err), variant: 'destructive' });
    }
  };

  const doRotateLegacyPasswords = async () => {
    setConfirmRotate(false);
    setRotating(true);
    try {
      const { rotated, failed } = await adminRotateLegacyPasswords();
      toast({
        title: `Rotated ${rotated} legacy password${rotated === 1 ? '' : 's'}${failed ? ` — ${failed} failed` : ''}`,
        duration: 4000,
      });
    } catch (err: unknown) {
      toast({ title: errorMessage(err) || 'Rotation failed', variant: 'destructive' });
    } finally {
      setRotating(false);
    }
  };

  return (
    <div className="space-y-4">
      <PinResetRequestsCard
        toast={toast}
        onReset={(userId, phone) => setConfirmReset({ userId, phone })}
        profiles={profiles}
      />

      <Card>
        <CardContent className="pt-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><UserPlus className="w-4 h-4" /> {t('addUser')}</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input placeholder={t('name')} value={newName} onChange={e => setNewName(e.target.value)} className="h-10" />
            <Input placeholder={t('phone')} type="tel" value={newPhone} onChange={e => setNewPhone(e.target.value)} className="h-10" />
            <Button onClick={handleAddUser} disabled={adding} className="h-10 whitespace-nowrap">{adding ? '...' : t('addUser')}</Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">A 4-digit PIN will be generated. You can send it via WhatsApp.</p>
        </CardContent>
      </Card>

      {isSuperAdmin && (
        <Card className="border-warning ">
          <CardContent className="pt-4">
            <h3 className="text-sm font-semibold mb-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Rotate legacy passwords
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              One-off cleanup for women's accounts created before server-side PIN checking: replaces
              their old, guessable internal password with a random one. Safe to run more than once.
              Partner, staff and admin logins are never touched, and no app data changes. Each
              affected woman still needs a "reset PIN" from you before she can log in again.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setConfirmRotate(true)}
              disabled={rotating}
              className="gap-1 border-warning text-warning hover:bg-warning/10 "
            >
              <ShieldCheck className="w-3.5 h-3.5" /> {rotating ? 'Rotating...' : 'Rotate legacy passwords'}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-4 p-0 sm:p-4">
          <h3 className="text-sm font-semibold mb-3 px-4 sm:px-0">{t('totalUsers')}: {profiles.length}</h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('name')}</TableHead>
                  <TableHead>{t('phone')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('date')}</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((p) => {
                  const pending = p.must_change_pin;
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name || '—'}</TableCell>
                      <TableCell>{p.phone || '—'}</TableCell>
                      <TableCell>
                        {pending ? (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                            {t('pinPending')}
                          </span>
                        ) : (
                          <span className="text-xs bg-success/10 text-success px-2 py-0.5 rounded-full">
                            {t('active')}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{new Date(p.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          <Button size="sm" variant="outline" onClick={() => setConfirmReset({ userId: p.id, phone: p.phone })} className="gap-1 h-7">
                            <KeyRound className="w-3 h-3" /> {t('resetPin')}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setConfirmDelete({ userId: p.id, name: p.name, phone: p.phone })} className="gap-1 h-7 text-destructive hover:text-destructive">
                            <Trash2 className="w-3 h-3" /> Delete
                          </Button>
                        </div>

                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <SendPinDialog
        open={!!pinDialog}
        onOpenChange={(o) => !o && setPinDialog(null)}
        pin={pinDialog?.pin ?? null}
        phone={pinDialog?.phone ?? null}
        title={pinDialog?.title ?? ''}
      />

      <AlertDialog open={confirmRotate} onOpenChange={(o) => !o && !rotating && setConfirmRotate(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rotate legacy passwords?</AlertDialogTitle>
            <AlertDialogDescription>
              This scrambles the old internal password on every account that predates PIN
              hashing, so it can no longer be used to sign in. Those accounts will need a "reset
              PIN" afterward — same flow as always. This does not touch any profile or transaction
              data, and is safe to run more than once.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rotating}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={rotating} onClick={doRotateLegacyPasswords}>
              {rotating ? 'Rotating...' : 'Rotate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmReset} onOpenChange={(o) => !o && setConfirmReset(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('resetPin')}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirmResetPin')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={doResetPin}>{t('resetPin')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && !deleting && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDelete?.name || confirmDelete?.phone || 'This user'} will lose access immediately and all their profile data will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={async (e) => {
                e.preventDefault();
                if (!confirmDelete) return;
                setDeleting(true);
                try {
                  await adminDeleteUser(confirmDelete.userId);
                  queryClient.invalidateQueries({ queryKey: ['admin-profiles'] });
                  toast({ title: 'User deleted' });
                  setConfirmDelete(null);
                } catch (err: unknown) {
                  toast({ title: errorMessage(err) || 'Delete failed', variant: 'destructive' });
                } finally {
                  setDeleting(false);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? '...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>

  );
}
