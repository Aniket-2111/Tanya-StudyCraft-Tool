'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  NotebookPen,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  MAX_AI_CONTEXT_CHARS,
  MAX_AI_PROMPT_CHARS,
  createId,
  nowIso,
  type AIResponsePayload,
  type AITaskMode,
  type Note,
} from '@studycraft/shared';
import { useStudyCraft } from '@/components/StudyCraftProvider';
import { SafeMarkdown } from '@/components/SafeMarkdown';

const TASK_MODES: Array<{ id: AITaskMode; label: string }> = [
  { id: 'ask', label: 'Ask Question' },
  { id: 'explain-simple', label: 'Explain Simply' },
  { id: 'explain-detailed', label: 'Detailed Explanation' },
  { id: 'step-by-step', label: 'Step-by-Step Solution' },
  { id: 'examples', label: 'Give Examples' },
  { id: 'summary-short', label: 'Short Summary' },
  { id: 'summary-long', label: 'Long Summary' },
  { id: 'revision-notes', label: 'Revision Notes' },
  { id: 'chapter-explanation', label: 'Chapter Explanation' },
  { id: 'translate', label: 'Translate' },
  { id: 'practice-questions', label: 'Practice Questions' },
  { id: 'mcq', label: 'Generate MCQs' },
  { id: 'exam-prep', label: 'Exam Preparation' },
];

