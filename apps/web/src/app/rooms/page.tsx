'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  Share2,
  Timer,
  Trash2,
} from 'lucide-react';
import {
  buildWhatsAppShareUrl,
  createId,
  formatDuration,
  nowIso,
  type StudySession,
  type StudySessionGoal,
  type Subject,
} from '@studycraft/shared';
import { useStudyCraft } from '@/components/StudyCraftProvider';
import { QrModal } from '@/components/QrModal';

export default function StudyRoomsPage() {
  const { db, preferences, dataVersion, bumpDataVersion, toast, t } = useStudyCraft();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [history, setHistory] = useState<StudySession[]>([]);

  const [title, setTitle] = useState('Focused Study Session');
  const [subjectId, setSubjectId] = useState('');
  const [focusMins, setFocusMins] = useState(preferences.pomodoroFocusMinutes);
  const [breakMins, setBreakMins] = useState(preferences.pomodoroBreakMinutes);
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(preferences.pomodoroFocusMinutes * 60);
  const [running, setRunning] = useState(false);
  const [completedFocusSeconds, setCompletedFocusSeconds] = useState(0);

  const [goalInput, setGoalInput] = useState('');
  const [goals, setGoals] = useState<StudySessionGoal[]>([]);
  const [reflection, setReflection] = useState('');
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    (async () => {
      const [s, h] = await Promise.all([db.getAll('subjects'), db.getAll('studySessions')]);
      setSubjects(s);
      setHistory(h.sort((a, b) => (b.completedAt ?? b.startedAt).localeCompare(a.completedAt ?? a.startedAt)));
    })();
  }, [db, dataVersion]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (mode === 'focus') {
            toast('Focus block finished! Time for a short break.', 'success');
            setMode('break');
            return breakMins * 60;
          } else {
            toast('Break over! Ready for the next focus block?', 'info');
            setMode('focus');
            return focusMins * 60;
          }
        }
        return prev - 1;
      });
      if (mode === 'focus') {
        setCompletedFocusSeconds((s) => s + 1);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [running, mode, breakMins, focusMins, toast]);

  const applyPreset = (f: number, b: number) => {
    setRunning(false);
    setFocusMins(f);
    setBreakMins(b);
    setMode('focus');
    setSecondsLeft(f * 60);
  };

  const addGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalInput.trim()) return;
    setGoals((prev) => [...prev, { id: createId('g'), text: goalInput.trim(), done: false }]);
    setGoalInput('');
  };

  const completeSession = async () => {
    const minutes = Math.max(1, Math.round(completedFocusSeconds / 60) || focusMins);
    const session: StudySession = {
      id: createId('sess'),
      title: title.trim() || 'Study Session',
      subjectId: subjectId || undefined,
      durationMinutes: focusMins,
      pomodoroFocusMinutes: focusMins,
      pomodoroBreakMinutes: breakMins,
      completedMinutes: minutes,
      goals,
      reflection: reflection.trim() || undefined,
      mode: 'local-group',
      status: 'completed',
      startedAt: nowIso(),
      completedAt: nowIso(),
    };
    await db.put('studySessions', session);
    setRunning(false);
    setCompletedFocusSeconds(0);
    setReflection('');
    setGoals([]);
    setMode('focus');
    setSecondsLeft(focusMins * 60);
    bumpDataVersion();
    toast(`Saved ${minutes} min study session locally!`, 'success');
  };

  const shareInvite = `Join my StudyCraft study session!\nSession: ${title}\nTimer: ${focusMins}m focus / ${breakMins}m break\nNote: StudyCraft rooms are locally managed on each student's device — start the same timer together!`;

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-900 dark:bg-neutral-900/40 dark:text-neutral-400">
          <Timer className="h-3.5 w-3.5" />
          Locally Managed Session — no cloud sync required
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{t.nav.rooms}</h1>
        <p className="text-sm text-neutral-500">
          Run focused Pomodoro blocks, track session goals, and invite friends to study with the same timer schedule.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="sc-card space-y-5 p-6 lg:col-span-7">
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="sc-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Session title" />
            <select className="sc-input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">No subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: '25 / 5 Pomodoro', f: 25, b: 5 },
              { label: '50 / 10 Deep Work', f: 50, b: 10 },
              { label: '15 / 3 Quick Sprint', f: 15, b: 3 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p.f, p.b)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  focusMins === p.f && breakMins === p.b
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl bg-neutral-950 p-6 text-white dark:bg-neutral-900 sm:p-8">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
              {mode === 'focus' ? 'Focus Block' : 'Break Time'}
            </span>
            <p className="mt-4 font-mono text-5xl font-extrabold tracking-tight sm:text-7xl">
              {formatDuration(secondsLeft)}
            </p>
            <p className="mt-2 text-xs text-neutral-200">
              Logged focus time: {Math.floor(completedFocusSeconds / 60)}m {completedFocusSeconds % 60}s
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-sm font-semibold text-neutral-900 shadow-none hover:bg-neutral-100"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft((mode === 'focus' ? focusMins : breakMins) * 60);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  const next = mode === 'focus' ? 'break' : 'focus';
                  setMode(next);
                  setSecondsLeft((next === 'focus' ? focusMins : breakMins) * 60);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25"
              >
                Switch to {mode === 'focus' ? 'Break' : 'Focus'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={completeSession} className="sc-btn-primary">
              <CheckCircle2 className="h-4 w-4" />
              Complete & Log Session
            </button>
            <a href={buildWhatsAppShareUrl(shareInvite)} target="_blank" rel="noopener noreferrer" className="sc-btn-secondary">
              <Share2 className="h-4 w-4" />
              Invite via WhatsApp
            </a>
            <button type="button" onClick={() => setQrOpen(true)} className="sc-btn-secondary">
              <QrCode className="h-4 w-4" />
              Invite QR
            </button>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="sc-card space-y-3 p-5">
            <h2 className="text-base font-semibold">Session Goals</h2>
            <form onSubmit={addGoal} className="flex gap-2">
              <input className="sc-input" placeholder="e.g., Finish 20 MCQs" value={goalInput} onChange={(e) => setGoalInput(e.target.value)} />
              <button type="submit" className="sc-btn-primary shrink-0">
                <Plus className="h-4 w-4" />
              </button>
            </form>
            <ul className="space-y-2">
              {goals.map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() => setGoals((prev) => prev.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)))}
                    className="flex flex-1 items-center gap-2 text-left"
                  >
                    {g.done ? <CheckCircle2 className="h-4 w-4 text-neutral-700" /> : <Circle className="h-4 w-4 text-neutral-400" />}
                    <span className={g.done ? 'line-through text-neutral-400' : ''}>{g.text}</span>
                  </button>
                  <button type="button" onClick={() => setGoals((prev) => prev.filter((x) => x.id !== g.id))} className="text-neutral-400 hover:text-neutral-700">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <textarea
              className="sc-input mt-2 text-xs"
              rows={2}
              placeholder="Optional reflection after this session..."
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
            />
          </div>

          <div className="sc-card space-y-3 p-5">
            <h2 className="text-base font-semibold">Study History ({history.length})</h2>
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {history.length === 0 ? (
                <p className="text-xs text-neutral-500">Completed sessions will appear here and feed your real dashboard streak.</p>
              ) : (
                history.slice(0, 12).map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 text-xs dark:bg-neutral-800/60">
                    <div>
                      <p className="font-semibold">{s.title}</p>
                      <p className="text-neutral-500">{new Date(s.completedAt ?? s.startedAt).toLocaleString()}</p>
                    </div>
                    <span className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400">
                      {s.completedMinutes}m
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <QrModal
        open={qrOpen}
        title="Study Session Invite"
        subtitle="Friends can scan this message and run the same timer locally."
        payload={shareInvite}
        onClose={() => setQrOpen(false)}
      />
    </div>
  );
}
