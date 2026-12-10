import { useQuery } from '@tanstack/react-query';
import { MessageCircle, Phone } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { t } from '@/lib/i18n';
import { buildWhatsAppLink } from '@/lib/whatsapp';
import { SpeakButton } from '@/components/SpeakButton';
import { useAuth } from '@/hooks/useAuth';

export function useSupportWhatsapp() {
  return useQuery({
    queryKey: ['support_whatsapp'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_support_whatsapp');
      if (error) throw error;
      return (data as string | null) ?? null;
    },
    staleTime: 1000 * 60 * 30,
  });
}

export function WhatsAppHelpButton({ className = '' }: { className?: string }) {
  const { data: number } = useSupportWhatsapp();
  const { profile } = useAuth();
  if (!number) return null;
  const msg = t('waHelpGreeting', { name: profile?.name || '' });
  const digits = number.replace(/[^\d+]/g, '');
  return (
    <div className={className}>
      <div className="flex items-center gap-2">
        <a
          href={buildWhatsAppLink(number, msg)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-2 h-14 rounded-xl bg-success text-success-foreground font-semibold text-base shadow-sm active:scale-[0.98] transition"
        >
          <MessageCircle className="w-6 h-6" />
          {t('waHelpButton')}
        </a>
        <SpeakButton textKey="waHelpAudio" />
      </div>
      <a href={`tel:${digits}`} className="mt-2 flex items-center justify-center gap-1.5 text-sm text-muted-foreground underline min-h-[44px]">
        <Phone className="w-4 h-4" /> {t('waNoWhatsapp')}
      </a>
    </div>
  );
}
