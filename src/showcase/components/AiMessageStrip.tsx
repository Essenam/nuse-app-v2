import { Lightbulb } from 'lucide-react';
import { useShowcaseLang } from '../i18n';

export default function AiMessageStrip({ messages }: { messages: string[] }) {
  const { tr } = useShowcaseLang();
  return (
    <div
      className="rounded-2xl p-4 flex gap-3"
      style={{ background: 'linear-gradient(135deg,hsl(276 52% 22%),hsl(276 52% 32%))', color: '#fff' }}
    >
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
        style={{ background: 'rgba(216,151,137,.25)' }}
      >
        <Lightbulb size={18} style={{ color: 'var(--sc-gold)' }} />
      </div>
      <div className="flex-1 space-y-1.5">
        <div className="text-[11px] uppercase tracking-wider opacity-80">
          {tr('Your business insights', 'Vos analyses business')}
        </div>
        {messages.map((m, i) => (
          <p key={i} className="text-sm leading-snug">
            {m}
          </p>
        ))}
      </div>
    </div>
  );
}
