import { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';

const STORAGE_KEY = 'mfi_score_disclaimer_dismissed';

export default function ScoreDisclaimerBanner() {
  const [dismissed, setDismissed] = useState(() =>
    typeof window !== 'undefined' && sessionStorage.getItem(STORAGE_KEY) === '1'
  );
  if (dismissed) return null;
  return (
    <div className="bg-warning/10 border border-warning/30 text-warning-foreground rounded-lg px-3 py-2 flex items-start gap-2 text-xs">
      <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
      <p className="flex-1 text-foreground/80">
        <span className="font-medium text-foreground">Nuse Scores shown are estimates</span> from in-app activity.
        Run a Score Inquiry to verify with documentation before approving a loan.
      </p>
      <button
        onClick={() => {
          sessionStorage.setItem(STORAGE_KEY, '1');
          setDismissed(true);
        }}
        className="text-muted-foreground hover:text-foreground"
        aria-label="Dismiss"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
