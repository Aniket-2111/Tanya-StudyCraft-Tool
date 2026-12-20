'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Database,
  Download,
  HardDrive,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  formatBytes,
  todayDateString,
  type StorageUsageSummary,
} from '@studycraft/shared';
import { createBackupBundle, restoreBackupBundle } from '@studycraft/storage';
import { useStudyCraft } from '@/components/StudyCraftProvider';
import { downloadJson, readFileAsText } from '@/lib/client-files';

export default function PrivacyPage() {
  const { db, dataVersion, bumpDataVersion, toast, t } = useStudyCraft();
  const [usage, setUsage] = useState<StorageUsageSummary | null>(null);
  const [includePdfs, setIncludePdfs] = useState(false);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    db.getUsageSummary()
      .then(setUsage)
      .catch(() => setUsage(null));
  }, [db, dataVersion]);

  const handleExport = async () => {
    setBusy(true);
    try {
      const bundle = await createBackupBundle(db, { includePdfBlobs: includePdfs });
      downloadJson(bundle, `studycraft-backup-${todayDateString()}.json`);
      toast('Local backup downloaded! Keep it somewhere safe.', 'success');
    } catch {
      toast('Backup failed (try excluding large PDFs if memory is limited).', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const raw = await readFileAsText(file);
      const res = await restoreBackupBundle(db, raw, restoreMode);
      bumpDataVersion();
      toast(
        `Restored backup (${Object.values(res.importedCounts).reduce((a, b) => a + (b ?? 0), 0)} records, ${res.pdfBlobsRestored} PDFs).`,
        'success'
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Restore failed.', 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleClearAll = async () => {
    if (confirmText.trim().toUpperCase() !== 'DELETE') {
      toast('Type DELETE to confirm clearing all local data.', 'error');
      return;
    }
    await db.clearAll();
    setConfirmClear(false);
    setConfirmText('');
    bumpDataVersion();
    toast('All local StudyCraft data erased from this device.', 'info');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t.privacy.title}</h1>
        <p className="text-sm text-neutral-500">
          Transparent local-first data controls, backups, and honest privacy disclosures.
        </p>
      </div>

      {/* Honest Data Loss Warning */}
      <div className="sc-card flex items-start gap-3 border-neutral-300 bg-neutral-100/70 p-5 dark:border-neutral-700 dark:bg-neutral-900/30">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-neutral-900 dark:text-neutral-400" />
        <div className="text-sm text-neutral-900 dark:text-neutral-200">
          <p className="font-semibold">Important Local Storage Warning</p>
          <p className="mt-1 text-xs leading-relaxed opacity-90">{t.privacy.localWarning}</p>
        </div>
      </div>

      {/* Storage Usage */}
      <div className="sc-card space-y-4 p-6">
        <div className="flex items-center gap-2">
          <HardDrive className="h-5 w-5 text-neutral-900" />
          <h2 className="text-base font-bold">{t.privacy.storageUsage}</h2>
        </div>
        {!usage ? (
          <p className="text-sm text-neutral-500">Measuring local storage...</p>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-2xl font-bold">{formatBytes(usage.totalBytesEstimate)}</p>
              <p className="text-xs text-neutral-500">
                {usage.quotaBytesEstimate
                  ? `Estimated browser quota: ${formatBytes(usage.quotaBytesEstimate)}`
                  : 'Browser quota estimate unavailable'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {Object.entries(usage.counts)
                .filter(([k]) => k !== 'preferences')
                .map(([store, count]) => (
                  <div key={store} className="rounded-xl bg-neutral-50 px-3 py-2 text-xs dark:bg-neutral-800/60">
                    <span className="capitalize text-neutral-500">{store}</span>
                    <p className="text-base font-bold">{count}</p>
                  </div>
                ))}
              <div className="rounded-xl bg-neutral-100 px-3 py-2 text-xs dark:bg-neutral-900/40">
                <span className="text-neutral-900 dark:text-neutral-400">PDF Blobs</span>
                <p className="text-base font-bold">
                  {usage.pdfBlobCount} <span className="text-xs font-normal">({formatBytes(usage.pdfBlobBytes)})</span>
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Export / Import */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="sc-card space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Download className="h-5 w-5 text-neutral-900" />
            {t.privacy.exportBackup}
          </h2>
          <p className="text-xs text-neutral-500">
            Downloads a validated JSON backup containing notes, subjects, quizzes, attempts, flashcards, tasks, timetable, exams, study history, and settings.
          </p>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={includePdfs} onChange={(e) => setIncludePdfs(e.target.checked)} className="rounded accent-neutral-900" />
            Include PDF binary files (may produce large JSON files)
          </label>
          <button type="button" disabled={busy} onClick={handleExport} className="sc-btn-primary w-full">
            <Download className="h-4 w-4" />
            Download Backup JSON
          </button>
        </div>

        <div className="sc-card space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Upload className="h-5 w-5 text-neutral-900" />
            {t.privacy.restoreBackup}
          </h2>
          <p className="text-xs text-neutral-500">
            Import a previously exported StudyCraft backup file. Older schema versions are migrated automatically.
          </p>
          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              <input type="radio" name="restoreMode" checked={restoreMode === 'merge'} onChange={() => setRestoreMode('merge')} />
              Merge with existing
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" name="restoreMode" checked={restoreMode === 'replace'} onChange={() => setRestoreMode('replace')} />
              Replace all data
            </label>
          </div>
          <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleRestore} />
          <button type="button" disabled={busy} onClick={() => fileInputRef.current?.click()} className="sc-btn-secondary w-full">
            <Upload className="h-4 w-4" />
            Select Backup File
          </button>
        </div>
      </div>

      {/* Honest Policy Notice */}
      <div className="sc-card space-y-3 p-6 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
        <h2 className="flex items-center gap-2 text-base font-bold text-neutral-900 dark:text-white">
          <ShieldCheck className="h-5 w-5 text-neutral-900" />
          Honest Privacy & Hosting Disclosure
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>No student database:</strong> StudyCraft does not store your notes, PDFs, quizzes, flashcards, schedules, or study history on any central server.
          </li>
          <li>
            <strong>No tracking analytics by default:</strong> No advertising SDKs or behavioral trackers are included in this codebase.
          </li>
          <li>
            <strong>Hosting infrastructure logs:</strong> Standard static/web hosting providers (such as Vercel) may collect routine HTTP access metadata (e.g., IP address, user-agent, timestamp) according to their infrastructure policies. We do not claim &ldquo;zero network data&rdquo; across third-party hosting layers.
          </li>
          <li>
            <strong>Optional AI Tutor:</strong> Only when you explicitly consent and submit a request is that prompt/context forwarded to the configured external AI provider. StudyCraft intentionally does not log prompt contents.
          </li>
          <li>
            <strong>Manual sharing:</strong> WhatsApp links, QR codes, and exported files are initiated strictly by you.
          </li>
        </ul>
      </div>

      {/* Clear All Data */}
      <div className="sc-card border-neutral-300 p-6 dark:border-neutral-700/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-neutral-900 dark:text-neutral-400">
              <Database className="h-5 w-5" />
              {t.privacy.clearAllData}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Permanently deletes all local notes, PDFs, quizzes, flashcards, schedules, and settings from this browser.
            </p>
          </div>
          {!confirmClear && (
            <button type="button" onClick={() => setConfirmClear(true)} className="sc-btn-danger">
              <Trash2 className="h-4 w-4" />
              Clear All Data
            </button>
          )}
        </div>
        {confirmClear && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-neutral-100 p-3 dark:bg-neutral-900/30">
            <input
              className="sc-input max-w-xs py-1.5 text-xs"
              placeholder='Type "DELETE" to confirm'
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
            />
            <button type="button" onClick={handleClearAll} className="sc-btn-danger py-1.5 text-xs">
              Confirm Permanent Delete
            </button>
            <button type="button" onClick={() => { setConfirmClear(false); setConfirmText(''); }} className="sc-btn-secondary py-1.5 text-xs">
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
