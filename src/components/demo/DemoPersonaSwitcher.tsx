// Persona switcher pill in the top corner of demo views. Lets investors flip between Aïcha, Fatou,
// and Mariam without leaving the demo so they can see the full range of our user base.

import { PERSONA_LIST, type PersonaId } from '@/lib/demoPersonas';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface DemoPersonaSwitcherProps {
  current: PersonaId;
  onChange: (id: PersonaId) => void;
}

export default function DemoPersonaSwitcher({ current, onChange }: DemoPersonaSwitcherProps) {
  const [open, setOpen] = useState(false);
  const currentP = PERSONA_LIST.find((p) => p.id === current)!;

  return (
    <div className="fixed top-3 right-3 z-[9999]">
      <button
        onClick={() => setOpen((v) => !v)}
        className="bg-card border border-border shadow-lg rounded-full pl-2 pr-3 py-1.5 flex items-center gap-2 text-xs font-medium hover:bg-accent transition"
      >
        <span className="text-base">{currentP.avatar}</span>
        <span className="hidden sm:inline">{currentP.name.split(' ')[0]}</span>
        <span className="sm:hidden">{currentP.flag}</span>
        <ChevronDown className="w-3 h-3" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0" onClick={() => setOpen(false)} />
          <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-xl overflow-hidden w-72 z-10">
            <div className="px-3 py-2 text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
              Demo persona
            </div>
            {PERSONA_LIST.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  onChange(p.id);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 hover:bg-accent flex items-start gap-3 border-b last:border-0 border-border ${
                  p.id === current ? 'bg-accent/50' : ''
                }`}
              >
                <span className="text-2xl">{p.avatar}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold flex items-center gap-1.5">
                    {p.name} <span className="text-xs">{p.flag}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">{p.business}</div>
                  <div className="text-[10px] text-primary mt-0.5">{p.story}</div>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
