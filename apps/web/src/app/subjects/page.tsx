'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  FileText,
  FolderKanban,
  HelpCircle,
  Layers,
  NotebookPen,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  SUBJECT_COLORS,
  createId,
  nowIso,
  type FlashcardDeck,
  type Note,
  type PdfDocumentMeta,
  type Quiz,
  type Subject,
} from '@studycraft/shared';
import { useStudyCraft } from '@/components/StudyCraftProvider';

export default function SubjectsPage() {
  const { db, dataVersion, bumpDataVersion, toast, t } = useStudyCraft();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [pdfs, setPdfs] = useState<PdfDocumentMeta[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [goalHours, setGoalHours] = useState(4);
  const [topicText, setTopicText] = useState('');

  useEffect(() => {
    (async () => {
      const [s, n, p, q, d] = await Promise.all([
        db.getAll('subjects'),
        db.getAll('notes'),
        db.getAll('pdfMeta'),
        db.getAll('quizzes'),
        db.getAll('flashcardDecks'),
      ]);
      setSubjects(s.sort((a, b) => a.name.localeCompare(b.name)));
      setNotes(n);
      setPdfs(p);
      setQuizzes(q);
      setDecks(d);
      if (!selectedId && s.length > 0) setSelectedId(s[0].id);
    })();
  }, [db, dataVersion, selectedId]);

  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const item: Subject = {
      id: createId('sub'),
      name: name.trim(),
      code: code.trim() || undefined,
      color,
      icon: 'BookOpen',
      goalHoursPerWeek: Math.max(0, Number(goalHours) || 0),
      topics: [],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await db.put('subjects', item);
    setName('');
    setCode('');
    setSelectedId(item.id);
    bumpDataVersion();
    toast('Subject created', 'success');
  };

  const deleteSubject = async (id: string) => {
    await db.delete('subjects', id);
    if (selectedId === id) setSelectedId(null);
    bumpDataVersion();
    toast('Subject removed', 'info');
  };

  const selected = subjects.find((s) => s.id === selectedId) ?? null;

  const addTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !topicText.trim()) return;
    const updated: Subject = {
      ...selected,
      topics: [
        ...selected.topics,
        { id: createId('topic'), title: topicText.trim(), completed: false },
      ],
      updatedAt: nowIso(),
    };
    await db.put('subjects', updated);
    setTopicText('');
    bumpDataVersion();
  };

  const toggleTopic = async (topicId: string) => {
    if (!selected) return;
    const updated: Subject = {
      ...selected,
      topics: selected.topics.map((tp) =>
        tp.id === topicId ? { ...tp, completed: !tp.completed } : tp
      ),
      updatedAt: nowIso(),
    };
    await db.put('subjects', updated);
    bumpDataVersion();
  };

  const removeTopic = async (topicId: string) => {
    if (!selected) return;
    const updated: Subject = {
      ...selected,
      topics: selected.topics.filter((tp) => tp.id !== topicId),
      updatedAt: nowIso(),
    };
    await db.put('subjects', updated);
    bumpDataVersion();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t.nav.subjects}</h1>
        <p className="text-sm text-neutral-500">
          Organize courses, syllabus topics, and see linked notes, PDFs, quizzes, and flashcards.
        </p>
      </div>

      <form onSubmit={addSubject} className="sc-card grid gap-3 p-5 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-4">
          <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Subject Name
          </label>
          <input
            className="sc-input"
            placeholder="e.g., Physics, Organic Chemistry, History"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Code (optional)
          </label>
          <input
            className="sc-input"
            placeholder="PHY-101"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Goal hrs/week
          </label>
          <input
            className="sc-input"
            type="number"
            min={0}
            max={80}
            value={goalHours}
            onChange={(e) => setGoalHours(Number(e.target.value))}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Color
          </label>
          <div className="flex flex-wrap gap-1.5 py-1">
            {SUBJECT_COLORS.slice(0, 6).map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Select color ${c}`}
                onClick={() => setColor(c)}
                className={`h-6 w-6 rounded-full transition ${
                  color === c ? 'ring-2 ring-neutral-900 ring-offset-2 dark:ring-white dark:ring-offset-neutral-900' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="sc-btn-primary w-full">
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </form>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-2.5">
          {subjects.length === 0 ? (
            <div className="sc-card p-6 text-center text-sm text-neutral-500">
              <FolderKanban className="mx-auto mb-2 h-8 w-8 text-neutral-400" />
              No subjects yet. Add your first subject above.
            </div>
          ) : (
            subjects.map((sub) => {
              const doneCount = sub.topics.filter((tp) => tp.completed).length;
              const pct = sub.topics.length ? Math.round((doneCount / sub.topics.length) * 100) : 0;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedId(sub.id)}
                  className={`sc-card flex w-full flex-col gap-2 p-4 text-left transition ${
                    selectedId === sub.id
                      ? 'border-neutral-700 ring-2 ring-neutral-900/20'
                      : 'hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full"
                        style={{ backgroundColor: sub.color }}
                      />
                      <span className="truncate font-semibold">{sub.name}</span>
                    </div>
                    {sub.code && <span className="sc-badge bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">{sub.code}</span>}
                  </div>
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span>{sub.goalHoursPerWeek}h / week goal</span>
                    <span>{pct}% syllabus</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: sub.color }}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-2">
          {!selected ? (
            <div className="sc-card p-8 text-center text-sm text-neutral-500">
              Select a subject to manage its syllabus checklist and view linked resources.
            </div>
          ) : (
            <div className="sc-card space-y-6 p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="h-5 w-5 rounded-lg"
                    style={{ backgroundColor: selected.color }}
                  />
                  <div>
                    <h2 className="text-xl font-bold">{selected.name}</h2>
                    <p className="text-xs text-neutral-500">
                      {selected.code ? `${selected.code} · ` : ''}
                      Target: {selected.goalHoursPerWeek} hours/week
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteSubject(selected.id)}
                  className="sc-btn-secondary text-neutral-900 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900/40"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Notes', icon: NotebookPen, count: notes.filter((n) => n.subjectId === selected.id).length },
                  { label: 'PDFs', icon: FileText, count: pdfs.filter((p) => p.subjectId === selected.id).length },
                  { label: 'Quizzes', icon: HelpCircle, count: quizzes.filter((q) => q.subjectId === selected.id).length },
                  { label: 'Decks', icon: Layers, count: decks.filter((d) => d.subjectId === selected.id).length },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div key={stat.label} className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/60">
                      <Icon className="h-4 w-4 text-neutral-400" />
                      <p className="mt-1.5 text-lg font-bold">{stat.count}</p>
                      <p className="text-xs text-neutral-500">{stat.label}</p>
                    </div>
                  );
                })}
              </div>

              <div>
                <h3 className="text-sm font-semibold">Syllabus Topics Checklist</h3>
                <form onSubmit={addTopic} className="mt-2 flex gap-2">
                  <input
                    className="sc-input"
                    placeholder="Add chapter or topic..."
                    value={topicText}
                    onChange={(e) => setTopicText(e.target.value)}
                  />
                  <button type="submit" className="sc-btn-primary shrink-0">
                    Add Topic
                  </button>
                </form>
                <ul className="mt-3 space-y-2">
                  {selected.topics.length === 0 ? (
                    <p className="text-xs text-neutral-500">No syllabus topics yet.</p>
                  ) : (
                    selected.topics.map((tp) => (
                      <li
                        key={tp.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 px-3 py-2 text-sm dark:border-neutral-800"
                      >
                        <button
                          type="button"
                          onClick={() => toggleTopic(tp.id)}
                          className="flex flex-1 items-center gap-2 text-left"
                        >
                          {tp.completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-neutral-700" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-neutral-400" />
                          )}
                          <span className={tp.completed ? 'line-through text-neutral-400' : ''}>
                            {tp.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label="Remove topic"
                          onClick={() => removeTopic(tp.id)}
                          className="text-neutral-400 hover:text-neutral-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
