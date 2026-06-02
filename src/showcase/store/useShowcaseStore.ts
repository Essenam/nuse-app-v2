import { create } from 'zustand';
import { SEED_TXNS, type Txn } from '../data/transactions';
import { LEARNING_TOPICS } from '../data/learning';
import { GOALS } from '../data/entrepreneur';

type State = {
  txns: Txn[];
  addTxn: (t: Omit<Txn, 'id'>) => void;
  learning: { id: string; progress: number }[];
  setLearningProgress: (id: string, progress: number) => void;
  goals: typeof GOALS;
  bumpGoal: (id: string, amount: number) => void;
};

export const useShowcaseStore = create<State>((set) => ({
  txns: SEED_TXNS,
  addTxn: (t) =>
    set((s) => ({
      txns: [{ ...t, id: `t${Date.now()}` }, ...s.txns],
    })),
  learning: LEARNING_TOPICS.map((t) => ({ id: t.id, progress: t.progress })),
  setLearningProgress: (id, progress) =>
    set((s) => ({
      learning: s.learning.map((l) => (l.id === id ? { ...l, progress } : l)),
    })),
  goals: GOALS,
  bumpGoal: (id, amount) =>
    set((s) => ({
      goals: s.goals.map((g) => (g.id === id ? { ...g, current: Math.min(g.target, g.current + amount) } : g)),
    })),
}));

export const formatGHS = (n: number) =>
  `GHS ${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
