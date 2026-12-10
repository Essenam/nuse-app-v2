import { errorMessage, type ToastFn } from '@/lib/errors';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle2, XCircle, Clock, Mail, Building2, Phone, MessageSquare } from 'lucide-react';

interface PartnerRequest {
  id: string;
  name: string;
  email: string;
  organization: string;
  phone: string | null;
  message: string | null;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

async function getPartnerRequests(): Promise<PartnerRequest[]> {
  const { data, error } = await supabase
    .from('partner_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(row => ({ ...row, status: row.status as PartnerRequest['status'] }));
}

async function updateRequest(id: string, status: 'approved' | 'rejected', adminNote: string) {
  const { error } = await supabase
    .from('partner_requests')
    .update({ status, admin_note: adminNote || null, reviewed_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export default function PartnerRequestsTab({ toast }: { toast: ToastFn }) {
  const qc = useQueryClient();
  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['partner-requests'],
    queryFn: getPartnerRequests,
  });

  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const pending  = requests.filter(r => r.status === 'pending');
  const reviewed = requests.filter(r => r.status !== 'pending');

  const handle = async (id: string, status: 'approved' | 'rejected') => {
    setBusy(id);
    try {
      await updateRequest(id, status, noteMap[id] ?? '');
      qc.invalidateQueries({ queryKey: ['partner-requests'] });
      toast({ title: status === 'approved' ? 'Marked as approved' : 'Marked as rejected' });
    } catch (e: unknown) {
      toast({ title: errorMessage(e) ?? 'Error', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    if (status === 'pending')  return <Badge variant="outline" className="text-warning border-warning bg-warning/10"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    if (status === 'approved') return <Badge className="bg-success/10 text-success border-success"><CheckCircle2 className="w-3 h-3 mr-1" />Approved</Badge>;
    return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
  };

  if (isLoading) return <p className="text-sm text-muted-foreground p-4">Loading…</p>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Partner access requests</h2>
        <p className="text-sm text-muted-foreground">
          Review requests from organizations wanting to access the partner portal.
          After approving, create their account manually in Supabase and add them to <code className="text-xs bg-muted px-1 rounded">mfi_staff_orgs</code>.
        </p>
      </div>

      {/* Pending */}
      {pending.length === 0 && (
        <p className="text-sm text-muted-foreground">No pending requests.</p>
      )}

      {pending.map(req => (
        <div key={req.id} className="border rounded-lg p-4 space-y-3 bg-warning/10">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold">{req.name}</p>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" /> {req.organization}
              </p>
            </div>
            <StatusBadge status={req.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm">
            <a href={`mailto:${req.email}`} className="flex items-center gap-1.5 text-primary hover:underline">
              <Mail className="w-3.5 h-3.5 shrink-0" /> {req.email}
            </a>
            {req.phone && (
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Phone className="w-3.5 h-3.5 shrink-0" /> {req.phone}
              </span>
            )}
            {req.message && (
              <span className="flex items-start gap-1.5 text-muted-foreground col-span-full">
                <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {req.message}
              </span>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Submitted {new Date(req.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </p>

          <Textarea
            placeholder="Internal note (optional)"
            value={noteMap[req.id] ?? ''}
            onChange={e => setNoteMap(prev => ({ ...prev, [req.id]: e.target.value }))}
            className="text-sm resize-none"
            rows={2}
          />

          <div className="flex gap-2">
            <Button
              size="sm"
              className="bg-success hover:bg-success/90 text-success-foreground"
              disabled={busy === req.id}
              onClick={() => handle(req.id, 'approved')}
            >
              <CheckCircle2 className="w-4 h-4 mr-1" /> Approve
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={busy === req.id}
              onClick={() => handle(req.id, 'rejected')}
            >
              <XCircle className="w-4 h-4 mr-1" /> Reject
            </Button>
          </div>
        </div>
      ))}

      {/* Reviewed */}
      {reviewed.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Reviewed</h3>
          <div className="space-y-2">
            {reviewed.map(req => (
              <div key={req.id} className="border rounded-lg p-3 flex items-start justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium">{req.name} — {req.organization}</p>
                  <p className="text-muted-foreground">{req.email}</p>
                  {req.admin_note && <p className="text-xs text-muted-foreground mt-1 italic">{req.admin_note}</p>}
                </div>
                <StatusBadge status={req.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
