'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  HelpCircle,
  Play,
  Plus,
  QrCode,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  buildWhatsAppShareUrl,
  createId,
  formatDuration,
  nowIso,
  sanitizeFileName,
  truncateText,
  type DifficultyLevel,
  type Note,
  type QuestionType,
  type Quiz,
  type QuizAttempt,
  type QuizQuestion,
  type Subject,
} from '@studycraft/shared';
import { quizSchema } from '@studycraft/validation';
import {
  generateLocalQuestionsFromText,
  getRevisionRecommendations,
  scoreQuizAttempt,
} from '@studycraft/study-engine';
import { useStudyCraft } from '@/components/StudyCraftProvider';
import { QrModal } from '@/components/QrModal';
import { downloadJson, readFileAsText } from '@/lib/client-files';

export default function QuizzesPage() {
  const { db, dataVersion, bumpDataVersion, toast, t } = useStudyCraft();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tab, setTab] = useState<'library' | 'create' | 'history'>('library');
  const [qrQuiz, setQrQuiz] = useState<Quiz | null>(null);

  // Create form
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [timeLimit, setTimeLimit] = useState<number>(10);
  const [draftQuestions, setDraftQuestions] = useState<QuizQuestion[]>([]);
  const [qType, setQType] = useState<QuestionType>('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState('Option A, Option B, Option C, Option D');
  const [qAnswer, setQAnswer] = useState('');
  const [qTopic, setQTopic] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [sourceNoteId, setSourceNoteId] = useState('');
  const [extractText, setExtractText] = useState('');

  // Runner state
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [lastAttempt, setLastAttempt] = useState<QuizAttempt | null>(null);

  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    (async () => {
      const [q, a, n, s] = await Promise.all([
        db.getAll('quizzes'),
        db.getAll('quizAttempts'),
        db.getAll('notes'),
        db.getAll('subjects'),
      ]);
      setQuizzes(q.sort((x, y) => y.updatedAt.localeCompare(x.updatedAt)));
      setAttempts(a.sort((x, y) => y.completedAt.localeCompare(x.completedAt)));
      setNotes(n);
      setSubjects(s);
    })();
  }, [db, dataVersion]);

  useEffect(() => {
    if (!activeQuiz || lastAttempt) return;
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [activeQuiz, lastAttempt]);

  const recommendations = useMemo(() => getRevisionRecommendations(attempts), [attempts]);

  const addDraftQuestion = () => {
    if (!qPrompt.trim() || !qAnswer.trim()) {
      toast('Enter both a question prompt and correct answer.', 'error');
      return;
    }
    const options =
      qType === 'true-false'
        ? ['True', 'False']
        : qType === 'mcq'
        ? qOptions
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined;

    if (qType === 'mcq' && (!options || options.length < 2)) {
      toast('Provide at least 2 comma-separated MCQ options.', 'error');
      return;
    }

    setDraftQuestions((prev) => [
      ...prev,
      {
        id: createId('qq'),
        type: qType,
        prompt: qPrompt.trim(),
        options,
        correctAnswer: qAnswer.trim(),
        topic: qTopic.trim() || undefined,
        explanation: qExplanation.trim() || undefined,
        difficulty,
      },
    ]);
    setQPrompt('');
    setQAnswer('');
    setQExplanation('');
  };

  const handleGenerateFromNotes = () => {
    const note = notes.find((n) => n.id === sourceNoteId);
    const text = note ? `${note.title}\n${note.content}` : extractText;
    if (!text.trim()) {
      toast('Select a note or paste text to generate draft questions locally.', 'error');
      return;
    }
    const generated = generateLocalQuestionsFromText(text, {
      maxQuestions: 6,
      difficulty,
      defaultTopic: note?.folder || 'Notes Review',
    });
    if (generated.length === 0) {
      toast('Add lines like "Term: Definition" or longer sentences to extract questions.', 'info');
      return;
    }
    setDraftQuestions((prev) => [...prev, ...generated]);
    if (!title && note) setTitle(`${note.title} Quiz`);
    toast(`Generated ${generated.length} local draft questions`, 'success');
  };

  const saveQuiz = async () => {
    if (!title.trim() || draftQuestions.length === 0) {
      toast('Add a quiz title and at least one question.', 'error');
      return;
    }
    const quiz: Quiz = {
      id: createId('quiz'),
      title: title.trim(),
      subjectId: subjectId || undefined,
      difficulty,
      timeLimitMinutes: timeLimit > 0 ? timeLimit : undefined,
      questions: draftQuestions,
      sourceNoteId: sourceNoteId || undefined,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await db.put('quizzes', quiz);
    setTitle('');
    setDraftQuestions([]);
    setTab('library');
    bumpDataVersion();
    toast('Quiz saved locally', 'success');
  };

  const deleteQuiz = async (id: string) => {
    await db.delete('quizzes', id);
    bumpDataVersion();
    toast('Quiz deleted', 'info');
  };

  const startQuiz = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setAnswers({});
    setElapsedSec(0);
    setRemainingSec((quiz.timeLimitMinutes ?? 0) * 60);
    setLastAttempt(null);
  };

  const submitQuiz = async () => {
    if (!activeQuiz) return;
    const attempt = scoreQuizAttempt(activeQuiz, answers, elapsedSec);
    await db.put('quizAttempts', attempt);
    setLastAttempt(attempt);
    bumpDataVersion();
    toast(`Scored ${attempt.score}/${attempt.totalQuestions} (${attempt.percentage}%)`, 'success');
  };

  const handleImportQuiz = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await readFileAsText(file));
      const validated = quizSchema.safeParse(parsed);
      if (!validated.success) {
        toast('Invalid quiz JSON format.', 'error');
        return;
      }
      const imported: Quiz = {
        ...validated.data,
        id: createId('quiz'),
        updatedAt: nowIso(),
      };
      await db.put('quizzes', imported);
      bumpDataVersion();
      toast('Quiz imported locally', 'success');
    } catch {
      toast('Failed to import quiz file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  if (activeQuiz) {
    return (
      <div className="mx-auto max-w-3xl space-y-5 animate-fade-in">
        <div className="sc-card flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h1 className="text-xl font-bold">{activeQuiz.title}</h1>
            <p className="text-xs text-neutral-500">
              {activeQuiz.questions.length} questions · {activeQuiz.difficulty}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400">
              <Clock className="h-3.5 w-3.5" />
              {activeQuiz.timeLimitMinutes
                ? formatDuration(remainingSec)
                : formatDuration(elapsedSec)}
            </span>
            <button type="button" onClick={() => setActiveQuiz(null)} className="sc-btn-secondary py-1.5 text-xs">
              Exit
            </button>
          </div>
        </div>

        {lastAttempt && (
          <div className="sc-card border-neutral-300 bg-neutral-100/60 p-5 dark:border-neutral-700 dark:bg-neutral-900/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  Result: {lastAttempt.score} / {lastAttempt.totalQuestions} ({lastAttempt.percentage}%)
                </h2>
                <p className="text-xs text-neutral-600 dark:text-neutral-300">
                  Completed in {formatDuration(lastAttempt.durationSeconds)} · Saved locally
                </p>
              </div>
              <button type="button" onClick={() => setActiveQuiz(null)} className="sc-btn-primary">
                Back to Library
              </button>
            </div>
            {lastAttempt.weakTopics.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-neutral-900 dark:text-neutral-400">Weak topics:</span>
                {lastAttempt.weakTopics.map((topic) => (
                  <span key={topic} className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400">
                    {topic}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="space-y-4">
          {activeQuiz.questions.map((q, idx) => {
            const record = lastAttempt?.answers.find((a) => a.questionId === q.id);
            return (
              <div key={q.id} className="sc-card p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {idx + 1}. {q.prompt}
                  </p>
                  {record &&
                    (record.isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-neutral-700" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-neutral-700" />
                    ))}
                </div>
                {q.topic && <span className="mt-1 inline-block text-[11px] text-neutral-400">Topic: {q.topic}</span>}

                <div className="mt-3 space-y-2">
                  {q.type === 'short-answer' ? (
                    <input
                      className="sc-input"
                      disabled={Boolean(lastAttempt)}
                      placeholder="Type your answer..."
                      value={answers[q.id] ?? ''}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    />
                  ) : (
                    (q.options ?? (q.type === 'true-false' ? ['True', 'False'] : [])).map((opt) => {
                      const picked = answers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(lastAttempt)}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`flex w-full items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                            picked
                              ? 'border-neutral-700 bg-neutral-100 text-neutral-900 dark:bg-neutral-900/50 dark:text-neutral-200'
                              : 'border-neutral-200 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-800/50'
                          }`}
                        >
                          <span
                            className={`h-3.5 w-3.5 rounded-full border ${
                              picked ? 'border-neutral-700 bg-neutral-950' : 'border-neutral-400'
                            }`}
                          />
                          {opt}
                        </button>
                      );
                    })
                  )}
                </div>

                {lastAttempt && (
                  <div className="mt-3 rounded-xl bg-neutral-50 p-3 text-xs dark:bg-neutral-800/70">
                    <p className="font-semibold text-neutral-900 dark:text-neutral-400">
                      Correct Answer: {q.correctAnswer}
                    </p>
                    {q.explanation && (
                      <p className="mt-1 text-neutral-600 dark:text-neutral-300">{q.explanation}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!lastAttempt && (
          <div className="flex justify-end">
            <button type="button" onClick={submitQuiz} className="sc-btn-primary px-6 py-2.5">
              Submit Quiz
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.nav.quizzes}</h1>
          <p className="text-sm text-neutral-500">
            Create quizzes manually, extract draft questions from notes offline, and track weak topics.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImportQuiz} />
          <button type="button" onClick={() => importRef.current?.click()} className="sc-btn-secondary">
            <Upload className="h-4 w-4" />
            Import
          </button>
          <button type="button" onClick={() => setTab('create')} className="sc-btn-primary">
            <Plus className="h-4 w-4" />
            Create Quiz
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['library', 'create', 'history'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setTab(m)}
            className={`rounded-xl px-4 py-2 text-sm font-medium capitalize transition ${
              tab === m
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
            }`}
          >
            {m === 'library' ? `Library (${quizzes.length})` : m === 'history' ? `Attempts (${attempts.length})` : 'Create'}
          </button>
        ))}
      </div>

      {tab === 'library' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {quizzes.length === 0 ? (
            <div className="sc-card col-span-full p-10 text-center text-sm text-neutral-500">
              <HelpCircle className="mx-auto mb-2 h-8 w-8 text-neutral-400" />
              No quizzes yet. Create one manually or generate draft questions from your notes.
            </div>
          ) : (
            quizzes.map((quiz) => {
              const sub = subjects.find((s) => s.id === quiz.subjectId);
              return (
                <div key={quiz.id} className="sc-card flex flex-col justify-between gap-4 p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold">{quiz.title}</h2>
                      <span className="sc-badge bg-neutral-100 capitalize text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                        {quiz.difficulty}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      {quiz.questions.length} questions
                      {quiz.timeLimitMinutes ? ` · ${quiz.timeLimitMinutes} min` : ''}
                      {sub ? ` · ${sub.name}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => startQuiz(quiz)} className="sc-btn-primary flex-1 py-1.5 text-xs">
                      <Play className="h-3.5 w-3.5" />
                      Start
                    </button>
                    <button
                      type="button"
                      title="Export JSON"
                      onClick={() => downloadJson(quiz, `${sanitizeFileName(quiz.title)}.studycraft-quiz.json`)}
                      className="sc-btn-secondary py-1.5 px-2.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="QR Code"
                      onClick={() => setQrQuiz(quiz)}
                      className="sc-btn-secondary py-1.5 px-2.5 text-xs"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                    </button>
                    <a
                      href={buildWhatsAppShareUrl(`StudyCraft Quiz: ${quiz.title} (${quiz.questions.length} questions)`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sc-btn-secondary py-1.5 px-2.5 text-xs"
                    >
                      WA
                    </a>
                    <button
                      type="button"
                      title="Delete"
                      onClick={() => deleteQuiz(quiz.id)}
                      className="sc-btn-secondary py-1.5 px-2.5 text-xs text-neutral-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'create' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="sc-card space-y-4 p-5 lg:col-span-7">
            <h2 className="text-base font-semibold">Quiz Details</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                className="sc-input sm:col-span-2"
                placeholder="Quiz title (e.g., Chapter 4 Thermodynamics)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <select className="sc-input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                <option value="">No subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="sc-input"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
                <input
                  className="sc-input"
                  type="number"
                  min={0}
                  max={180}
                  placeholder="Minutes"
                  value={timeLimit}
                  onChange={(e) => setTimeLimit(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <h3 className="text-sm font-semibold">Add Question Manually</h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <select className="sc-input" value={qType} onChange={(e) => setQType(e.target.value as QuestionType)}>
                  <option value="mcq">Multiple Choice (MCQ)</option>
                  <option value="true-false">True / False</option>
                  <option value="short-answer">Short Answer</option>
                </select>
                <input
                  className="sc-input"
                  placeholder="Topic tag (for weak-topic analysis)"
                  value={qTopic}
                  onChange={(e) => setQTopic(e.target.value)}
                />
                <textarea
                  className="sc-input sm:col-span-2"
                  rows={2}
                  placeholder="Question prompt..."
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                />
                {qType === 'mcq' && (
                  <input
                    className="sc-input sm:col-span-2"
                    placeholder="Options (comma-separated, e.g., Paris, London, Berlin, Rome)"
                    value={qOptions}
                    onChange={(e) => setQOptions(e.target.value)}
                  />
                )}
                <input
                  className="sc-input"
                  placeholder={qType === 'true-false' ? 'True or False' : 'Correct answer'}
                  value={qAnswer}
                  onChange={(e) => setQAnswer(e.target.value)}
                />
                <input
                  className="sc-input"
                  placeholder="Explanation (optional)"
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                />
              </div>
              <button type="button" onClick={addDraftQuestion} className="sc-btn-secondary mt-3">
                <Plus className="h-4 w-4" />
                Add Question
              </button>
            </div>

            <div className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-neutral-700" />
                Extract Draft Questions Offline (No AI needed)
              </h3>
              <p className="mt-0.5 text-xs text-neutral-500">
                Works best with “Term: Definition” lines or clear textbook sentences.
              </p>
              <div className="mt-2 space-y-2">
                <select className="sc-input" value={sourceNoteId} onChange={(e) => setSourceNoteId(e.target.value)}>
                  <option value="">Or paste text below...</option>
                  {notes.map((n) => (
                    <option key={n.id} value={n.id}>
                      Note: {n.title || 'Untitled'}
                    </option>
                  ))}
                </select>
                {!sourceNoteId && (
                  <textarea
                    className="sc-input"
                    rows={3}
                    placeholder={'Mitochondria: Powerhouse of the cell that generates ATP.\nOsmosis: Movement of solvent across a semipermeable membrane.'}
                    value={extractText}
                    onChange={(e) => setExtractText(e.target.value)}
                  />
                )}
                <button type="button" onClick={handleGenerateFromNotes} className="sc-btn-secondary">
                  Generate Local Drafts
                </button>
              </div>
            </div>
          </div>

          <div className="sc-card flex flex-col gap-3 p-5 lg:col-span-5">
            <h2 className="text-base font-semibold">Draft Questions ({draftQuestions.length})</h2>
            <div className="flex-1 space-y-2 overflow-y-auto max-h-[420px]">
              {draftQuestions.length === 0 ? (
                <p className="text-xs text-neutral-500">No questions added yet.</p>
              ) : (
                draftQuestions.map((dq, i) => (
                  <div key={dq.id} className="rounded-xl border border-neutral-200 p-3 text-xs dark:border-neutral-800">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold">
                        {i + 1}. {dq.prompt}
                      </p>
                      <button
                        type="button"
                        onClick={() => setDraftQuestions((p) => p.filter((x) => x.id !== dq.id))}
                        className="text-neutral-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 text-neutral-900 dark:text-neutral-400">Ans: {dq.correctAnswer}</p>
                  </div>
                ))
              )}
            </div>
            <button type="button" onClick={saveQuiz} className="sc-btn-primary w-full">
              Save Quiz Locally
            </button>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="sc-card space-y-3 p-5 lg:col-span-2">
            <h2 className="text-base font-semibold">Previous Attempts</h2>
            {attempts.length === 0 ? (
              <p className="text-sm text-neutral-500">Take a quiz to see your real score history here.</p>
            ) : (
              <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {attempts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-medium">{a.quizTitle}</p>
                      <p className="text-xs text-neutral-500">
                        {new Date(a.completedAt).toLocaleString()} · {formatDuration(a.durationSeconds)}
                      </p>
                    </div>
                    <span
                      className={`sc-badge ${
                        a.percentage >= 70
                          ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                          : 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                      }`}
                    >
                      {a.score}/{a.totalQuestions} ({a.percentage}%)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="sc-card space-y-3 p-5">
            <h2 className="flex items-center gap-1.5 text-base font-semibold">
              <AlertCircle className="h-4 w-4 text-neutral-700" />
              Weak-Topic Recommendations
            </h2>
            {recommendations.length === 0 ? (
              <p className="text-xs text-neutral-500">
                Add topic tags to your questions and complete quizzes to unlock weak-topic analysis.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recommendations.map((rec) => (
                  <div key={rec.topic} className="rounded-xl bg-neutral-100/80 p-3 text-xs dark:bg-neutral-900/30">
                    <p className="font-semibold text-neutral-900 dark:text-neutral-200">
                      {rec.topic} ({rec.missCount} missed)
                    </p>
                    <p className="mt-0.5 text-neutral-600 dark:text-neutral-300">{rec.recommendation}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <QrModal
        open={Boolean(qrQuiz)}
        title={qrQuiz?.title ?? 'Quiz'}
        subtitle="Compact summary QR code. Export JSON for full question banks."
        payload={
          qrQuiz
            ? truncateText(
                `${qrQuiz.title}\n${qrQuiz.questions.map((q, i) => `${i + 1}. ${q.prompt}`).join('\n')}`,
                1800
              )
            : ''
        }
        onClose={() => setQrQuiz(null)}
      />
    </div>
  );
}
