'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Bold,
  CheckSquare,
  Code,
  Copy,
  Download,
  Eye,
  FileDown,
  Heading2,
  Italic,
  List,
  ListOrdered,
  NotebookPen,
  PenLine,
  Plus,
  QrCode,
  Quote,
  Search,
  Share2,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  buildWhatsAppShareUrl,
  createId,
  nowIso,
  sanitizeFileName,
  stripMarkdown,
  truncateText,
  type Note,
  type Subject,
} from '@studycraft/shared';
import { exportNoteToPdf } from '@studycraft/pdf-engine';
import { useStudyCraft } from '@/components/StudyCraftProvider';
import { SafeMarkdown } from '@/components/SafeMarkdown';
import { QrModal } from '@/components/QrModal';
import {
  downloadBytes,
  downloadText,
  readFileAsText,
  shareContentOrDownload,
} from '@/lib/client-files';

export default function NotesPage() {
  const { db, dataVersion, bumpDataVersion, toast, t } = useStudyCraft();
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites' | 'archived'>('all');
  const [folderFilter, setFolderFilter] = useState<string>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'edit' | 'preview' | 'split'>('edit');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [qrOpen, setQrOpen] = useState(false);

  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftFolder, setDraftFolder] = useState('General');
  const [draftTags, setDraftTags] = useState('');
  const [draftSubjectId, setDraftSubjectId] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      const [n, s] = await Promise.all([db.getAll('notes'), db.getAll('subjects')]);
      const sorted = n.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      setNotes(sorted);
      setSubjects(s);
    })();
  }, [db, dataVersion]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeId) ?? null,
    [notes, activeId]
  );

  const loadIntoDraft = useCallback((note: Note) => {
    setActiveId(note.id);
    setDraftTitle(note.title);
    setDraftContent(note.content);
    setDraftFolder(note.folder || 'General');
    setDraftTags(note.tags.join(', '));
    setDraftSubjectId(note.subjectId || '');
    setSaveState('saved');
  }, []);

  useEffect(() => {
    if (!activeId && notes.length > 0) {
      loadIntoDraft(notes[0]);
    }
  }, [activeId, notes, loadIntoDraft]);

  const persistDraft = useCallback(
    async (
      id: string,
      patch: Partial<Pick<Note, 'title' | 'content' | 'folder' | 'tags' | 'subjectId'>>
    ) => {
      const existing = await db.getById('notes', id);
      if (!existing) return;
      const updated: Note = {
        ...existing,
        ...patch,
        updatedAt: nowIso(),
      };
      await db.put('notes', updated);
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? updated : n)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      );
      setSaveState('saved');
    },
    [db]
  );

  const scheduleAutosave = (
    nextTitle: string,
    nextContent: string,
    nextFolder: string,
    nextTagsStr: string,
    nextSubjectId: string
  ) => {
    if (!activeId) return;
    setSaveState('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    const id = activeId;
    saveTimerRef.current = setTimeout(() => {
      const tags = nextTagsStr
        .split(',')
        .map((tg) => tg.trim())
        .filter(Boolean);
      persistDraft(id, {
        title: nextTitle,
        content: nextContent,
        folder: nextFolder.trim() || 'General',
        tags,
        subjectId: nextSubjectId || undefined,
      });
    }, 350);
  };

  const createNote = async () => {
    const note: Note = {
      id: createId('note'),
      title: 'Untitled Note',
      content: '',
      folder: folderFilter !== 'ALL' ? folderFilter : 'General',
      tags: [],
      subjectId: subjectFilter !== 'ALL' ? subjectFilter : undefined,
      isFavorite: false,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await db.put('notes', note);
    setNotes((prev) => [note, ...prev]);
    loadIntoDraft(note);
    bumpDataVersion();
    toast('New note created', 'success');
  };

  const duplicateNote = async () => {
    if (!activeNote) return;
    const copy: Note = {
      ...activeNote,
      id: createId('note'),
      title: `${activeNote.title || 'Untitled Note'} (Copy)`,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await db.put('notes', copy);
    setNotes((prev) => [copy, ...prev]);
    loadIntoDraft(copy);
    bumpDataVersion();
    toast('Note duplicated', 'success');
  };

  const toggleFlag = async (field: 'isFavorite' | 'isArchived') => {
    if (!activeNote) return;
    const updated: Note = {
      ...activeNote,
      [field]: !activeNote[field],
      updatedAt: nowIso(),
    };
    await db.put('notes', updated);
    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    bumpDataVersion();
  };

  const deleteNote = async () => {
    if (!activeNote) return;
    await db.delete('notes', activeNote.id);
    const remaining = notes.filter((n) => n.id !== activeNote.id);
    setNotes(remaining);
    if (remaining.length > 0) loadIntoDraft(remaining[0]);
    else {
      setActiveId(null);
      setDraftTitle('');
      setDraftContent('');
    }
    bumpDataVersion();
    toast('Note deleted', 'info');
  };

  const insertFormat = (prefix: string, suffix = '', placeholder = 'text') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draftContent.slice(start, end) || placeholder;
    const next =
      draftContent.slice(0, start) + prefix + selected + suffix + draftContent.slice(end);
    setDraftContent(next);
    scheduleAutosave(draftTitle, next, draftFolder, draftTags, draftSubjectId);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  const exportMarkdown = () => {
    if (!activeNote) return;
    const content = `# ${draftTitle || 'Untitled'}\n\n${draftContent}`;
    downloadText(content, `${sanitizeFileName(draftTitle || 'note')}.md`, 'text/markdown;charset=utf-8');
    toast('Exported as Markdown', 'success');
  };

  const exportTxt = () => {
    if (!activeNote) return;
    const content = `${draftTitle || 'Untitled'}\n\n${stripMarkdown(draftContent)}`;
    downloadText(content, `${sanitizeFileName(draftTitle || 'note')}.txt`);
    toast('Exported as plain text', 'success');
  };

  const exportPdf = async () => {
    if (!activeNote) return;
    try {
      const res = await exportNoteToPdf(draftTitle || 'Untitled Note', stripMarkdown(draftContent));
      downloadBytes(res.bytes, `${sanitizeFileName(draftTitle || 'note')}.pdf`, 'application/pdf');
      if (res.usedUnicodeFallback) {
        toast('PDF exported (non-Latin scripts use ASCII fallback in built-in font).', 'info');
      } else {
        toast('Exported as PDF', 'success');
      }
    } catch {
      toast('Could not export note to PDF.', 'error');
    }
  };

  const shareNote = async () => {
    if (!activeNote) return;
    const payload = `${draftTitle || 'Study Note'}\n\n${draftContent}`;
    const outcome = await shareContentOrDownload({
      title: draftTitle || 'Study Note',
      text: payload,
    });
    toast(
      outcome === 'copied'
        ? 'Note copied to clipboard'
        : outcome === 'downloaded'
        ? 'Note downloaded for sharing'
        : 'Shared successfully',
      'success'
    );
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      const cleanTitle = file.name.replace(/\.(md|txt|json)$/i, '');
      const note: Note = {
        id: createId('note'),
        title: cleanTitle || 'Imported Note',
        content: text,
        folder: 'Imported',
        tags: ['imported'],
        isFavorite: false,
        isArchived: false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      await db.put('notes', note);
      setNotes((prev) => [note, ...prev]);
      loadIntoDraft(note);
      bumpDataVersion();
      toast('Note imported locally', 'success');
    } catch {
      toast('Failed to import note file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const folders = useMemo(
    () => Array.from(new Set(notes.map((n) => n.folder || 'General'))).sort(),
    [notes]
  );

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (filterMode === 'archived' && !n.isArchived) return false;
      if (filterMode !== 'archived' && n.isArchived) return false;
      if (filterMode === 'favorites' && !n.isFavorite) return false;
      if (folderFilter !== 'ALL' && (n.folder || 'General') !== folderFilter) return false;
      if (subjectFilter !== 'ALL' && n.subjectId !== subjectFilter) return false;
      if (q) {
        const hay = `${n.title} ${n.content} ${n.folder} ${n.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notes, search, filterMode, folderFilter, subjectFilter]);

  const qrPayload = useMemo(() => {
    if (!activeNote) return '';
    return truncateText(`${draftTitle}\n\n${draftContent}`, 1800);
  }, [activeNote, draftTitle, draftContent]);

  return (
    <div className="mx-auto max-w-7xl space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.nav.notes}</h1>
          <p className="text-sm text-neutral-500">
            Autosaved locally in your browser. Export as PDF, Markdown, or share with friends.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept=".md,.txt,text/plain,text/markdown"
            className="hidden"
            onChange={handleImport}
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="sc-btn-secondary"
          >
            <Upload className="h-4 w-4" />
            Import
          </button>
          <button type="button" onClick={createNote} className="sc-btn-primary">
            <Plus className="h-4 w-4" />
            New Note
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Note List Sidebar */}
        <div className="sc-card flex flex-col gap-3 p-3.5 lg:col-span-4 xl:col-span-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <input
              className="sc-input pl-9"
              placeholder="Search notes & tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex gap-1">
            {(['all', 'favorites', 'archived'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFilterMode(m)}
                className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium capitalize transition ${
                  filterMode === m
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Filter by folder"
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="sc-input py-1.5 text-xs"
            >
              <option value="ALL">All folders</option>
              {folders.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="sc-input py-1.5 text-xs"
            >
              <option value="ALL">All subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {filteredNotes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-200 p-6 text-center text-xs text-neutral-500 dark:border-neutral-700">
                <NotebookPen className="mx-auto mb-2 h-6 w-6 text-neutral-400" />
                No notes match. Click “New Note” to start writing.
              </div>
            ) : (
              filteredNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => loadIntoDraft(n)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    activeId === n.id
                      ? 'border-neutral-700 bg-neutral-100/70 dark:border-neutral-700 dark:bg-neutral-900/30'
                      : 'border-neutral-200/80 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold">
                      {n.title || 'Untitled Note'}
                    </p>
                    {n.isFavorite && <Star className="h-3.5 w-3.5 shrink-0 fill-neutral-900 text-neutral-400" />}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-neutral-500">
                    {stripMarkdown(n.content) || 'Empty note...'}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-neutral-400">
                    <span className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-neutral-800">
                      {n.folder || 'General'}
                    </span>
                    <span>{new Date(n.updatedAt).toLocaleDateString()}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Editor */}
        <div className="sc-card flex flex-col p-4 lg:col-span-8 xl:col-span-9">
          {!activeNote ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center text-center text-neutral-500">
              <NotebookPen className="mb-3 h-10 w-10 text-neutral-300" />
              <p className="font-medium">No note selected</p>
              <button type="button" onClick={createNote} className="sc-btn-primary mt-4">
                <Plus className="h-4 w-4" />
                Create your first note
              </button>
            </div>
          ) : (
            <>
              {/* Title + actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3 dark:border-neutral-800">
                <input
                  value={draftTitle}
                  onChange={(e) => {
                    setDraftTitle(e.target.value);
                    scheduleAutosave(
                      e.target.value,
                      draftContent,
                      draftFolder,
                      draftTags,
                      draftSubjectId
                    );
                  }}
                  placeholder="Note title..."
                  className="min-w-0 flex-1 bg-transparent text-lg font-bold focus:outline-none sm:text-xl"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-medium text-neutral-900 dark:text-neutral-400">
                    {saveState === 'saving' ? 'Saving...' : 'Saved locally'}
                  </span>
                  <button
                    type="button"
                    title="Favorite"
                    onClick={() => toggleFlag('isFavorite')}
                    className="rounded-lg p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        activeNote.isFavorite ? 'fill-neutral-900 text-neutral-400' : 'text-neutral-400'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    title="Duplicate"
                    onClick={duplicateNote}
                    className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title={activeNote.isArchived ? 'Unarchive' : 'Archive'}
                    onClick={() => toggleFlag('isArchived')}
                    className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    onClick={deleteNote}
                    className="rounded-lg p-1.5 text-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Metadata row */}
              <div className="grid gap-2 py-3 sm:grid-cols-3">
                <input
                  className="sc-input py-1.5 text-xs"
                  placeholder="Folder (e.g., Physics)"
                  value={draftFolder}
                  onChange={(e) => {
                    setDraftFolder(e.target.value);
                    scheduleAutosave(
                      draftTitle,
                      draftContent,
                      e.target.value,
                      draftTags,
                      draftSubjectId
                    );
                  }}
                />
                <select
                  aria-label="Subject"
                  value={draftSubjectId}
                  onChange={(e) => {
                    setDraftSubjectId(e.target.value);
                    scheduleAutosave(
                      draftTitle,
                      draftContent,
                      draftFolder,
                      draftTags,
                      e.target.value
                    );
                  }}
                  className="sc-input py-1.5 text-xs"
                >
                  <option value="">No subject linked</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  className="sc-input py-1.5 text-xs"
                  placeholder="Tags (comma-separated)"
                  value={draftTags}
                  onChange={(e) => {
                    setDraftTags(e.target.value);
                    scheduleAutosave(
                      draftTitle,
                      draftContent,
                      draftFolder,
                      e.target.value,
                      draftSubjectId
                    );
                  }}
                />
              </div>

              {/* Formatting toolbar + View toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-100 p-1.5 dark:bg-neutral-800/80">
                <div className="flex flex-wrap items-center gap-0.5">
                  {[
                    { icon: Heading2, label: 'Heading', action: () => insertFormat('## ', '', 'Heading') },
                    { icon: Bold, label: 'Bold', action: () => insertFormat('**', '**', 'bold') },
                    { icon: Italic, label: 'Italic', action: () => insertFormat('*', '*', 'italic') },
                    { icon: List, label: 'Bullet list', action: () => insertFormat('- ', '', 'list item') },
                    { icon: ListOrdered, label: 'Numbered list', action: () => insertFormat('1. ', '', 'step') },
                    { icon: CheckSquare, label: 'Checklist', action: () => insertFormat('- [ ] ', '', 'task') },
                    { icon: Quote, label: 'Quote', action: () => insertFormat('> ', '', 'quote') },
                    { icon: Code, label: 'Code block', action: () => insertFormat('```\n', '\n```', 'code') },
                  ].map((btn) => {
                    const Icon = btn.icon;
                    return (
                      <button
                        key={btn.label}
                        type="button"
                        title={btn.label}
                        onClick={btn.action}
                        className="rounded-lg p-1.5 text-neutral-600 hover:bg-white hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-700"
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-white p-0.5 dark:bg-neutral-900">
                  {[
                    { id: 'edit', label: 'Write', icon: PenLine },
                    { id: 'split', label: 'Split', icon: NotebookPen },
                    { id: 'preview', label: 'Preview', icon: Eye },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setViewMode(m.id as 'edit' | 'preview' | 'split')}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                          viewMode === m.id
                            ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                            : 'text-neutral-600 dark:text-neutral-400'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Writing surface */}
              <div className={`mt-3 grid flex-1 gap-4 ${viewMode === 'split' ? 'md:grid-cols-2' : ''}`}>
                {viewMode !== 'preview' && (
                  <textarea
                    ref={textareaRef}
                    value={draftContent}
                    onChange={(e) => {
                      setDraftContent(e.target.value);
                      scheduleAutosave(
                        draftTitle,
                        e.target.value,
                        draftFolder,
                        draftTags,
                        draftSubjectId
                      );
                    }}
                    placeholder="Start writing your study notes here... Use Markdown headings, lists, and code blocks."
                    className="min-h-[360px] w-full resize-y rounded-xl border border-neutral-200 bg-white p-4 font-mono text-sm leading-relaxed focus:border-neutral-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950"
                  />
                )}
                {viewMode !== 'edit' && (
                  <div className="min-h-[360px] overflow-y-auto rounded-xl border border-neutral-200 bg-neutral-50/50 p-4 dark:border-neutral-800 dark:bg-neutral-950/60">
                    <SafeMarkdown content={draftContent} />
                  </div>
                )}
              </div>

              {/* Export & Share bar */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={exportPdf} className="sc-btn-secondary py-1.5 text-xs">
                    <FileDown className="h-3.5 w-3.5" />
                    Export PDF
                  </button>
                  <button type="button" onClick={exportMarkdown} className="sc-btn-secondary py-1.5 text-xs">
                    <Download className="h-3.5 w-3.5" />
                    Export .md
                  </button>
                  <button type="button" onClick={exportTxt} className="sc-btn-secondary py-1.5 text-xs">
                    <Download className="h-3.5 w-3.5" />
                    Export .txt
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setQrOpen(true)} className="sc-btn-secondary py-1.5 text-xs">
                    <QrCode className="h-3.5 w-3.5" />
                    QR
                  </button>
                  <a
                    href={buildWhatsAppShareUrl(`*${draftTitle || 'Study Note'}*\n\n${truncateText(stripMarkdown(draftContent), 1200)}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sc-btn-secondary py-1.5 text-xs"
                  >
                    WhatsApp
                  </a>
                  <button type="button" onClick={shareNote} className="sc-btn-primary py-1.5 text-xs">
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <QrModal
        open={qrOpen}
        title={draftTitle || 'Study Note'}
        subtitle="Scan to copy this note text locally (truncated at 1800 chars if large)."
        payload={qrPayload}
        onClose={() => setQrOpen(false)}
      />
    </div>
  );
}
