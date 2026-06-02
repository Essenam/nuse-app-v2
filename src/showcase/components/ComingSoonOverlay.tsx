import { ReactNode } from 'react';
import ComingSoonBadge from './ComingSoonBadge';

export default function ComingSoonOverlay({
  children,
  variant = 'dev',
  message = 'This module is in development - illustrative preview shown below.',
}: {
  children: ReactNode;
  variant?: 'soon' | 'dev' | 'preview';
  message?: string;
}) {
  return (
    <div className="relative">
      <div
        className="absolute inset-0 z-10 pointer-events-none rounded-2xl"
        style={{ background: 'linear-gradient(180deg, rgba(244,243,238,0) 0%, rgba(244,243,238,.35) 100%)' }}
      />
      <div className="relative z-20 mb-3 flex items-center gap-2">
        <ComingSoonBadge variant={variant} />
        <span className="text-xs" style={{ color: 'var(--sc-muted)' }}>{message}</span>
      </div>
      <div>{children}</div>
    </div>
  );
}
