'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  FileText,
  Flame,
  FolderKanban,
  Layers,
  NotebookPen,
  Play,
  Share2,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import {
  daysUntil,
  formatMinutesHuman,
  getDailyMotivation,
  getGreetingKey,
  nowIso,
  type ExamDate,
  type FlashcardDeck,
  type Note,
  type PdfDocumentMeta,
  type QuizAttempt,
  type StudySession,
  type StudyTask,
  type Subject,
} from '@studycraft/shared';
import {
  computeStudyStreakDays,
  computeTodayMinutes,
  computeWeeklyProgress,
  getDeckStats,
  getRevisionRecommendations,
  getTodaysTasks,
} from '@studycraft/study-engine';
import { useStudyCraft } from '@/components/StudyCraftProvider';

export default function DashboardPage() {
  const { db, preferences, t, dataVersion, bumpDataVersion, toast } = useStudyCraft();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [pdfs, setPdfs] = useState<PdfDocumentMeta[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [exams, setExams] = useState<ExamDate[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [sub, nt, pf, tk, ex, ss, at, dk] = await Promise.all([
        db.getAll('subjects'),
        db.getAll('notes'),
        db.getAll('pdfMeta'),
        db.getAll('tasks'),
        db.getAll('exams'),
        db.getAll('studySessions'),
        db.getAll('quizAttempts'),
        db.getAll('flashcardDecks'),
      ]);
      if (cancelled) return;
      setSubjects(sub);
      setNotes(nt.filter((n) => !n.isArchived).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setPdfs(pf.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setTasks(tk);
      setExams(ex.sort((a, b) => a.date.localeCompare(b.date)));
      setSessions(ss);
      setAttempts(at);
      setDecks(dk);
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [db, dataVersion]);

  const greeting = t.dashboard[getGreetingKey()];
  const todayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(
        preferences.language === 'hi' ? 'hi-IN' : preferences.language === 'mr' ? 'mr-IN' : 'en-IN',
        { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
      ).format(new Date()),
    [preferences.language]
  );

  const streak = useMemo(() => computeStudyStreakDays(sessions, attempts), [sessions, attempts]);
  const todayMinutes = useMemo(() => computeTodayMinutes(sessions), [sessions]);
  const weekly = useMemo(() => computeWeeklyProgress(sessions), [sessions]);
  const maxWeekly = Math.max(30, ...weekly.map((d) => d.minutes));
  const todaysTasks = useMemo(() => getTodaysTasks(tasks).slice(0, 6), [tasks]);
  const upcomingExams = useMemo(
    () => exams.filter((e) => daysUntil(e.date) >= 0).slice(0, 4),
    [exams]
  );
  const dueCardsTotal = useMemo(
    () => decks.reduce((sum, deck) => sum + getDeckStats(deck).dueCount, 0),
    [decks]
  );
  const revisionRecs = useMemo(() => getRevisionRecommendations(attempts).slice(0, 3), [attempts]);
  const targetPercent = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, preferences.dailyTargetMinutes)) * 100)
  );
  const motivation = useMemo(() => getDailyMotivation(preferences.language), [preferences.language]);

  const toggleTask = async (task: StudyTask) => {
    const updated: StudyTask = { ...task, completed: !task.completed, updatedAt: nowIso() };
    await db.put('tasks', updated);
    bumpDataVersion();
    toast(updated.completed ? 'Task marked complete' : 'Task reopened', 'success');
  };

  if (!loaded) {
    return <p className="text-sm text-neutral-500">{t.common.loading}</p>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-900 dark:text-neutral-400">
            {todayLabel}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {greeting}, {preferences.displayName}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-neutral-600 dark:text-neutral-400">
            <Sparkles className="h-4 w-4 shrink-0 text-neutral-700" />
            {motivation}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/flow" className="sc-btn-primary">
            FLOW Studio
          </Link>
          <Link href="/rooms" className="sc-btn-secondary">
            <Play className="h-4 w-4" />
            {t.dashboard.startTimer}
          </Link>
          <Link href="/shared" className="sc-btn-secondary">
            <Share2 className="h-4 w-4" />
            {t.dashboard.sharedResources}
          </Link>
        </div>
      </div>

      {/* Stat row — 100% real local data */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">{t.dashboard.dailyTarget}</span>
            <Target className="h-4 w-4 text-neutral-700" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {formatMinutesHuman(todayMinutes)}
            <span className="ml-1 text-sm font-normal text-neutral-400">
              / {formatMinutesHuman(preferences.dailyTargetMinutes)}
            </span>
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-neutral-950 dark:bg-white transition-all"
              style={{ width: `${targetPercent}%` }}
            />
          </div>
        </div>

        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">{t.dashboard.streakDays}</span>
            <Flame className="h-4 w-4 text-neutral-700" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {streak} {streak === 1 ? 'day' : 'days'}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {streak === 0
              ? 'Complete a study session or quiz today'
              : 'Computed from your local sessions & quizzes'}
          </p>
        </div>

        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Saved Notes & PDFs</span>
            <NotebookPen className="h-4 w-4 text-neutral-700" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {notes.length} <span className="text-sm font-normal text-neutral-400">notes</span> ·{' '}
            {pdfs.length} <span className="text-sm font-normal text-neutral-400">PDFs</span>
          </p>
          <p className="mt-1 text-xs text-neutral-500">Stored locally on this device</p>
        </div>

        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Due Flashcards</span>
            <Layers className="h-4 w-4 text-neutral-700" />
          </div>
          <p className="mt-2 text-2xl font-bold">{dueCardsTotal}</p>
          <Link
            href="/flashcards"
            className="mt-1 inline-block text-xs font-medium text-neutral-900 hover:underline dark:text-neutral-400"
          >
            {decks.length === 0 ? 'Create your first deck →' : 'Open revision mode →'}
          </Link>
        </div>
      </div>

      {/* Weekly Progress + Subject Shortcuts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="sc-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{t.dashboard.weeklyProgress}</h2>
            <span className="text-xs text-neutral-500">Last 7 days (minutes)</span>
          </div>
          <div className="mt-5 flex h-40 items-end gap-3">
            {weekly.map((day) => {
              const heightPct = day.minutes > 0 ? Math.max(8, Math.round((day.minutes / maxWeekly) * 100)) : 4;
              return (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[11px] font-medium text-neutral-500">
                    {day.minutes > 0 ? `${day.minutes}m` : '0'}
                  </span>
                  <div className="flex h-28 w-full items-end rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800/70">
                    <div
                      className={`w-full rounded-md transition-all ${
                        day.minutes > 0
                          ? 'bg-neutral-950 dark:bg-white'
                          : 'bg-neutral-300/60 dark:bg-neutral-700/60'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{t.nav.subjects}</h2>
            <Link href="/subjects" className="text-xs font-medium text-neutral-900 hover:underline dark:text-neutral-400">
              Manage
            </Link>
          </div>
          {subjects.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-neutral-200 p-4 text-center dark:border-neutral-700">
              <FolderKanban className="mx-auto h-6 w-6 text-neutral-400" />
              <p className="mt-2 text-xs text-neutral-500">Add subjects to organize notes, PDFs & quizzes.</p>
              <Link href="/subjects" className="mt-2 inline-block text-xs font-semibold text-neutral-900 dark:text-neutral-400">
                Add Subject →
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {subjects.slice(0, 6).map((sub) => (
                <Link
                  key={sub.id}
                  href={`/subjects?id=${sub.id}`}
                  className="flex items-center gap-2 rounded-xl border border-neutral-200 p-2.5 text-xs font-medium transition hover:border-neutral-300 dark:border-neutral-800 dark:hover:border-neutral-700"
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: sub.color }}
                  />
                  <span className="truncate">{sub.name}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tasks, Exams, Revision */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{t.dashboard.todaysTasks}</h2>
            <Link href="/planner" className="text-xs font-medium text-neutral-900 hover:underline dark:text-neutral-400">
              Planner
            </Link>
          </div>
          {todaysTasks.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">{t.dashboard.noDataYet}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {todaysTasks.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => toggleTask(task)}
                    className="flex w-full items-start gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm transition hover:bg-neutral-50 dark:hover:bg-neutral-800"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-neutral-700" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                    )}
                    <span className={task.completed ? 'line-through text-neutral-400' : ''}>
                      {task.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{t.dashboard.upcomingExams}</h2>
            <CalendarClock className="h-4 w-4 text-neutral-700" />
          </div>
          {upcomingExams.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">
              No exams scheduled. Add dates in the Study Planner for countdowns.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {upcomingExams.map((exam) => {
                const days = daysUntil(exam.date);
                return (
                  <li
                    key={exam.id}
                    className="flex items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 text-sm dark:bg-neutral-800/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{exam.title}</p>
                      <p className="text-xs text-neutral-500">{exam.date}</p>
                    </div>
                    <span
                      className={`sc-badge shrink-0 ${
                        days <= 7
                          ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                          : 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                      }`}
                    >
                      {days === 0 ? 'Today' : `${days}d`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{t.dashboard.revisionReminders}</h2>
            <Timer className="h-4 w-4 text-neutral-700" />
          </div>
          {revisionRecs.length === 0 && dueCardsTotal === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">
              Take a quiz or create flashcards to receive weak-topic reminders here.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {dueCardsTotal > 0 && (
                <div className="rounded-xl bg-neutral-100 px-3 py-2 text-xs text-neutral-900 dark:bg-neutral-900/40 dark:text-neutral-200">
                  {dueCardsTotal} flashcard{dueCardsTotal === 1 ? '' : 's'} ready for review today.
                </div>
              )}
              {revisionRecs.map((rec) => (
                <div key={rec.topic} className="rounded-xl bg-neutral-50 px-3 py-2 text-xs dark:bg-neutral-800/60">
                  <p className="font-semibold text-neutral-800 dark:text-neutral-100">{rec.topic}</p>
                  <p className="mt-0.5 text-neutral-600 dark:text-neutral-400">{rec.recommendation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Notes & Documents */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{t.dashboard.recentNotes}</h2>
            <Link href="/notes" className="text-xs font-medium text-neutral-900 hover:underline dark:text-neutral-400">
              Open Notes
            </Link>
          </div>
          {notes.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">No notes yet. Create your first note in Notes Studio.</p>
          ) : (
            <ul className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
              {notes.slice(0, 5).map((note) => (
                <li key={note.id}>
                  <Link
                    href={`/notes?id=${note.id}`}
                    className="flex items-center justify-between py-2.5 text-sm hover:text-neutral-900 dark:hover:text-neutral-400"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <NotebookPen className="h-4 w-4 shrink-0 text-neutral-400" />
                      <span className="truncate font-medium">{note.title || 'Untitled Note'}</span>
                    </span>
                    <span className="ml-2 shrink-0 text-xs text-neutral-400">{note.folder}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="sc-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{t.dashboard.recentDocuments}</h2>
            <Link href="/pdf" className="text-xs font-medium text-neutral-900 hover:underline dark:text-neutral-400">
              PDF Studio
            </Link>
          </div>
          {pdfs.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-500">No PDFs saved locally yet. Import one in PDF Studio.</p>
          ) : (
            <ul className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
              {pdfs.slice(0, 5).map((doc) => (
                <li key={doc.id}>
                  <Link
                    href={`/pdf?id=${doc.id}`}
                    className="flex items-center justify-between py-2.5 text-sm hover:text-neutral-900 dark:hover:text-neutral-400"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <FileText className="h-4 w-4 shrink-0 text-neutral-400" />
                      <span className="truncate font-medium">{doc.title}</span>
                    </span>
                    <span className="ml-2 shrink-0 text-xs text-neutral-400">{doc.pageCount} pg</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
