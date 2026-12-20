'use client';

import { IndexedDBStorageAdapter, MemoryStorageAdapter, type StorageAdapter } from '@studycraft/storage';

let singletonAdapter: StorageAdapter | null = null;

export function getLocalDb(): StorageAdapter {
  if (singletonAdapter) return singletonAdapter;
  if (typeof window !== 'undefined' && typeof indexedDB !== 'undefined') {
    singletonAdapter = new IndexedDBStorageAdapter();
  } else {
    singletonAdapter = new MemoryStorageAdapter();
  }
  return singletonAdapter;
}
