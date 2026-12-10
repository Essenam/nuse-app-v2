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
  | { id: string; kind: 'insert'; payload: TablesInsert<'transactions'>; stockSale?: PendingStockSale; createdAt: number; attempts?: number }
  | { id: string; kind: 'financial_write'; write: PendingFinancialWrite; createdAt: number; attempts?: number }
  | { id: string; kind: 'stock_sale'; sale: PendingStockSale; createdAt: number; attempts?: number }
  | { id: string; kind: 'update'; rowId: string; payload: TablesUpdate<'transactions'>; createdAt: number; attempts?: number }
  | { id: string; kind: 'delete'; rowId: string; createdAt: number; attempts?: number };

const KEY = 'nuse_pending_ops';

export async function getQueue(): Promise<PendingOp[]> {
  return ((await get<PendingOp[]>(KEY)) || []);
}

export async function enqueue(op: PendingOp) {
  await update<PendingOp[]>(KEY, q => [...(q ?? []), op]);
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
