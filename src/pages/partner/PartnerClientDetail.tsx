import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { computeNuseScore } from '@/lib/nuseScore';
import NuseScoreCard from '@/components/loans/NuseScoreCard';
import ScoreInquiryDialog from '@/components/partner/ScoreInquiryDialog';
import { getLatestInquiry, statusFromInquiry } from '@/lib/scoreInquiry';
import { useAuth } from '@/hooks/useAuth';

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

  const { data: txs = [] } = useQuery({
    queryKey: ['mfi-client-tx', id],
    queryFn: async () => {
      const { data } = await supabase.from('transactions').select('type, amount, date').eq('user_id', id!);
      return data ?? [];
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
          <h2 className="font-semibold mb-2">Loans</h2>
          <p className="text-sm text-muted-foreground">No loans yet for this client.</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <h2 className="font-semibold mb-2">Recent transactions</h2>
          {txs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No transactions logged.</p>
          ) : (
            <p className="text-sm text-muted-foreground">{txs.length} transactions tracked.</p>
          )}
        </CardContent>
      </Card>

      {id && mfiOrgId && (
        <ScoreInquiryDialog
          open={inquiryOpen}
          onOpenChange={setInquiryOpen}
          clientId={id}
          clientName={client?.name}
          orgId={mfiOrgId}
          estimatedScore={result.score}
          onVerified={() => refetchInquiry()}
        />
      )}
    </div>
  );
}
