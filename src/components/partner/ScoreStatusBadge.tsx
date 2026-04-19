import { CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { ScoreStatus } from '@/lib/scoreInquiry';

const COPY: Record<ScoreStatus, { label: string; tip: string; cls: string; Icon: typeof CheckCircle2 }> = {
  estimated: {
    label: 'Estimated',
    tip: 'Estimated from app activity only. Run a Score Inquiry to verify with documentation.',
    cls: 'bg-warning/15 text-warning border-warning/30',
    Icon: AlertCircle,
  },
  verified: {
    label: 'Verified',
    tip: 'Verified by a loan officer with supporting documentation.',
    cls: 'bg-success/15 text-success border-success/30',
    Icon: CheckCircle2,
  },
  expired: {
    label: 'Expired',
    tip: 'Verification has expired (valid 90 days). Re-verify before approving new loans.',
    cls: 'bg-destructive/10 text-destructive border-destructive/30',
    Icon: Clock,
  },
};

export default function ScoreStatusBadge({ status, size = 'sm' }: { status: ScoreStatus; size?: 'sm' | 'xs' }) {
  const { label, tip, cls, Icon } = COPY[status];
  const padding = size === 'xs' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-xs';
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={`inline-flex items-center gap-1 rounded-full border font-medium ${padding} ${cls}`}>
          <Icon className="w-3 h-3" />
          {label}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[220px] text-xs">{tip}</TooltipContent>
    </Tooltip>
  );
}
