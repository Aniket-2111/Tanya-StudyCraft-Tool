import {
  APP_VERSION,
  BACKUP_FORMAT,
  STORAGE_SCHEMA_VERSION,
  nowIso,
} from '@studycraft/shared';
import type { BackupBundle, StoreName } from '@studycraft/shared';
import { backupBundleSchema } from '@studycraft/validation';
import { ALL_COLLECTION_STORES, type StorageAdapter } from './types';
import { migrateBackupPayload } from './memory';

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function createBackupBundle(
  adapter: StorageAdapter,
  options: { includePdfBlobs?: boolean } = {}
): Promise<BackupBundle> {
  const includePdfBlobs = Boolean(options.includePdfBlobs);
  const [
    subjects,
    notes,
    pdfMeta,
    quizzes,
    quizAttempts,
    flashcardDecks,
    tasks,
    timetable,
    exams,
    studySessions,
    prefsList,
  ] = await Promise.all([
    adapter.getAll('subjects'),
    adapter.getAll('notes'),
    adapter.getAll('pdfMeta'),
    adapter.getAll('quizzes'),
    adapter.getAll('quizAttempts'),
    adapter.getAll('flashcardDecks'),
    adapter.getAll('tasks'),
    adapter.getAll('timetable'),
    adapter.getAll('exams'),
    adapter.getAll('studySessions'),
    adapter.getAll('preferences'),
  ]);

  const prefRecord = prefsList[0] ?? null;
  let preferences = null;
  if (prefRecord) {
    const { id: _id, ...rest } = prefRecord;
    preferences = rest;
  }

  const bundle: BackupBundle = {
    format: BACKUP_FORMAT,
    schemaVersion: STORAGE_SCHEMA_VERSION,
    exportedAt: nowIso(),
    appVersion: APP_VERSION,
    includesPdfBlobs: includePdfBlobs,
    data: {
      subjects,
      notes,
      pdfMeta,
      quizzes,
      quizAttempts,
      flashcardDecks,
      tasks,
      timetable,
      exams,
      studySessions,
      preferences,
    },
  };

  if (includePdfBlobs) {
    const ids = await adapter.listBlobIds();
    const blobs: Record<string, { mimeType: string; data: string }> = {};
    for (const id of ids) {
      const b = await adapter.getBlob(id);
      if (b) {
        blobs[id] = { mimeType: b.mimeType, data: bytesToBase64(b.bytes) };
      }
    }
    bundle.pdfBlobsBase64 = blobs;
  }

  return bundle;
}

export async function restoreBackupBundle(
  adapter: StorageAdapter,
  rawJson: string,
  mode: 'merge' | 'replace' = 'merge'
): Promise<{ importedCounts: Partial<Record<StoreName, number>>; pdfBlobsRestored: number }> {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid backup file: content is not valid JSON.');
  }

  if (!parsedJson || typeof parsedJson !== 'object') {
    throw new Error('Invalid backup file: root value must be an object.');
  }

  const migrated = migrateBackupPayload(parsedJson as Record<string, unknown>);
  const validated = backupBundleSchema.safeParse(migrated);
  if (!validated.success) {
    throw new Error(
      `Invalid StudyCraft backup format: ${validated.error.issues[0]?.message ?? 'schema mismatch'}`
    );
  }

  const bundle = validated.data;
  if (mode === 'replace') {
    await adapter.clearAll();
  }

  const importedCounts: Partial<Record<StoreName, number>> = {};

  for (const store of ALL_COLLECTION_STORES) {
    const items = bundle.data[store] ?? [];
    for (const item of items) {
      await adapter.put(store, item as never);
    }
    importedCounts[store] = items.length;
  }

  if (bundle.data.preferences) {
    await adapter.put('preferences', { id: 'default', ...bundle.data.preferences });
    importedCounts.preferences = 1;
  }

  let pdfBlobsRestored = 0;
  if (bundle.pdfBlobsBase64) {
    for (const [id, blobData] of Object.entries(bundle.pdfBlobsBase64)) {
      await adapter.putBlob(id, base64ToBytes(blobData.data), blobData.mimeType || 'application/pdf');
      pdfBlobsRestored += 1;
    }
  }

  return { importedCounts, pdfBlobsRestored };
}
