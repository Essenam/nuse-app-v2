// Offline write queue backed by IndexedDB (idb-keyval).
// Each pending op is retried when the browser regains connectivity.

import { get, update } from 'idb-keyval';
import type { Json, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export interface PendingFinancialWrite {
  operationId: string;
  kind: 'repayment' | 'contribution' | 'credit_sale';
  payload: { [key: string]: Json | undefined };
}

export interface PendingStockSale {
  saleId: string;
  productId: string;
  qty: number;
  amount: number;
  unitCost: number | null;
  onCredit: boolean;
  date: string;
}

export type PendingOp =
  | { id: string; kind: 'insert'; payload: TablesInsert<'transactions'>; stockSale?: PendingStockSale; createdAt: number; attempts?: number; ownerId?: string }
  | { id: string; kind: 'financial_write'; write: PendingFinancialWrite; createdAt: number; attempts?: number; ownerId?: string }
  | { id: string; kind: 'stock_sale'; sale: PendingStockSale; createdAt: number; attempts?: number; ownerId?: string }
  | { id: string; kind: 'update'; rowId: string; payload: TablesUpdate<'transactions'>; createdAt: number; attempts?: number; ownerId?: string }
  | { id: string; kind: 'delete'; rowId: string; createdAt: number; attempts?: number; ownerId?: string };

const KEY = 'nuse_pending_ops';

// Who is signed in on this phone. Each pending op remembers its owner so that,
// on a shared phone, A's offline sales are never sent with B's session.
let currentOwner: string | null = null;
export function setQueueOwner(userId: string | null) { currentOwner = userId; }

/** May this op be sent with the session of `userId`? Ops from older builds have no owner. */
export function belongsTo(op: PendingOp, userId: string): boolean {
  return !op.ownerId || op.ownerId === userId;
}

export async function getQueue(): Promise<PendingOp[]> {
  return ((await get<PendingOp[]>(KEY)) || []);
}

export async function enqueue(op: PendingOp) {
  const owned = op.ownerId || !currentOwner ? op : { ...op, ownerId: currentOwner };
  await update<PendingOp[]>(KEY, q => [...(q ?? []), owned]);
  emitChange(await queueLength());
}

export async function removeFromQueue(opId: string) {
  await update<PendingOp[]>(KEY, q => (q ?? []).filter(o => o.id !== opId));
  emitChange(await queueLength());
}

// Records a failed attempt on an op so transient server errors are retried a
// bounded number of times instead of being dropped immediately.
export async function bumpAttempts(opId: string): Promise<number> {
  let attempts = 0;
  await update<PendingOp[]>(KEY, q => (q ?? []).map(op => {
    if (op.id !== opId) return op;
    attempts = (op.attempts ?? 0) + 1;
    return { ...op, attempts };
  }));
  return attempts;
}

export async function queueLength(): Promise<number> {
  return (await getQueue()).length;
}

// --- pub/sub so UI can react to queue changes ---
type Listener = (count: number) => void;
const listeners = new Set<Listener>();

export function subscribeQueue(fn: Listener) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emitChange(count: number) {
  listeners.forEach(l => l(count));
}

// Optimistic local id prefix so we can spot pending rows in the UI.
export const PENDING_ID_PREFIX = 'pending_';
export function makePendingId() {
  return PENDING_ID_PREFIX + crypto.randomUUID();
}
export function isPending(id: string) {
  return id.startsWith(PENDING_ID_PREFIX);
}

export function isOffline() {
  return typeof navigator !== 'undefined' && !navigator.onLine;
}
