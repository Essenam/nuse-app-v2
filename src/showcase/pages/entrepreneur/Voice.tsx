import { useState } from 'react';
import { Mic, Check } from 'lucide-react';
import { useShowcaseStore, formatGHS } from '../../store/useShowcaseStore';
import ComingSoonBadge from '../../components/ComingSoonBadge';

const SAMPLES = [
  { text: 'I sold 500 cedis of packaging products today.', type: 'sale' as const, amount: 500, category: 'Sales Revenue' },
  { text: 'I spent 120 cedis on transportation.', type: 'expense' as const, amount: 120, category: 'Transportation' },
  { text: 'Paid 4200 cedis for staff wages this week.', type: 'payroll' as const, amount: 4200, category: 'Wages' },
  { text: 'Bought 2800 cedis of recycled fibre.', type: 'inventory' as const, amount: 2800, category: 'Raw Materials' },
];

type Stage = 'idle' | 'listening' | 'transcribed' | 'recorded';

export default function Voice() {
  const [stage, setStage] = useState<Stage>('idle');
  const [pick, setPick] = useState(SAMPLES[0]);
  const { addTxn } = useShowcaseStore();

  const start = () => {
    const next = SAMPLES[Math.floor(Math.random() * SAMPLES.length)];
    setPick(next);
    setStage('listening');
    setTimeout(() => setStage('transcribed'), 1800);
  };

  const confirm = () => {
    addTxn({
      type: pick.type,
      amount: pick.amount,
      category: pick.category,
      description: 'Recorded by Nuse Voice',
      date: new Date().toISOString().slice(0, 10),
    });
    setStage('recorded');
    setTimeout(() => setStage('idle'), 2000);
  };

  return (
    <div className="p-4 pb-6 flex flex-col items-center min-h-[80vh]">
      <div className="text-center mt-2">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <h1 className="text-xl font-bold">Nuse Voice</h1>
          <ComingSoonBadge variant="dev" size="xs" />
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--sc-muted)' }}>
          Speak in English, French or Ewe — your sale or expense becomes a clean book entry.
        </p>
      </div>

      <button
        onClick={start}
        disabled={stage === 'listening'}
        className="mt-10 w-32 h-32 rounded-full flex items-center justify-center transition-all"
        style={{
          background:
            stage === 'listening'
              ? 'radial-gradient(circle,#0b574c,#062925)'
              : 'linear-gradient(135deg,#09423A,#0c5a4e)',
          color: '#fff',
          boxShadow: stage === 'listening' ? '0 0 0 12px rgba(9,66,58,.15)' : '0 12px 30px rgba(9,66,58,.35)',
          animation: stage === 'listening' ? 'sc-pulse 1.2s infinite' : 'none',
        }}
      >
        <Mic size={48} />
      </button>
      <style>{`@keyframes sc-pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.05)} }`}</style>

      <div className="mt-6 text-sm font-medium" style={{ color: 'var(--sc-muted)' }}>
        {stage === 'idle' && 'Tap to record'}
        {stage === 'listening' && 'Listening…'}
        {stage === 'transcribed' && 'Review and confirm'}
        {stage === 'recorded' && '✓ Recorded'}
      </div>

      {(stage === 'transcribed' || stage === 'recorded') && (
        <div className="w-full mt-6 space-y-3">
          <div className="sc-card p-4">
            <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--sc-muted)' }}>
              You said
            </div>
            <p className="mt-1 text-sm italic">"{pick.text}"</p>
          </div>
          <div className="sc-card p-4">
            <div className="text-[10px] uppercase font-bold" style={{ color: 'var(--sc-muted)' }}>
              Nuse understood
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div>
                <div className="text-xs" style={{ color: 'var(--sc-muted)' }}>
                  {pick.category}
                </div>
                <div className="text-lg font-bold">{formatGHS(pick.amount)}</div>
              </div>
              <span
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase"
                style={{
                  background: pick.type === 'sale' ? '#e3f4ec' : 'var(--sc-gold-soft)',
                  color: pick.type === 'sale' ? 'var(--sc-success)' : 'var(--sc-primary)',
                }}
              >
                {pick.type}
              </span>
            </div>
          </div>
          {stage === 'transcribed' ? (
            <button className="sc-btn w-full flex items-center justify-center gap-2" onClick={confirm}>
              <Check size={16} /> Confirm & record
            </button>
          ) : (
            <div
              className="rounded-xl p-3 text-center text-sm font-semibold"
              style={{ background: '#e3f4ec', color: 'var(--sc-success)' }}
            >
              ✓ Transaction successfully recorded
            </div>
          )}
        </div>
      )}
    </div>
  );
}
