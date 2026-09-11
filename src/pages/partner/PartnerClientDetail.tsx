import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { computeNuseScore } from '@/lib/nuseScore';
import NuseScoreCard from '@/components/loans/NuseScoreCard';
import ScoreInquiryDialog from '@/components/partner/ScoreInquiryDialog';
import { getLatestInquiry, statusFromInquiry } from '@/lib/scoreInquiry';
import { useAuth } from '@/hooks/useAuth';

type Tx = { type: string; amount: number; date: string };

function typeBadge(type: string) {
  const map: Record<string, string> = {
    sale: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    expense: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    savings: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  };
  return map[type] ?? 'bg-muted text-muted-foreground';
}

export default function PartnerClientDetail() {
  const { id } = useParams<{ id: string }>();
  const { mfiOrgId } = useAuth();
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const { data: client } = useQuery({
    queryKey: ['mfi-client', id],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('*').eq('id', id!).maybeSingle();
      return data;
    },
    enabled: !!id,
  });

  const { data: txs = [] } = useQuery<Tx[]>({
    queryKey: ['mfi-client-tx', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('transactions')
        .select('type, amount, date')
        .eq('user_id', id!)
        .order('date', { ascending: false });
      return (data ?? []) as Tx[];
    },
    enabled: !!id,
  });

  const { data: inquiry, refetch: refetchInquiry } = useQuery({
    queryKey: ['mfi-client-inquiry', id],
    queryFn: () => getLatestInquiry(id!),
    enabled: !!id,
  });

  const result = computeNuseScore(txs as any);
  const status = statusFromInquiry(inquiry ?? null);

  // Security: verify this client is managed by the logged-in MFI
  const unauthorized = client && mfiOrgId && (client as any).mfi_id !== mfiOrgId;

  if (unauthorized) {
    return (
      <div className="space-y-4">
        <Link to="/partner/clients" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Back to clients
        </Link>
        <Card>
          <CardContent className="pt-8 pb-8 text-center text-sm text-destructive">
            Access denied. This client is not managed by your organisation.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link to="/partner/clients" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" /> Back to clients
      </Link>

      <div>
        <h1 className="text-2xl font-bold">{client?.name || '—'}</h1>
        <p className="text-sm text-muted-foreground">{(client as any)?.phone}</p>
      </div>

      <NuseScoreCard
        result={result}
        status={status}
        inquiry={inquiry ?? null}
        onRunInquiry={() => setInquiryOpen(true)}
      />

      <Card>
        <CardContent className="pt-4">
          <h2 className="font-semibold mb-3">Transactions ({txs.length})</h2>
          {txs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No transactions recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {txs.map((tx, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground w-24 flex-shrink-0">{tx.date}</span>
                  <Badge className={`text-xs ${typeBadge(tx.type)}`} variant="outline">
                    {tx.type}
                  </Badge>
                  <span className="font-medium tabular-nums">
                    {tx.amount.toLocaleString()} FCFA
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <h2 className="font-semibold mb-2">Loans</h2>
          <p className="text-sm text-muted-foreground">No loans yet for this client.</p>
        </CardContent>
      </Card>

      <ScoreInquiryDialog
        open={inquiryOpen}
        onOpenChange={setInquiryOpen}
        clientId={id!}
        clientName={client?.name ?? undefined}
        orgId={mfiOrgId ?? ''}
        estimatedScore={result.score}
        onVerified={() => { refetchInquiry(); setInquiryOpen(false); }}
      />
    </div>
  );
}
