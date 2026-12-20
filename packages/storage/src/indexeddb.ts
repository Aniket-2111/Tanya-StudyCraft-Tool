import { STORAGE_SCHEMA_VERSION } from '@studycraft/shared';
import type { StorageUsageSummary, StoreName } from '@studycraft/shared';
import { ALL_STORES, type StorageAdapter, type StoreEntityMap } from './types';

const DB_NAME = 'studycraft_local_db';
const BLOB_STORE = 'pdfBlobs';

interface StoredBlobRecord {
  id: string;
  mimeType: string;
  bytes: ArrayBuffer;
  updatedAt: string;
}

function reqToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export class IndexedDBStorageAdapter implements StorageAdapter {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private openDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('IndexedDB is not available in this environment.'));
    }

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, STORAGE_SCHEMA_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        for (const storeName of ALL_STORES) {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' });
          }
        }
        if (!db.objectStoreNames.contains(BLOB_STORE)) {
          db.createObjectStore(BLOB_STORE, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        this.dbPromise = null;
        reject(request.error ?? new Error('Failed to open IndexedDB'));
      };
    });

    return this.dbPromise;
  }

  async getAll<K extends StoreName>(store: K): Promise<Array<StoreEntityMap[K]>> {
    const db = await this.openDb();
    const tx = db.transaction(store, 'readonly');
    const os = tx.objectStore(store);
    const items = await reqToPromise<Array<StoreEntityMap[K]>>(os.getAll());
    await txDone(tx);
    return items ?? [];
  }

  async getById<K extends StoreName>(store: K, id: string): Promise<StoreEntityMap[K] | null> {
    const db = await this.openDb();
    const tx = db.transaction(store, 'readonly');
    const os = tx.objectStore(store);
    const item = await reqToPromise<StoreEntityMap[K] | undefined>(os.get(id));
    await txDone(tx);
    return item ?? null;
  }

  async put<K extends StoreName>(store: K, item: StoreEntityMap[K]): Promise<void> {
    const db = await this.openDb();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(item);
    await txDone(tx);
  }

  async delete(store: StoreName, id: string): Promise<void> {
    const db = await this.openDb();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    await txDone(tx);
  }

  async clearStore(store: StoreName): Promise<void> {
    const db = await this.openDb();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).clear();
    await txDone(tx);
  }

  async clearAll(): Promise<void> {
    const db = await this.openDb();
    const names = [...ALL_STORES, BLOB_STORE];
    const tx = db.transaction(names, 'readwrite');
    for (const name of names) {
      if (db.objectStoreNames.contains(name)) {
        tx.objectStore(name).clear();
      }
    }
    await txDone(tx);
  }

  async getBlob(id: string): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
    const db = await this.openDb();
    const tx = db.transaction(BLOB_STORE, 'readonly');
    const rec = await reqToPromise<StoredBlobRecord | undefined>(tx.objectStore(BLOB_STORE).get(id));
    await txDone(tx);
    if (!rec) return null;
    return { bytes: new Uint8Array(rec.bytes), mimeType: rec.mimeType };
  }

  async putBlob(id: string, bytes: Uint8Array, mimeType: string): Promise<void> {
    const db = await this.openDb();
    const tx = db.transaction(BLOB_STORE, 'readwrite');
    const copy = bytes.slice();
    const rec: StoredBlobRecord = {
      id,
      mimeType,
      bytes: copy.buffer as ArrayBuffer,
      updatedAt: new Date().toISOString(),
    };
    tx.objectStore(BLOB_STORE).put(rec);
    await txDone(tx);
  }

  async deleteBlob(id: string): Promise<void> {
    const db = await this.openDb();
    const tx = db.transaction(BLOB_STORE, 'readwrite');
    tx.objectStore(BLOB_STORE).delete(id);
    await txDone(tx);
  }

  async listBlobIds(): Promise<string[]> {
    const db = await this.openDb();
    const tx = db.transaction(BLOB_STORE, 'readonly');
    const keys = await reqToPromise<IDBValidKey[]>(tx.objectStore(BLOB_STORE).getAllKeys());
    await txDone(tx);
    return keys.map(String);
  }

  async getUsageSummary(): Promise<StorageUsageSummary> {
    const counts = {} as Record<StoreName, number>;
    let jsonBytes = 0;
    for (const s of ALL_STORES) {
      const vals = await this.getAll(s);
      counts[s] = vals.length;
      jsonBytes += new TextEncoder().encode(JSON.stringify(vals)).byteLength;
    }

    const db = await this.openDb();
    const tx = db.transaction(BLOB_STORE, 'readonly');
    const blobRecs = await reqToPromise<StoredBlobRecord[]>(tx.objectStore(BLOB_STORE).getAll());
    await txDone(tx);

    let pdfBlobBytes = 0;
    for (const rec of blobRecs ?? []) {
      pdfBlobBytes += rec.bytes?.byteLength ?? 0;
    }

    let quotaBytesEstimate: number | null = null;
    let totalBytesEstimate = jsonBytes + pdfBlobBytes;
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        quotaBytesEstimate = typeof est.quota === 'number' ? est.quota : null;
        if (typeof est.usage === 'number' && est.usage > totalBytesEstimate) {
          totalBytesEstimate = est.usage;
        }
      } catch {
        // Fallback to manual estimate
      }
    }

    return {
      totalBytesEstimate,
      quotaBytesEstimate,
      counts,
      pdfBlobCount: blobRecs?.length ?? 0,
      pdfBlobBytes,
    };
  }
}
