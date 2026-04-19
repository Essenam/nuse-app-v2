// Standalone read-only investor demo. Renders a NUSE-style dashboard with the chosen persona's
// fake data — no Supabase queries, no auth, no real user records ever touched. Bottom nav lets
// investors flip between Home / History / Loans / Learn / You "tabs" entirely client-side.
//
// All actions that would mutate state (Record, Apply for loan, Edit profile) are no-ops that show
// a "Demo mode — read only" toast. Watermark and persona switcher overlay every screen.

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Toaster } from '@/components/ui/toaster';
import {
  Home, History as HistoryIcon, BookOpen, User, Wallet, TrendingUp, TrendingDown,
  CalendarDays, Plus, Mic, Camera, ChevronRight, Sparkles,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { getPersona, resolvedTransactions, type DemoPersona, type PersonaId } from '@/lib/demoPersonas';
import DemoWatermark from '@/components/demo/DemoWatermark';
import DemoNdaGate from '@/components/demo/DemoNdaGate';
import DemoPersonaSwitcher from '@/components/demo/DemoPersonaSwitcher';
import Brand from '@/components/Brand';

type DemoTab = 'home' | 'history' | 'loans' | 'learn' | 'you';

// Display label for an ISO 4217 code. XOF/XAF render as "CFA" (the symbol locals use); the rest fall back to the code.
function currencyLabel(iso: string): string {
  if (iso === 'XOF' || iso === 'XAF') return 'CFA';
  if (iso === 'GHS') return '₵';
  if (iso === 'NGN') return '₦';
  if (iso === 'EUR') return '€';
  if (iso === 'USD') return '$';
  return iso;
}

interface ValidatedCode {
  persona: PersonaId;
  investor_name: string;
  expires_at: string;
  nda_accepted: boolean;
}

export default function Demo() {
  const { code: rawCode } = useParams<{ code: string }>();
  const code = (rawCode ?? '').toUpperCase();
  const [state, setState] = useState<'loading' | 'invalid' | 'nda' | 'ready'>('loading');
  const [errorReason, setErrorReason] = useState<string>('');
  const [validated, setValidated] = useState<ValidatedCode | null>(null);
  const [personaId, setPersonaId] = useState<PersonaId | null>(null);
  const [tab, setTab] = useState<DemoTab>('home');

  // Step 1: validate the code (without accepting NDA — just to check it's real)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!code) { setState('invalid'); setErrorReason('No code provided.'); return; }
      const { data, error } = await supabase.functions.invoke('validate-demo-code', {
        body: { code, acceptNda: false },
      });
      if (cancelled) return;
      if (error || !data || (data as any).error) {
        const reason = (data as any)?.error || 'not_found';
        setErrorReason(
          reason === 'expired' ? 'This demo link has expired. Please contact your host for a fresh link.' :
          reason === 'revoked' ? 'This demo link has been revoked.' :
          reason === 'not_found' ? 'Invalid demo code.' :
          'Could not validate demo link.'
        );
        setState('invalid');
        return;
      }
      const v = data as ValidatedCode;
      setValidated(v);
      setPersonaId(v.persona);
      setState(v.nda_accepted ? 'ready' : 'nda');
    })();
    return () => { cancelled = true; };
  }, [code]);

  const handleAcceptNda = async () => {
    // Re-call validate with acceptNda=true to record consent server-side.
    await supabase.functions.invoke('validate-demo-code', {
      body: { code, acceptNda: true },
    });
    setState('ready');
  };

  if (state === 'loading') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Brand size="md" showWordmark />
          <p className="text-muted-foreground mt-3">Loading preview…</p>
        </div>
      </div>
    );
  }

  if (state === 'invalid') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center space-y-3">
            <div className="text-4xl">🔒</div>
            <h1 className="text-lg font-bold">Preview unavailable</h1>
            <p className="text-sm text-muted-foreground">{errorReason}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (state === 'nda' && validated) {
    return <DemoNdaGate investorName={validated.investor_name} onAccept={handleAcceptNda} />;
  }

  if (!validated || !personaId) return null;

  const persona = getPersona(personaId)!;

  return (
    <div className="min-h-screen bg-background">
      <DemoWatermark investorName={validated.investor_name} code={code} />
      <DemoPersonaSwitcher current={personaId} onChange={(id) => { setPersonaId(id); setTab('home'); }} />

      <div className="pb-24">
        {tab === 'home' && <DemoHome persona={persona} onGotoLoans={() => setTab('loans')} />}
        {tab === 'history' && <DemoHistory persona={persona} />}
        {tab === 'loans' && <DemoLoans persona={persona} />}
        {tab === 'learn' && <DemoLearn />}
        {tab === 'you' && <DemoYou persona={persona} />}
      </div>

      <DemoBottomNav tab={tab} onChange={setTab} />
      <Toaster />
    </div>
  );
}

