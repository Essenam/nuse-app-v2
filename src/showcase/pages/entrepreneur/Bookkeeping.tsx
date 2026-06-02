import { useState } from 'react';
import { useShowcaseStore, formatGHS } from '../../store/useShowcaseStore';
import { CATEGORY_BY_TYPE, type TxnType } from '../../data/transactions';
import { Plus, Keyboard, Mic, Camera } from 'lucide-react';
import ComingSoonBadge, { comingSoonToast } from '../../components/ComingSoonBadge';

type EntryMode = 'manual' | 'voice' | 'photo';

const ENTRY_MODES: { id: EntryMode; label: string; icon: typeof Keyboard; soon?: boolean }[] = [
  { id: 'manual', label: 'Manual', icon: Keyboard },
  { id: 'voice', label: 'Voice', icon: Mic, soon: true },
  { id: 'photo', label: 'Photo', icon: Camera, soon: true },
];

const TYPES: { id: TxnType; label: string }[] = [
  { id: 'sale', label: 'Sale' },
  { id: 'expense', label: 'Expense' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'payroll', label: 'Payroll' },
  { id: 'utility', label: 'Utility' },
];

export default function Bookkeeping() {
  const { txns, addTxn } = useShowcaseStore();
  const [entryMode, setEntryMode] = useState<EntryMode>('manual');
  const [type, setType] = useState<TxnType>('sale');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORY_BY_TYPE.sale[0]);
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const totals = txns.reduce(
    (acc, t) => {
      if (t.type === 'sale') acc.revenue += t.amount;
      else acc.expense += t.amount;
      return acc;
    },
    { revenue: 0, expense: 0 }
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;
    addTxn({ type, amount: Number(amount), category, description, date });
    setAmount('');
    setDescription('');
  };

  return (
    <div className="p-4 space-y-4 pb-6">
      <h1 className="text-xl font-bold">Bookkeeping</h1>

      <div>
        <div className="text-[10px] uppercase font-bold mb-1.5" style={{ color: 'var(--sc-muted)' }}>
          How would you like to add?
        </div>
        <div className="grid grid-cols-3 gap-2">
          {ENTRY_MODES.map((m) => {
            const active = entryMode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => {
                  if (m.soon) {
                    comingSoonToast(`${m.label} entry`);
                    return;
                  }
                  setEntryMode(m.id);
                }}
                className="relative sc-card p-3 flex flex-col items-center gap-1 transition-all"
                style={{
                  background: active ? 'var(--sc-primary)' : '#fff',
                  color: active ? '#fff' : 'var(--sc-ink)',
                  borderColor: active ? 'var(--sc-primary)' : 'var(--sc-line)',
                }}
              >
                <m.icon size={20} />
                <span className="text-xs font-semibold">{m.label}</span>
                {m.soon && (
                  <span className="absolute -top-1.5 -right-1.5">
                    <ComingSoonBadge variant="soon" size="xs" label="Soon" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="sc-card p-3">
          <div className="text-[10px] uppercase font-semibold" style={{ color: 'var(--sc-muted)' }}>
            Revenue
          </div>
          <div className="text-base font-bold">{formatGHS(totals.revenue)}</div>
        </div>
        <div className="sc-card p-3">
          <div className="text-[10px] uppercase font-semibold" style={{ color: 'var(--sc-muted)' }}>
            Expenses
          </div>
          <div className="text-base font-bold">{formatGHS(totals.expense)}</div>
        </div>
        <div className="sc-card p-3">
          <div className="text-[10px] uppercase font-semibold" style={{ color: 'var(--sc-muted)' }}>
            Profit
          </div>
          <div className="text-base font-bold" style={{ color: 'var(--sc-success)' }}>
            {formatGHS(totals.revenue - totals.expense)}
          </div>
        </div>
      </div>

      <form className="sc-card p-4 space-y-3" onSubmit={submit}>
        <div className="flex gap-1 overflow-x-auto -mx-1 px-1">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setType(t.id);
                setCategory(CATEGORY_BY_TYPE[t.id][0]);
              }}
              className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap"
              style={{
                background: type === t.id ? 'var(--sc-primary)' : 'var(--sc-primary-50)',
                color: type === t.id ? '#fff' : 'var(--sc-primary)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Amount (GHS)">
            <input
              type="number"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border outline-none"
              style={{ borderColor: 'var(--sc-line)' }}
            />
          </Field>
          <Field label="Date">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border outline-none"
              style={{ borderColor: 'var(--sc-line)' }}
            />
          </Field>
        </div>
        <Field label="Category">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border outline-none"
            style={{ borderColor: 'var(--sc-line)' }}
          >
            {CATEGORY_BY_TYPE[type].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Description">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional note"
            className="w-full px-3 py-2 rounded-lg border outline-none"
            style={{ borderColor: 'var(--sc-line)' }}
          />
        </Field>
        <button className="sc-btn w-full flex items-center justify-center gap-2">
          <Plus size={16} /> Record transaction
        </button>
      </form>

      <div>
        <h2 className="text-sm font-bold mb-2 uppercase tracking-wide" style={{ color: 'var(--sc-muted)' }}>
          Transaction history
        </h2>
        <div className="sc-card divide-y" style={{ borderColor: 'var(--sc-line)' }}>
          {txns.slice(0, 30).map((t) => (
            <div key={t.id} className="p-3 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">{t.description || t.category}</div>
                <div className="text-[11px]" style={{ color: 'var(--sc-muted)' }}>
                  {t.date} · {t.category}
                </div>
              </div>
              <div
                className="text-sm font-bold"
                style={{ color: t.type === 'sale' ? 'var(--sc-success)' : 'var(--sc-ink)' }}
              >
                {t.type === 'sale' ? '+' : '−'}
                {formatGHS(t.amount)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--sc-muted)' }}>
        {label}
      </span>
      {children}
    </label>
  );
}
