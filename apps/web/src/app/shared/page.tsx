'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  PackagePlus,
  QrCode,
  Share2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  RESOURCE_PACK_FORMAT,
  STORAGE_SCHEMA_VERSION,
  buildWhatsAppShareUrl,
  createId,
  nowIso,
  sanitizeFileName,
  type ExamDate,
  type FlashcardDeck,
  type Note,
  type Quiz,
  type StudyResourcePack,
  type StudySession,
  type StudyTask,
  type TimetableSlot,
} from '@studycraft/shared';
import { resourcePackSchema } from '@studycraft/validation';
import { useStudyCraft } from '@/components/StudyCraftProvider';
import { QrModal } from '@/components/QrModal';
import { downloadJson, readFileAsText } from '@/lib/client-files';

export default function SharedResourcesPage() {
  const { db, dataVersion, bumpDataVersion, toast, t } = useStudyCraft();
  const [notes, setNotes] = useState<Note[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [exams, setExams] = useState<ExamDate[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);

  const [packTitle, setPackTitle] = useState('Exam Prep Study Pack');
  const [authorLabel, setAuthorLabel] = useState('');
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [selectedQuizIds, setSelectedQuizIds] = useState<string[]>([]);
  const [selectedDeckIds, setSelectedDeckIds] = useState<string[]>([]);
  const [includeSchedule, setIncludeSchedule] = useState(false);

  const [qrOpen, setQrOpen] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    (async () => {
      const [n, q, d, tt, tk, ex, ss] = await Promise.all([
        db.getAll('notes'),
        db.getAll('quizzes'),
        db.getAll('flashcardDecks'),
        db.getAll('timetable'),
        db.getAll('tasks'),
        db.getAll('exams'),
        db.getAll('studySessions'),
      ]);
      setNotes(n);
      setQuizzes(q);
      setDecks(d);
      setTimetable(tt);
      setTasks(tk);
      setExams(ex);
      setSessions(ss);
    })();
  }, [db, dataVersion]);

  const toggle = (list: string[], id: string, setter: (v: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const buildPack = (): StudyResourcePack => ({
    format: RESOURCE_PACK_FORMAT,
    schemaVersion: STORAGE_SCHEMA_VERSION,
    packId: createId('pack'),
    title: packTitle.trim() || 'StudyCraft Resource Pack',
    authorLabel: authorLabel.trim() || undefined,
    createdAt: nowIso(),
    notes: notes.filter((n) => selectedNoteIds.includes(n.id)),
    quizzes: quizzes.filter((q) => selectedQuizIds.includes(q.id)),
    flashcardDecks: decks.filter((d) => selectedDeckIds.includes(d.id)),
    timetable: includeSchedule ? timetable : undefined,
    tasks: includeSchedule ? tasks : undefined,
    exams: includeSchedule ? exams : undefined,
    studySessions: includeSchedule ? sessions.slice(0, 5) : undefined,
  });

  const exportPack = () => {
    const total =
      selectedNoteIds.length + selectedQuizIds.length + selectedDeckIds.length + (includeSchedule ? 1 : 0);
    if (total === 0) {
      toast('Select at least one note, quiz, deck, or schedule to bundle.', 'error');
      return;
    }
    const pack = buildPack();
    downloadJson(pack, `${sanitizeFileName(pack.title)}.studycraft-pack.json`);
    toast('Resource pack exported! Share it via WhatsApp, email, or Drive.', 'success');
  };

  const handleImportPack = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await readFileAsText(file));
      const validated = resourcePackSchema.safeParse(parsed);
      if (!validated.success) {
        toast('Invalid StudyCraft resource pack file.', 'error');
        return;
      }
      const p = validated.data;
      let count = 0;
      for (const n of p.notes ?? []) {
        await db.put('notes', { ...n, id: createId('note'), updatedAt: nowIso() });
        count++;
      }
      for (const q of p.quizzes ?? []) {
        await db.put('quizzes', { ...q, id: createId('quiz'), updatedAt: nowIso() });
        count++;
      }
      for (const d of p.flashcardDecks ?? []) {
        await db.put('flashcardDecks', { ...d, id: createId('deck'), updatedAt: nowIso() });
        count++;
      }
      for (const sl of p.timetable ?? []) {
        await db.put('timetable', { ...sl, id: createId('slot') });
        count++;
      }
      for (const tk of p.tasks ?? []) {
        await db.put('tasks', { ...tk, id: createId('task'), updatedAt: nowIso() });
        count++;
      }
      for (const ex of p.exams ?? []) {
        await db.put('exams', { ...ex, id: createId('exam') });
        count++;
      }
      bumpDataVersion();
      toast(`Imported ${count} item(s) from "${p.title}"!`, 'success');
    } catch {
      toast('Could not read resource pack JSON.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const inviteMsg = `Hey! Let's study together using STUDYCRAFT (free, no login required).\nPack: ${packTitle}\nIncluded: ${selectedNoteIds.length} notes, ${selectedQuizIds.length} quizzes, ${selectedDeckIds.length} decks${includeSchedule ? ' + schedule' : ''}.\nImport the .studycraft-pack.json file inside Shared Resources on your device!`;

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.nav.shared}</h1>
          <p className="text-sm text-neutral-500">
            Collaborate with friends with zero accounts and zero central cloud database.
          </p>
        </div>
        <div>
          <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImportPack} />
          <button type="button" onClick={() => importRef.current?.click()} className="sc-btn-primary">
            <Upload className="h-4 w-4" />
            Import Friend&apos;s Pack
          </button>
        </div>
      </div>

      <div className="sc-card flex items-start gap-3 border-neutral-300 bg-neutral-100/70 p-4 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900/30 dark:text-neutral-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Honest Local-First Collaboration:</strong> Because StudyCraft has no cloud student database, there is no fake cloud chat or hidden server sync. Friends exchange portable <code>.studycraft-pack.json</code> files, notes, PDFs, or QR invite messages directly over WhatsApp, Nearby Share, email, or USB.
        </p>
      </div>

      <div className="sc-card space-y-5 p-6">
        <div className="flex items-center gap-2">
          <PackagePlus className="h-5 w-5 text-neutral-900" />
          <h2 className="text-lg font-bold">Build a Study Group Resource Pack</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input className="sc-input" placeholder="Pack title" value={packTitle} onChange={(e) => setPackTitle(e.target.value)} />
          <input className="sc-input" placeholder="Your name / study group (optional)" value={authorLabel} onChange={(e) => setAuthorLabel(e.target.value)} />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Notes ({selectedNoteIds.length}/{notes.length})
            </p>
            <div className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
              {notes.length === 0 ? <p className="text-neutral-400">No notes yet</p> : notes.map((n) => (
                <label key={n.id} className="flex items-center gap-2">
                  <input type="checkbox" checked={selectedNoteIds.includes(n.id)} onChange={() => toggle(selectedNoteIds, n.id, setSelectedNoteIds)} />
                  <span className="truncate">{n.title || 'Untitled'}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Quizzes ({selectedQuizIds.length}/{quizzes.length})
            </p>
            <div className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
              {quizzes.length === 0 ? <p className="text-neutral-400">No quizzes yet</p> : quizzes.map((q) => (
                <label key={q.id} className="flex items-center gap-2">
                  <input type="checkbox" checked={selectedQuizIds.includes(q.id)} onChange={() => toggle(selectedQuizIds, q.id, setSelectedQuizIds)} />
                  <span className="truncate">{q.title}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Decks ({selectedDeckIds.length}/{decks.length})
            </p>
            <div className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
              {decks.length === 0 ? <p className="text-neutral-400">No decks yet</p> : decks.map((d) => (
                <label key={d.id} className="flex items-center gap-2">
                  <input type="checkbox" checked={selectedDeckIds.includes(d.id)} onChange={() => toggle(selectedDeckIds, d.id, setSelectedDeckIds)} />
                  <span className="truncate">{d.title}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm">
          <input type="checkbox" checked={includeSchedule} onChange={(e) => setIncludeSchedule(e.target.checked)} className="rounded accent-neutral-900" />
          Include study schedule (timetable, tasks & exam dates)
        </label>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportPack} className="sc-btn-primary">
            <Download className="h-4 w-4" />
            Export Resource Pack (.json)
          </button>
          <a href={buildWhatsAppShareUrl(inviteMsg)} target="_blank" rel="noopener noreferrer" className="sc-btn-secondary">
            <Share2 className="h-4 w-4" />
            Share Invite on WhatsApp
          </a>
          <button type="button" onClick={() => setQrOpen(true)} className="sc-btn-secondary">
            <QrCode className="h-4 w-4" />
            Invite QR Code
          </button>
        </div>
      </div>

      <QrModal
        open={qrOpen}
        title="Study Group Invite"
        subtitle="Scan to copy this invitation message."
        payload={inviteMsg}
        onClose={() => setQrOpen(false)}
      />
    </div>
  );
}