// ============================================================================
// HOME — mirrors src/pages/Index but with persona data and disabled actions
// ============================================================================
function DemoHome({ persona, onGotoLoans }: { persona: DemoPersona; onGotoLoans: () => void }) {
  const { toast } = useToast();
  const txs = useMemo(() => resolvedTransactions(persona), [persona]);

  const today = new Date().toISOString().slice(0, 10);
  const todayTxs = txs.filter((tx) => tx.date === today);
  const incomeToday = todayTxs.filter((tx) => tx.type === 'income').reduce((s, tx) => s + tx.amount, 0);
  const expensesToday = todayTxs.filter((tx) => tx.type === 'expense').reduce((s, tx) => s + tx.amount, 0);
  const profitToday = incomeToday - expensesToday;

  // Week chart
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
  const weekData = days.map((name, i) => {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    const ds = d.toISOString().slice(0, 10);
    const dt = txs.filter((tx) => tx.date === ds);
    const income = dt.filter((tx) => tx.type === 'income').reduce((s, tx) => s + tx.amount, 0);
    const expenses = dt.filter((tx) => tx.type === 'expense').reduce((s, tx) => s + tx.amount, 0);
    return { name, profit: income - expenses };
  });

  const blocked = () => toast({ title: 'Demo mode — read only', description: 'This is a preview. Recording is disabled.', duration: 2500 });

  return (
    <div className="px-4 pt-4 space-y-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between pr-32">
        <div>
          <p className="text-xs text-muted-foreground">Bonjour</p>
          <h1 className="text-2xl font-bold">{persona.name.split(' ')[0]} {persona.flag}</h1>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <StatCard icon={<TrendingUp className="w-4 h-4 text-success" />} label="Income today" value={`${incomeToday.toLocaleString()}`} sub={currencyLabel(persona.currency)} />
        <StatCard icon={<TrendingDown className="w-4 h-4 text-destructive" />} label="Expenses" value={`${expensesToday.toLocaleString()}`} sub={currencyLabel(persona.currency)} />
        <StatCard icon={<Wallet className="w-4 h-4 text-primary" />} label="Profit" value={`${profitToday.toLocaleString()}`} sub={currencyLabel(persona.currency)} />
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold flex items-center gap-2"><CalendarDays className="w-4 h-4" /> This week</h3>
            <span className="text-xs text-muted-foreground">{persona.daysTracked} days tracked</span>
          </div>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={weekData}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis hide />
              <Tooltip formatter={(v: number) => `${v.toLocaleString()} ${currencyLabel(persona.currency)}`} />
              <Bar dataKey="profit" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
        <CardContent className="pt-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary" />
                <p className="text-xs font-semibold text-primary uppercase tracking-wide">NUSE Score</p>
              </div>
              <p className="text-3xl font-bold mt-1">{persona.nuseScore}</p>
              <p className="text-xs text-muted-foreground capitalize">{persona.nuseTier} tier</p>
            </div>
            <Button size="sm" variant="ghost" onClick={onGotoLoans} className="gap-1">
              View loans <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <ActionTile icon={<Plus />} label="Manual" onClick={blocked} />
        <ActionTile icon={<Mic />} label="Voice" onClick={blocked} />
        <ActionTile icon={<Camera />} label="Photo" onClick={blocked} />
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <Card>
      <CardContent className="pt-3 pb-3 px-3">
        <div className="flex items-center gap-1 mb-1">{icon}<p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p></div>
        <p className="text-base font-bold leading-tight">{value}</p>
        <p className="text-[10px] text-muted-foreground">{sub}</p>
      </CardContent>
    </Card>
  );
}

