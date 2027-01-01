const DB_NAME = 'charghad_admin_cache_db';
const STORE_NAME = 'sections';
const DB_VERSION = 2;
const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes max stale window
const BROADCAST_CHANNEL = 'charghad_admin_cache_sync';

function getCacheScope(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'default').replace(/\/+$/, '');
    const rawUser = window.localStorage.getItem('charghad_user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser) as { id?: string; role?: string };
      if (parsed?.id) {
        return `${apiBase}::${parsed.id}::${parsed.role || 'USER'}`;
      }
    }
    return `${apiBase}::anon`;
  } catch {
    return 'default::anon';
  }
}

function scopedKey(key: string): string {
  return `${getCacheScope()}::${key}`;
}

function broadcastInvalidation(key: string | '*'): void {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
  try {
    const ch = new BroadcastChannel(BROADCAST_CHANNEL);
    ch.postMessage({ type: 'invalidate', key, scope: getCacheScope(), ts: Date.now() });
    ch.close();
  } catch {
    // Ignore BroadcastChannel errors
  }
}

export function subscribeAdminCacheInvalidation(handler: (key: string | '*') => void): () => void {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return () => {};
  try {
    const ch = new BroadcastChannel(BROADCAST_CHANNEL);
    ch.onmessage = (evt: MessageEvent<{ type?: string; key?: string; scope?: string }>) => {
      if (evt.data?.type === 'invalidate' && evt.data.scope === getCacheScope() && evt.data.key) {
        handler(evt.data.key);
      }
    };
    return () => ch.close();
  } catch {
    return () => {};
  }
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (db.objectStoreNames.contains(STORE_NAME)) {
          db.deleteObjectStore(STORE_NAME);
        }
        db.createObjectStore(STORE_NAME);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function readAdminCacheSection<T>(key: string, maxAgeMs: number = DEFAULT_TTL_MS): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  const fullKey = scopedKey(key);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(fullKey);
      req.onsuccess = () => {
        const record = req.result as { data?: T; ts?: number } | undefined;
        if (!record || !('data' in record)) {
          resolve(null);
          return;
        }
        if (typeof record.ts !== 'number' || Date.now() - record.ts > maxAgeMs) {
          resolve(null);
          return;
        }
        resolve(record.data as T);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeAdminCacheSection(key: string, data: unknown): Promise<void> {
  const db = await openDb();
  if (!db) return;
  const fullKey = scopedKey(key);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({ data, ts: Date.now() }, fullKey);
      tx.oncomplete = () => {
        broadcastInvalidation(key);
        resolve();
      };
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearAdminCacheDb(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        broadcastInvalidation('*');
        resolve();
      };
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
