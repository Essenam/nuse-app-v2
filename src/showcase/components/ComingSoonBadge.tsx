import { Sparkles, Wrench, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { useShowcaseLang } from '../i18n';

type Variant = 'soon' | 'dev' | 'preview';

function useVariantLabels() {
  const { tr } = useShowcaseLang();
  return {
    soon: tr('Coming soon', 'Bientôt'),
    dev: tr('In development', 'En développement'),
    preview: tr('Preview', 'Aperçu'),
  } as Record<Variant, string>;
}

const STYLE: Record<Variant, { bg: string; fg: string; Icon: typeof Sparkles }> = {
  soon:    { bg: 'hsl(35 80% 92%)', fg: 'hsl(35 92% 28%)', Icon: Sparkles },
  dev:     { bg: 'hsl(276 30% 95%)', fg: 'hsl(276 52% 22%)', Icon: Wrench },
  preview: { bg: 'hsl(8 50% 86%)', fg: 'hsl(276 52% 22%)', Icon: Eye },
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
  const { tr } = useShowcaseLang();
  const labels = useVariantLabels();
  const m = STYLE[variant];
  const defaultLabel = labels[variant];
  const Icon = m.Icon;
  const pad = size === 'xs' ? 'px-1.5 py-0.5 text-[9px]' : size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[10px]';
  const iconSize = size === 'xs' ? 9 : size === 'md' ? 13 : 11;
  return (
    <span
      title={title || tr(`${defaultLabel} - this will be live in the production release`, `${defaultLabel} — sera actif à la mise en production`)}
      className={`inline-flex items-center gap-1 rounded-full font-bold uppercase tracking-wide ${pad} ${className}`}
      style={{ background: m.bg, color: m.fg }}
    >
      <Icon size={iconSize} /> {label || defaultLabel}
    </span>
  );
}

// Non-hook toast — language read from localStorage so it works outside React tree.
export const comingSoonToast = (what?: string) => {
  const lang = typeof window !== 'undefined' ? localStorage.getItem('nuse_showcase_lang') : 'en';
  const isFr = lang === 'fr';
  const subject = what || (isFr ? 'Cette action' : 'This action');
  toast.info(isFr ? `${subject} — bientôt disponible` : `${subject} - coming soon`, {
    description: isFr ? 'Sera actif à la mise en production.' : 'This will be live in the production release.',
  });
};
