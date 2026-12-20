import { describe, expect, it } from 'vitest';
import {
  MemoryStorageAdapter,
  createBackupBundle,
  migrateBackupPayload,
  restoreBackupBundle,
} from '@studycraft/storage';
import { DEFAULT_PREFERENCES, createId, nowIso } from '@studycraft/shared';

describe('local storage & backup migrations', () => {
  it('supports CRUD, blobs, usage summary, and clearAll', async () => {
    const db = new MemoryStorageAdapter();
    const noteId = createId('note');
    await db.put('notes', {
      id: noteId,
      title: 'Photosynthesis',
      content: 'Chlorophyll absorbs sunlight.',
      folder: 'Biology',
      tags: ['bio', 'exam'],
      isFavorite: true,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });

    const loaded = await db.getById('notes', noteId);
    expect(loaded?.title).toBe('Photosynthesis');

    const pdfBytes = new Uint8Array([37, 80, 68, 70, 45]);
    await db.putBlob('pdf_1', pdfBytes, 'application/pdf');
    const summary = await db.getUsageSummary();
    expect(summary.counts.notes).toBe(1);
    expect(summary.pdfBlobCount).toBe(1);
    expect(summary.pdfBlobBytes).toBe(5);

    await db.clearAll();
    expect((await db.getAll('notes')).length).toBe(0);
    expect((await db.listBlobIds()).length).toBe(0);
  });

  it('exports and restores backup bundles including PDF blobs', async () => {
    const source = new MemoryStorageAdapter();
    await source.put('preferences', { id: 'default', ...DEFAULT_PREFERENCES, displayName: 'Tanya' });
    await source.put('notes', {
      id: 'n1',
      title: 'Linear Algebra',
      content: 'Matrix: Rectangular array of numbers.',
      folder: 'Math',
      tags: ['math'],
      isFavorite: false,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    await source.putBlob('p1', new Uint8Array([1, 2, 3, 4]), 'application/pdf');

    const bundle = await createBackupBundle(source, { includePdfBlobs: true });
    expect(bundle.format).toBe('studycraft-backup');
    expect(bundle.includesPdfBlobs).toBe(true);

    const target = new MemoryStorageAdapter();
    const res = await restoreBackupBundle(target, JSON.stringify(bundle), 'replace');
    expect(res.importedCounts.notes).toBe(1);
    expect(res.pdfBlobsRestored).toBe(1);

    const pref = await target.getById('preferences', 'default');
    expect(pref?.displayName).toBe('Tanya');
    const blob = await target.getBlob('p1');
    expect(Array.from(blob?.bytes ?? [])).toEqual([1, 2, 3, 4]);
  });

  it('migrates legacy schemaVersion 0 payloads safely', () => {
    const legacy = migrateBackupPayload({
      format: 'studycraft-backup',
      schemaVersion: 0,
      exportedAt: nowIso(),
      appVersion: '0.9.0',
      includesPdfBlobs: false,
      data: { notes: [] },
    });
    expect(legacy.schemaVersion).toBe(1);
    expect(Array.isArray((legacy.data as Record<string, unknown>).quizzes)).toBe(true);
    expect(Array.isArray((legacy.data as Record<string, unknown>).flashcardDecks)).toBe(true);
  });

  it('rejects malformed backup JSON gracefully', async () => {
    const db = new MemoryStorageAdapter();
    await expect(restoreBackupBundle(db, 'not-json')).rejects.toThrow(/valid JSON/i);
    await expect(restoreBackupBundle(db, '{"format":"wrong"}')).rejects.toThrow(/Invalid/i);
  });
});
