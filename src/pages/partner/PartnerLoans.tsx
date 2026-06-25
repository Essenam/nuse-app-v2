import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import ScoreStatusBadge from '@/components/partner/ScoreStatusBadge';

export default function PartnerLoans() {
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Phase 1: mock single pending loan to demonstrate the guardrail UX
  const mockPending = [
    { id: 'demo-1', borrower: 'Mock client', amount: 150_000, scoreStatus: 'estimated' as const },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Loans</h1>
        <p className="text-sm text-muted-foreground">Pending applications and active loans</p>
      </div>

      {mockPending.map((loan) => (
        <Card key={loan.id}>
          <CardContent className="pt-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium truncate">{loan.borrower}</p>
                <ScoreStatusBadge status={loan.scoreStatus} size="xs" />
              </div>
              <p className="text-xs text-muted-foreground">Requested {loan.amount.toLocaleString()} CFA</p>
            </div>
            <Button size="sm" onClick={() => setConfirmOpen(true)}>Approve</Button>
          </CardContent>
        </Card>
      ))}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Score not verified</AlertDialogTitle>
            <AlertDialogDescription>
              This client's Nuse Score is still an estimate from app activity. Run a Score Inquiry to verify documentation,
              or approve anyway at your own risk.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Run Score Inquiry first</AlertDialogCancel>
            <AlertDialogAction>Approve anyway</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
