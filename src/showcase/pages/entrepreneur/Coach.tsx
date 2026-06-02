import { useState } from 'react';
import { COACH_ANSWERS, COACH_SUGGESTIONS } from '../../data/coach';
import { Send, Sparkles } from 'lucide-react';
import ComingSoonBadge from '../../components/ComingSoonBadge';

type Msg = { role: 'user' | 'coach'; text: string };

export default function Coach() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'coach',
      text: `Hi Ama 👋 I'm your Nuse coach. Ask me anything about your business — I'll use your numbers to answer.`,
    },
  ]);
  const [input, setInput] = useState('');

  const send = (q: string) => {
    if (!q.trim()) return;
    const answer = COACH_ANSWERS[q] ||
      'I can help with that — try one of the suggestions below for a detailed answer based on your numbers.';
    setMessages((m) => [...m, { role: 'user', text: q }, { role: 'coach', text: answer }]);
    setInput('');
  };

  return (
    <div className="flex flex-col h-full min-h-[80vh]">
      <header className="p-4 pb-2">
        <h1 className="text-xl font-bold flex items-center gap-2 flex-wrap">
          <Sparkles size={18} style={{ color: 'var(--sc-gold)' }} /> AI Business Coach
          <ComingSoonBadge variant="preview" size="xs" />
        </h1>
        <p className="text-xs" style={{ color: 'var(--sc-muted)' }}>
          Answers based on your live business data.
        </p>
      </header>

      <div className="flex-1 px-4 py-2 space-y-2">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className="max-w-[85%] px-3 py-2 rounded-2xl text-sm"
              style={{
                background: m.role === 'user' ? 'var(--sc-primary)' : '#fff',
                color: m.role === 'user' ? '#fff' : 'var(--sc-ink)',
                border: m.role === 'coach' ? '1px solid var(--sc-line)' : 'none',
              }}
            >
              {m.text}
            </div>
          </div>
        ))}
      </div>

      <div className="px-4 pb-2 flex flex-wrap gap-1.5">
        {COACH_SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => send(s)}
            className="text-[11px] px-2.5 py-1 rounded-full font-medium"
            style={{ background: 'var(--sc-primary-50)', color: 'var(--sc-primary)' }}
          >
            {s}
          </button>
        ))}
      </div>

      <form
        className="p-3 border-t flex gap-2"
        style={{ borderColor: 'var(--sc-line)', background: '#fff' }}
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your coach…"
          className="flex-1 px-3 py-2 rounded-full border outline-none text-sm"
          style={{ borderColor: 'var(--sc-line)' }}
        />
        <button
          type="submit"
          className="w-10 h-10 rounded-full flex items-center justify-center"
          style={{ background: 'var(--sc-primary)', color: '#fff' }}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
