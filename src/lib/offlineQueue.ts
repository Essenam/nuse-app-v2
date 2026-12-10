// Offline write queue backed by IndexedDB (idb-keyval).
// Each pending op is retried when the browser regains connectivity.

import { get, set, del } from 'idb-keyval';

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
  | { id: string; kind: 'insert'; payload: any; stockSale?: PendingStockSale; createdAt: number; attempts?: number }
  | { id: string; kind: 'stock_sale'; sale: PendingStockSale; createdAt: number; attempts?: number }
  | { id: string; kind: 'update'; rowId: string; payload: any; createdAt: number; attempts?: number }
  | { id: string; kind: 'delete'; rowId: string; createdAt: number; attempts?: number };

const KEY = 'nuse_pending_ops';

export async function getQueue(): Promise<PendingOp[]> {
  return ((await get<PendingOp[]>(KEY)) || []);
}

async function saveQueue(q: PendingOp[]) {
  if (q.length === 0) await del(KEY);
  else await set(KEY, q);
}

export async function enqueue(op: PendingOp) {
  const q = await getQueue();
  q.push(op);
  await saveQueue(q);
  emitChange(q.length);
}

export async function removeFromQueue(opId: string) {
  const q = (await getQueue()).filter(o => o.id !== opId);
  await saveQueue(q);
  emitChange(q.length);
}

// Records a failed attempt on an op so transient server errors are retried a
// bounded number of times instead of being dropped immediately.
export async function bumpAttempts(opId: string): Promise<number> {
  const q = await getQueue();
  const op = q.find(o => o.id === opId);
  if (!op) return 0;
  op.attempts = (op.attempts ?? 0) + 1;
  await saveQueue(q);
  return op.attempts;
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
