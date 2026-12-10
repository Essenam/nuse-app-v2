import { supabase } from '@/integrations/supabase/client';

export type ScoreStatus = 'estimated' | 'verified' | 'expired';

export type InquiryChecklist = {
  id_sighted: boolean;
  business_visited: boolean;
  rosca_verified: boolean;
  supplier_refs: boolean;
  bank_statement: boolean;
};

export const emptyChecklist: InquiryChecklist = {
  id_sighted: false,
  business_visited: false,
  rosca_verified: false,
  supplier_refs: false,
  bank_statement: false,
};

export type ScoreInquiry = {
  id: string;
  client_id: string;
  org_id: string;
  reviewer_id: string;
  reviewer_name: string | null;
  checklist: InquiryChecklist;
  notes: string | null;
  estimated_score_at_review: number;
  verified_score: number;
  status: 'verified' | 'rejected';
  reviewed_at: string;
  valid_until: string;
};

/** Latest verified inquiry for a client, if any. */
export async function getLatestInquiry(clientId: string): Promise<ScoreInquiry | null> {
  const { data, error } = await supabase
    .from('nuse_score_inquiries')
    .select('*')
    .eq('client_id', clientId)
    .eq('status', 'verified')
    .order('reviewed_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? { ...data, checklist: data.checklist as unknown as InquiryChecklist, status: data.status as ScoreInquiry['status'] } : null;
}

/** Resolve current status from latest inquiry. */
export function statusFromInquiry(inquiry: ScoreInquiry | null): ScoreStatus {
  if (!inquiry) return 'estimated';
  const valid = new Date(inquiry.valid_until + 'T23:59:59');
  return valid >= new Date() ? 'verified' : 'expired';
}

export async function createInquiry(args: {
  clientId: string;
  orgId: string;
  reviewerId: string;
  reviewerName?: string;
  checklist: InquiryChecklist;
  notes: string;
  estimatedScoreAtReview: number;
  verifiedScore: number;
}) {
  const { error } = await supabase.from('nuse_score_inquiries').insert({
    client_id: args.clientId,
    org_id: args.orgId,
    reviewer_id: args.reviewerId,
    reviewer_name: args.reviewerName ?? null,
    checklist: { ...args.checklist },
    notes: args.notes,
    estimated_score_at_review: args.estimatedScoreAtReview,
    verified_score: args.verifiedScore,
    status: 'verified',
  });
  if (error) throw error;
}
