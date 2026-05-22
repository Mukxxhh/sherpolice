/**
 * Offline mutation queue (IndexedDB) — Phase 8 foundation.
 * Flushes to POST /api/v1/sync/batch when back online.
 */

import { openDB, type IDBPDatabase } from "idb";

export type QueuedMutation = {
  id: string;
  path: string;
  method: string;
  body: string;
  createdAt: number;
};

const DB_NAME = "sher-offline";
const STORE = "queue";

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function enqueueMutation(
  path: string,
  method: string,
  body: unknown,
): Promise<void> {
  const db = await getDb();
  const item: QueuedMutation = {
    id: crypto.randomUUID(),
    path,
    method,
    body: JSON.stringify(body),
    createdAt: Date.now(),
  };
  await db.put(STORE, item);
}

export async function listQueued(): Promise<QueuedMutation[]> {
  const db = await getDb();
  return db.getAll(STORE);
}

export async function clearQueued(ids: string[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(STORE, "readwrite");
  await Promise.all(ids.map((id) => tx.store.delete(id)));
  await tx.done;
}

export async function flushQueue(
  fetchFn: (path: string, init: RequestInit) => Promise<Response>,
): Promise<{ flushed: number; failed: number }> {
  const items = await listQueued();
  if (!items.length) return { flushed: 0, failed: 0 };
  const res = await fetchFn("/api/v1/sync/batch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mutations: items }),
  });
  if (!res.ok) return { flushed: 0, failed: items.length };
  await clearQueued(items.map((i) => i.id));
  return { flushed: items.length, failed: 0 };
}
