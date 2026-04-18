import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAllApplications, updateApplicationStatus } from '@/lib/loansApi';
import { statusColor, type LoanStatus } from '@/lib/loans';
import { useToast } from '@/hooks/use-toast';
import { Phone, MessageCircle } from 'lucide-react';
import { openWhatsApp } from '@/lib/whatsapp';
import { t } from '@/lib/i18n';

const STATUSES: LoanStatus[] = ['pending', 'approved', 'rejected', 'active', 'completed', 'defaulted'];

export default function LoansTab({ toast }: { toast: any }) {
  const qc = useQueryClient();
  const { data: apps = [] } = useQuery({ queryKey: ['admin-applications'], queryFn: getAllApplications });

  const [filter, setFilter] = useState<string>('pending');
  const filtered = apps.filter(a => filter === 'all' || a.status === filter);

  const [editing, setEditing] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<LoanStatus>('approved');
  const [reason, setReason] = useState('');

  const handleUpdate = async (id: string) => {
    try {
      await updateApplicationStatus(id, newStatus, newStatus === 'rejected' ? { rejection_reason: reason } : {});
      qc.invalidateQueries({ queryKey: ['admin-applications'] });
      setEditing(null);
      setReason('');
      toast({ title: 'Status updated' });
    } catch (e: any) {
      toast({ title: e.message, variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Button variant={filter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('all')}>All ({apps.length})</Button>
        {STATUSES.map(s => (
          <Button key={s} variant={filter === s ? 'default' : 'outline'} size="sm" onClick={() => setFilter(s)}>
            {s} ({apps.filter(a => a.status === s).length})
          </Button>
        ))}
      </div>

      {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No applications</p>}

      <div className="space-y-2">
        {filtered.map((app: any) => (
          <Card key={app.id}>
            <CardContent className="pt-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-sm">{app.user_name || '—'} → {app.lender_name}</p>
                  <p className="text-xs text-muted-foreground">{app.user_phone}</p>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${statusColor(app.status)}`}>{app.status}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-muted-foreground">Amount:</span> <strong>{Number(app.loan_amount).toLocaleString()} CFA</strong></div>
                <div><span className="text-muted-foreground">Term:</span> {app.loan_term_months}mo</div>
                <div><span className="text-muted-foreground">Monthly:</span> {Number(app.monthly_payment).toLocaleString()}</div>
                <div><span className="text-muted-foreground">Purpose:</span> {app.loan_purpose}</div>
              </div>
              {app.loan_purpose_details && (
                <p className="text-xs italic text-muted-foreground border-l-2 border-border pl-2">{app.loan_purpose_details}</p>
              )}
              <p className="text-[10px] text-muted-foreground">Applied: {new Date(app.applied_at || app.created_at).toLocaleString()}</p>

              <div className="flex gap-2 flex-wrap pt-1">
                {app.user_phone && (
                  <>
                    <a href={`tel:${app.user_phone}`}>
                      <Button size="sm" variant="outline" className="gap-1 h-8"><Phone className="w-3 h-3" /> Call</Button>
                    </a>
                    <Button size="sm" variant="outline" className="gap-1 h-8"
                      onClick={() => openWhatsApp(app.user_phone, `Hi ${app.user_name}, this is NUSE about your loan request to ${app.lender_name}.`)}>
                      <MessageCircle className="w-3 h-3" /> WA
                    </Button>
                  </>
                )}
                <Button size="sm" variant="default" className="h-8" onClick={() => { setEditing(app.id); setNewStatus('approved'); }}>
                  Update status
                </Button>
              </div>

              {editing === app.id && (
                <div className="space-y-2 border-t border-border pt-2 mt-2">
                  <Select value={newStatus} onValueChange={(v) => setNewStatus(v as LoanStatus)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {newStatus === 'rejected' && (
                    <Textarea placeholder="Reason (shown to borrower)" value={reason} onChange={e => setReason(e.target.value)} rows={2} />
                  )}
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleUpdate(app.id)}>Save</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
