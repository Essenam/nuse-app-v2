// Watermark overlay shown on every demo screen. Diagonal repeating text including investor name +
// today's date + code so any screenshot/leak is traceable back to the specific person we sent the
// link to. Pointer-events disabled so it doesn't block interaction.

interface DemoWatermarkProps {
  investorName: string;
  code: string;
}

export default function DemoWatermark({ investorName, code }: DemoWatermarkProps) {
  const today = new Date().toLocaleDateString('en-GB');
  const text = `${investorName} • ${code} • ${today} • CONFIDENTIAL`;

  // Repeat the string enough times to fill any screen.
  const row = Array.from({ length: 6 }, () => text).join('   ·   ');
  const rows = Array.from({ length: 30 }, (_, i) => i);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[9998] overflow-hidden select-none"
      style={{ transform: 'rotate(-22deg) scale(1.4)', transformOrigin: 'center' }}
    >
      {rows.map((i) => (
        <div
          key={i}
          className="whitespace-nowrap text-foreground/[0.06] font-semibold tracking-wider"
          style={{ fontSize: '14px', lineHeight: '60px' }}
        >
          {row}
        </div>
      ))}
    </div>
  );
}