export default function AITutorPage() {
  const { db, preferences, t, toast, bumpDataVersion } = useStudyCraft();
  const [status, setStatus] = useState<{ checked: boolean; configured: boolean; provider?: string | null; model?: string | null }>({
    checked: false,
    configured: false,
  });
  const [notes, setNotes] = useState<Note[]>([]);
  const [mode, setMode] = useState<AITaskMode>('explain-simple');
  const [subject, setSubject] = useState('');
  const [prompt, setPrompt] = useState('');
  const [contextText, setContextText] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState('');
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<AIResponsePayload | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/ai', { method: 'GET' });
        const data = await res.json();
        setStatus({
          checked: true,
          configured: Boolean(data.configured),
          provider: data.provider,
          model: data.model,
        });
      } catch {
        setStatus({ checked: true, configured: false });
      }
      setNotes(await db.getAll('notes'));
    })();
  }, [db]);

  const handleSelectNote = (id: string) => {
    setSelectedNoteId(id);
    const n = notes.find((x) => x.id === id);
    if (n) {
      setContextText(`${n.title}\n\n${n.content}`.slice(0, MAX_AI_CONTEXT_CHARS));
    }
  };

  const handleRequestSubmit = () => {
    if (!prompt.trim()) {
      toast('Enter a question or topic first.', 'error');
      return;
    }
    setConsentModalOpen(true);
  };

  const executeConsentedRequest = async () => {
    setConsentModalOpen(false);
    setLoading(true);
    setResponse(null);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: prompt.trim().slice(0, MAX_AI_PROMPT_CHARS),
          contextText: contextText.trim().slice(0, MAX_AI_CONTEXT_CHARS) || undefined,
          targetLanguage: preferences.language,
          subject: subject.trim() || undefined,
          consentGiven: true,
        }),
      });
      const data: AIResponsePayload = await res.json();
      setResponse(data);
      if (!data.ok) {
        toast(data.error || 'AI request could not be completed.', 'error');
      }
    } catch {
      setResponse({
        ok: false,
        configured: status.configured,
        error: 'Network error while reaching /api/ai. All offline StudyCraft features remain available.',
      });
    } finally {
      setLoading(false);
    }
  };

  const saveAnswerAsNote = async () => {
    if (!response?.content) return;
    await db.put('notes', {
      id: createId('note'),
      title: `AI Tutor: ${prompt.slice(0, 60)}`,
      content: response.content,
      folder: 'AI Notes',
      tags: ['ai-tutor', mode],
      isFavorite: false,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    bumpDataVersion();
    toast('Response saved locally to My Notes!', 'success');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-900 dark:bg-neutral-900/60 dark:text-neutral-400">
          <BrainCircuit className="h-3.5 w-3.5" />
          Optional Serverless Gateway
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{t.tutor.title}</h1>
        <p className="text-sm text-neutral-500">{t.tutor.subtitle}</p>
      </div>

      {/* Config status banner */}
      {status.checked && !status.configured && (
        <div className="sc-card flex items-start gap-3 border-neutral-300 bg-neutral-100/70 p-4 dark:border-neutral-700 dark:bg-neutral-900/30">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-neutral-900 dark:text-neutral-400" />
          <div className="text-sm">
            <p className="font-semibold text-neutral-900 dark:text-neutral-200">{t.tutor.unconfiguredTitle}</p>
            <p className="mt-1 text-xs text-neutral-900 dark:text-neutral-400">
              {t.tutor.unconfiguredBody} To enable it on Vercel or locally, set{' '}
              <code className="rounded bg-neutral-100 px-1 py-0.5 font-mono dark:bg-neutral-900/50">AI_PROVIDER</code> and{' '}
              <code className="rounded bg-neutral-100 px-1 py-0.5 font-mono dark:bg-neutral-900/50">AI_API_KEY</code>{' '}
              (server-side only — never prefixed with <code>NEXT_PUBLIC_</code>).
            </p>
          </div>
        </div>
      )}

      {status.checked && status.configured && (
        <div className="sc-card flex items-center gap-2 border-neutral-300 bg-neutral-100/70 px-4 py-2.5 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900/30 dark:text-neutral-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            AI gateway configured ({status.provider} · {status.model}). Explicit consent is still required before every send.
          </span>
        </div>
      )}

      <div className="sc-card space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Study Mode</label>
            <select className="sc-input" value={mode} onChange={(e) => setMode(e.target.value as AITaskMode)}>
              {TASK_MODES.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Subject (optional)</label>
            <input className="sc-input" placeholder="e.g., Biology, Calculus, History" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-500">Your Prompt / Question</label>
          <textarea
            className="sc-input"
            rows={4}
            maxLength={MAX_AI_PROMPT_CHARS}
            placeholder={t.tutor.placeholder}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <p className="mt-1 text-right text-[11px] text-neutral-400">
            {prompt.length} / {MAX_AI_PROMPT_CHARS}
          </p>
        </div>

        <div>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-neutral-500">{t.tutor.contextLabel}</label>
            {notes.length > 0 && (
              <select
                value={selectedNoteId}
                onChange={(e) => handleSelectNote(e.target.value)}
                className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] dark:border-neutral-700 dark:bg-neutral-800"
              >
                <option value="">Attach from My Notes...</option>
                {notes.map((n) => (
                  <option key={n.id} value={n.id}>{n.title || 'Untitled Note'}</option>
                ))}
              </select>
            )}
          </div>
          <textarea
            className="sc-input font-mono text-xs"
            rows={3}
            maxLength={MAX_AI_CONTEXT_CHARS}
            placeholder="Only paste text you are comfortable sending to the configured AI provider."
            value={contextText}
            onChange={(e) => setContextText(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="flex items-center gap-1.5 text-xs text-neutral-500">
            <ShieldCheck className="h-4 w-4 text-neutral-700" />
            Nothing leaves your device until you confirm consent.
          </span>
          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={handleRequestSubmit}
            className="sc-btn-primary"
          >
            <Send className="h-4 w-4" />
            {loading ? 'Thinking...' : t.tutor.askButton}
          </button>
        </div>
      </div>

      {response && (
        <div className="sc-card p-5 animate-fade-in">
          {response.ok && response.content ? (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3 dark:border-neutral-800">
                <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-400">
                  AI Response ({response.provider} · {response.model})
                </span>
                <button type="button" onClick={saveAnswerAsNote} className="sc-btn-secondary py-1.5 text-xs">
                  <NotebookPen className="h-3.5 w-3.5" />
                  Save to My Notes
                </button>
              </div>
              <SafeMarkdown content={response.content} />
            </>
          ) : (
            <div className="text-sm text-neutral-900 dark:text-neutral-400">
              <p className="font-semibold">{response.error || 'AI Tutor unavailable'}</p>
              {response.message && <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">{response.message}</p>}
            </div>
          )}
        </div>
      )}

      {/* Explicit Consent Modal */}
      {consentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm">
          <div className="sc-card max-w-md space-y-4 p-6 animate-fade-in">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-6 w-6 shrink-0 text-neutral-900" />
              <div>
                <h2 className="text-base font-bold">{t.tutor.consentTitle}</h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {t.tutor.consentBody}
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-neutral-50 p-3 text-xs dark:bg-neutral-800/70">
              <p className="font-semibold">Content being sent:</p>
              <p className="mt-1 line-clamp-3 text-neutral-600 dark:text-neutral-300">{prompt}</p>
              {contextText.trim() && (
                <p className="mt-1 text-[11px] text-neutral-900 dark:text-neutral-400">
                  + {contextText.trim().length} characters of attached context text
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConsentModalOpen(false)} className="sc-btn-secondary">
                {t.common.cancel}
              </button>
              <button type="button" onClick={executeConsentedRequest} className="sc-btn-primary">
                {t.tutor.consentAccept}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
