import {
  DEFAULT_PREFERENCES,
  STORAGE_SCHEMA_VERSION,
} from '@studycraft/shared';
import type { StorageUsageSummary, StoreName } from '@studycraft/shared';
import { ALL_STORES, type StorageAdapter, type StoreEntityMap } from './types';

export interface LegacyEnvelope {
  schemaVersion: number;
  updatedAt?: string;
  payload: unknown;
}

/**
 * Schema migration helper — ensures older backups or local stores cleanly upgrade
 * without crashing or losing student data.
 */
export function migrateBackupPayload(raw: Record<string, unknown>): Record<string, unknown> {
  const version = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 0;
  const migrated = { ...raw };

  if (version < 1) {
    const data = (migrated.data && typeof migrated.data === 'object'
      ? { ...(migrated.data as Record<string, unknown>) }
      : {}) as Record<string, unknown>;

    const arrayKeys: StoreName[] = [
      'subjects',
      'notes',
      'pdfMeta',
      'quizzes',
      'quizAttempts',
      'flashcardDecks',
      'tasks',
      'timetable',
      'exams',
      'studySessions',
    ];
    for (const k of arrayKeys) {
      if (!Array.isArray(data[k])) data[k] = [];
    }
    if (!data.preferences) {
      data.preferences = { ...DEFAULT_PREFERENCES };
    }
    migrated.data = data;
    migrated.schemaVersion = STORAGE_SCHEMA_VERSION;
  }

  return migrated;
}

/**
 * In-memory storage adapter for automated unit tests and SSR-safe fallbacks.
 */
export class MemoryStorageAdapter implements StorageAdapter {
  private stores = new Map<StoreName, Map<string, unknown>>();
  private blobs = new Map<string, { bytes: Uint8Array; mimeType: string }>();

  constructor() {
    for (const s of ALL_STORES) {
      this.stores.set(s, new Map());
    }
  }

  private getMap(store: StoreName): Map<string, unknown> {
    let map = this.stores.get(store);
    if (!map) {
      map = new Map();
      this.stores.set(store, map);
    }
    return map;
  }

  async getAll<K extends StoreName>(store: K): Promise<Array<StoreEntityMap[K]>> {
    return Array.from(this.getMap(store).values()) as Array<StoreEntityMap[K]>;
  }

  async getById<K extends StoreName>(store: K, id: string): Promise<StoreEntityMap[K] | null> {
    const val = this.getMap(store).get(id);
    return (val as StoreEntityMap[K]) ?? null;
  }

  async put<K extends StoreName>(store: K, item: StoreEntityMap[K]): Promise<void> {
    const id = (item as { id: string }).id;
    this.getMap(store).set(id, JSON.parse(JSON.stringify(item)));
  }

  async delete(store: StoreName, id: string): Promise<void> {
    this.getMap(store).delete(id);
  }

  async clearStore(store: StoreName): Promise<void> {
    this.getMap(store).clear();
  }

  async clearAll(): Promise<void> {
    for (const s of ALL_STORES) {
      this.getMap(s).clear();
    }
    this.blobs.clear();
  }

  async getBlob(id: string): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
    const item = this.blobs.get(id);
    if (!item) return null;
    return { bytes: new Uint8Array(item.bytes), mimeType: item.mimeType };
  }

  async putBlob(id: string, bytes: Uint8Array, mimeType: string): Promise<void> {
    this.blobs.set(id, { bytes: new Uint8Array(bytes), mimeType });
  }

  async deleteBlob(id: string): Promise<void> {
    this.blobs.delete(id);
  }

  async listBlobIds(): Promise<string[]> {
    return Array.from(this.blobs.keys());
  }

  async getUsageSummary(): Promise<StorageUsageSummary> {
    const counts = {} as Record<StoreName, number>;
    let jsonBytes = 0;
    for (const s of ALL_STORES) {
      const vals = Array.from(this.getMap(s).values());
      counts[s] = vals.length;
      jsonBytes += JSON.stringify(vals).length;
    }
    let pdfBlobBytes = 0;
    for (const b of this.blobs.values()) {
      pdfBlobBytes += b.bytes.byteLength;
    }
    return {
      totalBytesEstimate: jsonBytes + pdfBlobBytes,
      quotaBytesEstimate: null,
      counts,
      pdfBlobCount: this.blobs.size,
      pdfBlobBytes,
    };
  }
}
