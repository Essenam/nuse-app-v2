import { Sparkles, Lock } from 'lucide-react';
import { ScoreBreakdown as SB } from '../data/scoreBreakdown';
import { useShowcaseLang } from '../i18n';

export default function ScoreBreakdownCard({ data: _data, compact }: { data: SB; compact?: boolean }) {
  const { tr } = useShowcaseLang();
  return (
    <div
      className="sc-card p-5"
      style={{ background: 'linear-gradient(135deg, hsl(30 33% 97%), hsl(8 50% 92%))' }}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-1.5">
            <Sparkles size={14} style={{ color: 'var(--sc-primary)' }} />
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--sc-primary)' }}>
              {tr('NUSE Score', 'Score NUSE')}
            </span>
          </div>
          <div className="text-4xl font-bold mt-1 select-none" style={{ color: 'hsla(276, 52%, 22%, 0.35)' }}>
            •••
          </div>
        </div>
        <span
          className="inline-flex items-center gap-1 rounded-full font-bold uppercase tracking-wide px-2 py-0.5 text-[10px]"
          style={{ background: 'hsl(35 80% 92%)', color: 'hsl(35 92% 28%)' }}
        >
          <Lock size={11} /> {tr('Coming soon', 'Bientôt')}
        </span>
      </div>
      <div
        className="pt-3 border-t text-xs"
        style={{ borderColor: 'hsla(276, 52%, 22%, 0.15)', color: 'var(--sc-muted)' }}
      >
        {compact ? (
          <p>{tr('Score model launching with our MFI partners.', 'Modèle de score lancé avec nos partenaires IMF.')}</p>
        ) : (
          <p>
            {tr(
              "We're co-designing the NUSE Score with our MFI partners. Cash-flow, savings, learning, and repayment signals will all feed in — preview unlocks at launch.",
              'Nous co-concevons le Score NUSE avec nos partenaires IMF. Trésorerie, épargne, formation et remboursement nourriront le modèle — aperçu disponible au lancement.',
            )}
          </p>
        )}
      </div>
    </div>
  );
}
