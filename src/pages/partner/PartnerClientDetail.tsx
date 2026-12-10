import { useParams, Link } from 'react-router-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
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
import { getTransactionOverview, getTransactionPage } from '@/lib/api';
import { HISTORY_PAGE_SIZE, countEntries } from '@/lib/pagination';
import { Button } from '@/components/ui/button';

function typeBadge(type: string) {
  const map: Record<string, string> = {
    sale: 'bg-success/10 text-success ',
    expense: 'bg-destructive/10 text-destructive ',
    savings: 'bg-primary/10 text-primary ',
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
      if (!id) return null;
      const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: overview = [] } = useQuery({
    queryKey: ['mfi-client-overview', id],
    queryFn: () => id ? getTransactionOverview(id) : Promise.resolve([]),
    enabled: !!id,
  });

  const { data: pages, fetchNextPage, hasNextPage, isFetchingNextPage, isError } = useInfiniteQuery({
    queryKey: ['mfi-client-tx', id],
    queryFn: ({ pageParam }) => id ? getTransactionPage(id, pageParam) : Promise.resolve([]),
    initialPageParam: 0,
    getNextPageParam: (last, all) => last.length === HISTORY_PAGE_SIZE ? all.length * HISTORY_PAGE_SIZE : undefined,
    enabled: !!id,
  });
  const txs = pages?.pages.flat() ?? [];

  const { data: inquiry, refetch: refetchInquiry } = useQuery({
    queryKey: ['mfi-client-inquiry', id],
    queryFn: () => id ? getLatestInquiry(id) : Promise.resolve(null),
    enabled: !!id,
  });

  const result = computeNuseScore(overview);
  const status = statusFromInquiry(inquiry ?? null);
  if (!id) return null;

  // Security: verify this client is managed by the logged-in MFI
  const unauthorized = client && mfiOrgId && client.mfi_id !== mfiOrgId;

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
        <p className="text-sm text-muted-foreground">{client?.phone}</p>
      </div>

      <NuseScoreCard
        result={result}
        status={status}
        inquiry={inquiry ?? null}
        onRunInquiry={() => setInquiryOpen(true)}
      />

      <Card>
        <CardContent className="pt-4">
          <h2 className="font-semibold mb-3">Transactions ({countEntries(overview)})</h2>
          {txs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No transactions recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {txs.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between text-sm">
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
          {isError && <p className="text-sm text-destructive mt-3">Could not load transactions. Please try again.</p>}
          {hasNextPage && <Button variant="outline" className="mt-3" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>Load more</Button>}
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
        clientId={id}
        clientName={client?.name ?? undefined}
        orgId={mfiOrgId ?? ''}
        estimatedScore={result.score}
        onVerified={() => { refetchInquiry(); setInquiryOpen(false); }}
      />
    </div>
  );
}
