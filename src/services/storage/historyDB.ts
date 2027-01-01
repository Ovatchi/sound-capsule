import { merge, type Play } from '../history';
import { addDay, Month } from '../statistics';

const store = 'days';
export function openDB() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('sound-capsule', 1);
    req.onupgradeneeded = () => req.result.createObjectStore(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function transaction(db: IDBDatabase, mode: IDBTransactionMode, run: (table: IDBObjectStore) => void) {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, mode);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    run(tx.objectStore(store));
  });
}

export async function summaries(db: IDBDatabase) {
  const months = new Map<number, Month>();
  await transaction(db, 'readonly', (table) => {
    const req = table.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      addDay(months, cursor.value);
      cursor.continue();
    };
  });
  return [...months.values()].map((m) => m.summary()).sort((a, b) => b.first - a.first);
}

export function clearHistory(db: IDBDatabase) {
  return transaction(db, 'readwrite', (table) => table.clear());
}

export async function saveDays(db: IDBDatabase, days: Map<number, Play[]>) {
  let added = 0;
  let duplicates = 0;
  if (days.size)
    await transaction(db, 'readwrite', (table) => {
      for (const [key, plays] of days) {
        const req = table.get(key);
        req.onsuccess = () => {
          const old: Play[] = req.result ?? [];
          const next = merge(old, plays);
          added += next.length - old.length;
          duplicates += old.length + plays.length - next.length;
          table.put(next, key);
        };
      }
    });
  return { added, duplicates };
}