function ActionTile({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="bg-card border border-border rounded-xl py-4 flex flex-col items-center gap-1.5 hover:bg-accent transition active:scale-95">
      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">{icon}</div>
      <span className="text-xs font-medium">{label}</span>
    </button>
  );
}

// ============================================================================
// HISTORY
// ============================================================================
function DemoHistory({ persona }: { persona: DemoPersona }) {
  const txs = useMemo(() =>
    resolvedTransactions(persona).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 80),
    [persona],
  );

  // Group by date
  const grouped = txs.reduce((acc, tx) => {
    if (!acc[tx.date]) acc[tx.date] = [];
    acc[tx.date].push(tx);
    return acc;
  }, {} as Record<string, typeof txs>);

  return (
    <div className="px-4 pt-4 space-y-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold pr-32">History</h1>
      {Object.entries(grouped).map(([date, dayTxs]) => (
        <div key={date} className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            {new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
          </h3>
          {dayTxs.map((tx) => (
            <Card key={tx.id}>
              <CardContent className="py-3 px-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{tx.description}</p>
                  <p className="text-xs text-muted-foreground capitalize">{tx.category}</p>
                </div>
                <p className={`text-sm font-bold ${tx.type === 'income' ? 'text-success' : 'text-destructive'}`}>
                  {tx.type === 'income' ? '+' : '−'}{tx.amount.toLocaleString()} {currencyLabel(persona.currency)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// LOANS
// ============================================================================
function DemoLoans({ persona }: { persona: DemoPersona }) {
  const { toast } = useToast();
  const blocked = () => toast({ title: 'Demo mode — read only', description: 'Loan applications are disabled in this preview.', duration: 2500 });

  const eligible = persona.daysTracked >= 90;

  return (
    <div className="px-4 pt-4 space-y-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold pr-32">Loans</h1>

      <Card className="bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
        <CardContent className="pt-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">NUSE Score</p>
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <p className="text-4xl font-bold">{persona.nuseScore}</p>
          <p className="text-xs text-muted-foreground capitalize">{persona.nuseTier} tier · {persona.daysTracked} days tracked</p>
          {eligible ? (
            <p className="text-sm pt-2">
              You qualify for <span className="font-bold">{persona.recommendedMin.toLocaleString()}–{persona.recommendedMax.toLocaleString()} {currencyLabel(persona.currency)}</span>
            </p>
          ) : (
            <p className="text-sm pt-2 text-muted-foreground">
              Track {90 - persona.daysTracked} more days to unlock loan offers.
            </p>
          )}
        </CardContent>
      </Card>

      {persona.loans.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Active loans</h3>
          {persona.loans.map((loan, idx) => (
            <Card key={idx}>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{loan.lender_name}</p>
                    <p className="text-xs text-muted-foreground">{loan.loan_term_months} months · {loan.interest_rate}% APR</p>
                  </div>
                  <span className="text-xs bg-success/10 text-success px-2 py-0.5 rounded-full capitalize">{loan.status}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Borrowed</p>
                    <p className="font-bold">{loan.loan_amount.toLocaleString()} {currencyLabel(persona.currency)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Monthly</p>
                    <p className="font-bold">{loan.monthly_payment.toLocaleString()} {currencyLabel(persona.currency)}</p>
                  </div>
                </div>
                <div className="space-y-1.5 pt-1">
                  {loan.payments.map((p) => (
                    <div key={p.payment_number} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Payment {p.payment_number}</span>
                      <span className={
                        p.status === 'paid' ? 'text-success font-semibold' :
                        p.status === 'overdue' ? 'text-destructive font-semibold' :
                        'text-muted-foreground'
                      }>
                        {p.amount.toLocaleString()} {currencyLabel(persona.currency)} · {p.status === 'paid' ? '✓ paid' : p.status}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {eligible && persona.loans.length === 0 && (
        <Card>
          <CardContent className="pt-4 space-y-3">
            <h3 className="text-sm font-semibold">Available offers</h3>
            {[
              { name: 'COFINA Microfinance', rate: 12, min: 50_000, max: 500_000 },
              { name: 'Asusu CIF', rate: 14, min: 30_000, max: 300_000 },
              { name: 'Renaca Bénin', rate: 11, min: 100_000, max: 1_000_000 },
            ].map((l) => (
              <div key={l.name} className="flex items-center justify-between border-t border-border pt-3 first:border-0 first:pt-0">
                <div>
                  <p className="text-sm font-medium">{l.name}</p>
                  <p className="text-xs text-muted-foreground">{l.rate}% APR · {l.min.toLocaleString()}–{l.max.toLocaleString()} {currencyLabel(persona.currency)}</p>
                </div>
                <Button size="sm" variant="outline" onClick={blocked}>Apply</Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================================
// LEARN — minimal placeholder so investors can click the tab
// ============================================================================
function DemoLearn() {
  const lessons = [
    { id: 1, title: 'Why tracking changes everything', mins: 4, done: true },
    { id: 2, title: 'Income vs profit', mins: 6, done: true },
    { id: 3, title: 'Setting prices that work', mins: 5, done: false },
    { id: 4, title: 'Saving for slow weeks', mins: 7, done: false },
    { id: 5, title: 'Borrowing without losing sleep', mins: 8, done: false },
  ];
  return (
    <div className="px-4 pt-4 space-y-3 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold pr-32">Learn</h1>
      <p className="text-sm text-muted-foreground">Voice-narrated lessons in French, English & Ewe.</p>
      {lessons.map((l) => (
        <Card key={l.id}>
          <CardContent className="py-3 px-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${l.done ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground'}`}>
              {l.done ? '✓' : l.id}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">{l.title}</p>
              <p className="text-xs text-muted-foreground">{l.mins} min</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ============================================================================
// YOU
// ============================================================================
function DemoYou({ persona }: { persona: DemoPersona }) {
  return (
    <div className="px-4 pt-4 space-y-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold pr-32">You</h1>

      <Card>
        <CardContent className="pt-4 flex items-center gap-3">
          <div className="text-4xl">{persona.avatar}</div>
          <div className="flex-1">
            <p className="font-bold">{persona.name}</p>
            <p className="text-xs text-muted-foreground">{persona.business}</p>
            <p className="text-xs text-muted-foreground">{persona.city} {persona.flag}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 space-y-2">
          <Row label="Days tracked" value={String(persona.daysTracked)} />
          <Row label="NUSE score" value={String(persona.nuseScore)} />
          <Row label="Tier" value={persona.nuseTier} />
          <Row label="Currency" value={`${currencyLabel(persona.currency)} (${persona.currency})`} />
          <Row label="Language" value={persona.language === 'fr' ? 'Français' : persona.language === 'ee' ? 'Eʋegbe' : 'English'} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4">
          <p className="text-xs text-muted-foreground italic">
            This is a confidential investor preview. All data shown is illustrative.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm border-b border-border pb-2 last:border-0 last:pb-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold capitalize">{value}</span>
    </div>
  );
}

// ============================================================================
// BOTTOM NAV
// ============================================================================
function DemoBottomNav({ tab, onChange }: { tab: DemoTab; onChange: (t: DemoTab) => void }) {
  const items: { id: DemoTab; icon: React.ReactNode; label: string }[] = [
    { id: 'home', icon: <Home className="w-5 h-5" />, label: 'Home' },
    { id: 'history', icon: <HistoryIcon className="w-5 h-5" />, label: 'History' },
    { id: 'loans', icon: <Wallet className="w-5 h-5" />, label: 'Loans' },
    { id: 'learn', icon: <BookOpen className="w-5 h-5" />, label: 'Learn' },
    { id: 'you', icon: <User className="w-5 h-5" />, label: 'You' },
  ];
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-card border-t border-border z-[9997]">
      <div className="max-w-lg mx-auto grid grid-cols-5">
        {items.map((it) => (
          <button
            key={it.id}
            onClick={() => onChange(it.id)}
            className={`flex flex-col items-center justify-center py-2.5 gap-0.5 transition ${
              tab === it.id ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {it.icon}
            <span className="text-[10px] font-medium">{it.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
