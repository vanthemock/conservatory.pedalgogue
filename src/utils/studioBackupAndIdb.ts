export const STUDIO_BACKUP_FORMAT = 'pedalgogue-studio-backup';
export const STUDIO_BACKUP_VERSION = 1;
const IDB_NAME = 'pedalgogue_studio_db';
const IDB_STORE = 'kv';

export interface StudioBackupBundle {
  format: typeof STUDIO_BACKUP_FORMAT;
  version: typeof STUDIO_BACKUP_VERSION;
  exportedAt: string;
  entries: Record<string, string>;
}

const STUDIO_KEY_PREFIXES = ['pedalgogue_', 'pg_', 'psg_'];

export function isStudioPersistKey(key: string): boolean {
  return STUDIO_KEY_PREFIXES.some(prefix => key.startsWith(prefix));
}

export function buildStudioBackupBundle(
  storage: Pick<Storage, 'getItem' | 'key' | 'length'> | null | undefined =
    typeof localStorage !== 'undefined' ? localStorage : null
): StudioBackupBundle {
  const entries: Record<string, string> = {};
  if (storage) {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k || !isStudioPersistKey(k)) continue;
      const val = storage.getItem(k);
      if (val !== null) {
        entries[k] = val;
      }
    }
  }
  return {
    format: STUDIO_BACKUP_FORMAT,
    version: STUDIO_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    entries
  };
}

export function restoreStudioBackupBundle(
  rawJson: string,
  storage: Pick<Storage, 'setItem'> | null | undefined =
    typeof localStorage !== 'undefined' ? localStorage : null
): { ok: boolean; restoredKeys: number; error?: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<StudioBackupBundle> | null;
    if (
      !parsed ||
      parsed.format !== STUDIO_BACKUP_FORMAT ||
      typeof parsed.entries !== 'object' ||
      parsed.entries === null
    ) {
      return { ok: false, restoredKeys: 0, error: 'Unrecognized Pedalgogue backup format.' };
    }
    let count = 0;
    for (const [k, v] of Object.entries(parsed.entries)) {
      if (!isStudioPersistKey(k) || typeof v !== 'string') continue;
      storage?.setItem(k, v);
      count++;
    }
    return { ok: true, restoredKeys: count };
  } catch (err) {
    return {
      ok: false,
      restoredKeys: 0,
      error: err instanceof Error ? err.message : 'Invalid backup JSON file.'
    };
  }
}

function openStudioIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function mirrorStudioStorageToIdb(): Promise<boolean> {
  if (typeof localStorage === 'undefined') return false;
  const db = await openStudioIdb();
  if (!db) return false;
  const bundle = buildStudioBackupBundle(localStorage);
  return new Promise(resolve => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      for (const [k, v] of Object.entries(bundle.entries)) {
        store.put(v, k);
      }
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function hydrateStudioStorageFromIdb(): Promise<number> {
  if (typeof localStorage === 'undefined') return 0;
  const db = await openStudioIdb();
  if (!db) return 0;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const keysReq = store.getAllKeys();
      const valsReq = store.getAll();
      tx.oncomplete = () => {
        let restored = 0;
        const keys = (keysReq.result || []) as string[];
        const vals = (valsReq.result || []) as string[];
        keys.forEach((k, idx) => {
          const val = vals[idx];
          if (typeof k === 'string' && typeof val === 'string' && isStudioPersistKey(k)) {
            try {
              if (localStorage.getItem(k) === null) {
                localStorage.setItem(k, val);
                restored++;
              }
            } catch {}
          }
        });
        db.close();
        resolve(restored);
      };
      tx.onerror = () => {
        db.close();
        resolve(0);
      };
    } catch {
      db.close();
      resolve(0);
    }
  });
}
