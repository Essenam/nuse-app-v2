import { Sparkles, Wrench, Eye } from 'lucide-react';
import { toast } from 'sonner';

type Variant = 'soon' | 'dev' | 'preview';

const MAP: Record<Variant, { label: string; bg: string; fg: string; Icon: typeof Sparkles }> = {
  soon:    { label: 'Coming soon',    bg: '#fbeed2', fg: '#8a5b14', Icon: Sparkles },
  dev:     { label: 'In development', bg: '#e7eeec', fg: '#09423A', Icon: Wrench },
  preview: { label: 'Preview',        bg: '#ece3c6', fg: '#6b4f12', Icon: Eye },
};

export default function ComingSoonBadge({
  variant = 'soon',
  size = 'sm',
  label,
  title,
  className = '',
}: {
  variant?: Variant;
  size?: 'xs' | 'sm' | 'md';
  label?: string;
  title?: string;
  className?: string;
}) {
  const m = MAP[variant];
  const Icon = m.Icon;
  const pad = size === 'xs' ? 'px-1.5 py-0.5 text-[9px]' : size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[10px]';
  const iconSize = size === 'xs' ? 9 : size === 'md' ? 13 : 11;
  return (
    <span
      title={title || `${m.label} — this will be live in the production release`}
      className={`inline-flex items-center gap-1 rounded-full font-bold uppercase tracking-wide ${pad} ${className}`}
      style={{ background: m.bg, color: m.fg }}
    >
      <Icon size={iconSize} /> {label || m.label}
    </span>
  );
}

export const comingSoonToast = (what?: string) =>
  toast.info(`${what || 'This action'} — coming soon`, {
    description: 'This will be live in the production release.',
  });
