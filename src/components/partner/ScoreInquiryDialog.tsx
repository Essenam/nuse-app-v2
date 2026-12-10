import { errorMessage, type ToastFn } from '@/lib/errors';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { createInquiry, emptyChecklist, type InquiryChecklist } from '@/lib/scoreInquiry';
import { useAuth } from '@/hooks/useAuth';
import { ShieldCheck } from 'lucide-react';

const ITEMS: { key: keyof InquiryChecklist; label: string }[] = [
  { key: 'id_sighted', label: 'ID document sighted' },
  { key: 'business_visited', label: 'Business location visited / confirmed' },
  { key: 'rosca_verified', label: 'ROSCA membership verified with group leader' },
  { key: 'supplier_refs', label: 'At least 2 supplier references confirmed' },
  { key: 'bank_statement', label: 'Bank / MoMo statement reviewed (if available)' },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  clientName?: string;
  orgId: string;
  estimatedScore: number;
  onVerified?: () => void;
}

export default function ScoreInquiryDialog({
  open, onOpenChange, clientId, clientName, orgId, estimatedScore, onVerified,
}: Props) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [checklist, setChecklist] = useState<InquiryChecklist>(emptyChecklist);
  const [notes, setNotes] = useState('');
  const [verifiedScore, setVerifiedScore] = useState<number>(estimatedScore);
  const [submitting, setSubmitting] = useState(false);

  const checkedCount = Object.values(checklist).filter(Boolean).length;
  const canSubmit = checkedCount >= 2 && verifiedScore >= 0 && verifiedScore <= 850;

  const handleSubmit = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      await createInquiry({
        clientId,
        orgId,
        reviewerId: user.id,
        reviewerName: profile?.name,
        checklist,
        notes,
        estimatedScoreAtReview: estimatedScore,
        verifiedScore,
      });
      toast({ title: 'Score verified', description: `Valid for 90 days.` });
      onVerified?.();
      onOpenChange(false);
      // reset
      setChecklist(emptyChecklist);
      setNotes('');
      setVerifiedScore(estimatedScore);
    } catch (err: unknown) {
      toast({ title: 'Could not save', description: errorMessage(err), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            Run Score Inquiry
          </DialogTitle>
          <DialogDescription>
            {clientName ? `Verify ${clientName}'s` : "Verify the client's"} Nuse Score with supporting documentation.
            Verifications are valid for 90 days.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Verification checklist</p>
            {ITEMS.map((item) => (
              <label key={item.key} className="flex items-start gap-2 text-sm cursor-pointer">
                <Checkbox
                  checked={checklist[item.key]}
                  onCheckedChange={(v) =>
                    setChecklist((prev) => ({ ...prev, [item.key]: !!v }))
                  }
                  className="mt-0.5"
                />
                <span>{item.label}</span>
              </label>
            ))}
            <p className="text-xs text-muted-foreground">Tick at least 2 items to verify.</p>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Officer notes</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observations, references, anything noteworthy…"
              rows={3}
            />
          </div>

          <div className="bg-muted/40 rounded-lg p-3 space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-muted-foreground">App-estimated score</span>
              <span className="text-sm font-semibold">{estimatedScore} / 850</span>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Verified score (override allowed)</label>
              <Input
                type="number"
                min={0}
                max={850}
                value={verifiedScore}
                onChange={(e) => setVerifiedScore(Math.max(0, Math.min(850, Number(e.target.value) || 0)))}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || submitting}>
            {submitting ? 'Saving…' : 'Mark as Verified'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
