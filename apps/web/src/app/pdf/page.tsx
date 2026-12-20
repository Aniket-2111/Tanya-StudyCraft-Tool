'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  FileImage,
  FileText,
  Merge,
  Minimize2,
  NotebookPen,
  RotateCw,
  Scissors,
  Search,
  Sparkles,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  createId,
  formatBytes,
  nowIso,
  sanitizeFileName,
  type PdfDocumentMeta,
} from '@studycraft/shared';
import { hasPdfMagicBytes, validatePdfFile } from '@studycraft/validation';
import {
  extractPdfPages,
  imagesToPdf,
  inspectPdf,
  mergePdfs,
  optimizePdfLocally,
  parsePageRange,
  removePdfPages,
  reorderPdfPages,
  rotatePdfPages,
  splitPdfIntoSinglePages,
  type ImageToPdfInput,
} from '@studycraft/pdf-engine';
import { useStudyCraft } from '@/components/StudyCraftProvider';
import { downloadBytes, readFileAsUint8Array } from '@/lib/client-files';

type PdfJsModule = typeof import('pdfjs-dist');
type PdfDocProxy = Awaited<ReturnType<PdfJsModule['getDocument']>['promise']>;

export default function PdfStudioPage() {
  const { db, dataVersion, bumpDataVersion, toast, t } = useStudyCraft();
  const [docs, setDocs] = useState<PdfDocumentMeta[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeBytes, setActiveBytes] = useState<Uint8Array | null>(null);
  const [pdfProxy, setPdfProxy] = useState<PdfDocProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [zoom, setZoom] = useState(1.15);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const [pageText, setPageText] = useState('');
  const [hasEmbeddedText, setHasEmbeddedText] = useState<boolean | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchMatches, setSearchMatches] = useState<number[]>([]);
  const [noteInput, setNoteInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');

  const [rangeSpec, setRangeSpec] = useState('1');
  const [mergeSelection, setMergeSelection] = useState<string[]>([]);
  const [busyTool, setBusyTool] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uploadRef = useRef<HTMLInputElement | null>(null);
  const imgUploadRef = useRef<HTMLInputElement | null>(null);

  const activeDoc = docs.find((d) => d.id === activeId) ?? null;

  useEffect(() => {
    (async () => {
      const list = await db.getAll('pdfMeta');
      const sorted = list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      setDocs(sorted);
      if (!activeId && sorted.length > 0) {
        setActiveId(sorted[0].id);
      }
    })();
  }, [db, dataVersion, activeId]);

  const loadPdfDocument = useCallback(
    async (docId: string) => {
      setLoadingPdf(true);
      setPdfError('');
      setPdfProxy(null);
      setActiveBytes(null);
      setPageText('');
      setSearchMatches([]);
      try {
        const blob = await db.getBlob(docId);
        if (!blob) {
          setPdfError('PDF file data is missing from local storage. Re-import the file.');
          return;
        }
        setActiveBytes(blob.bytes);
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        const loadingTask = pdfjs.getDocument({ data: blob.bytes.slice() });
        const proxy = await loadingTask.promise;
        setPdfProxy(proxy);
        const meta = await db.getById('pdfMeta', docId);
        const initialPage = Math.min(Math.max(1, meta?.lastReadPage ?? 1), proxy.numPages);
        setPageNum(initialPage);
        setRangeSpec(`1-${Math.min(2, proxy.numPages)}`);
      } catch (err) {
        setPdfError(
          err instanceof Error
            ? `Could not open PDF: ${err.message}`
            : 'Could not open this PDF file.'
        );
      } finally {
        setLoadingPdf(false);
      }
    },
    [db]
  );

  useEffect(() => {
    if (activeId) {
      loadPdfDocument(activeId);
    }
  }, [activeId, loadPdfDocument]);

  // Render active page to canvas + extract embedded text
  useEffect(() => {
    if (!pdfProxy || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    (async () => {
      try {
        const page = await pdfProxy.getPage(pageNum);
        const viewport = page.getViewport({ scale: zoom });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;

        const textContent = await page.getTextContent();
        if (cancelled) return;
        const extracted = textContent.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .trim();
        setPageText(extracted);
        setHasEmbeddedText(extracted.length > 0);

        if (activeId) {
          const existing = await db.getById('pdfMeta', activeId);
          if (existing && existing.lastReadPage !== pageNum) {
            await db.put('pdfMeta', { ...existing, lastReadPage: pageNum, updatedAt: nowIso() });
          }
        }
      } catch {
        // Render cancellations happen during fast page flips; ignore
      }
    })();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // Ignore
      }
    };
  }, [pdfProxy, pageNum, zoom, activeId, db]);

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const check = validatePdfFile({ name: file.name, size: file.size, type: file.type });
      if (!check.valid) {
        toast(check.error ?? 'Invalid PDF file.', 'error');
        return;
      }
      const bytes = await readFileAsUint8Array(file);
      if (!hasPdfMagicBytes(bytes)) {
        toast('File header does not look like a valid PDF (%PDF-).', 'error');
        return;
      }
      const info = await inspectPdf(bytes);
      const id = createId('pdf');
      const meta: PdfDocumentMeta = {
        id,
        title: file.name.replace(/\.pdf$/i, ''),
        fileName: file.name,
        fileSize: bytes.byteLength,
        pageCount: info.pageCount,
        tags: [],
        bookmarks: [],
        highlights: [],
        pageNotes: [],
        lastReadPage: 1,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      await db.putBlob(id, bytes, 'application/pdf');
      await db.put('pdfMeta', meta);
      setActiveId(id);
      bumpDataVersion();
      toast(`Imported "${meta.title}" (${info.pageCount} pages) locally`, 'success');
    } catch {
      toast('Could not import PDF (it may be encrypted or corrupted).', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleImagesToPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setBusyTool(true);
    try {
      const inputs: ImageToPdfInput[] = [];
      for (const f of files) {
        if (!['image/png', 'image/jpeg', 'image/jpg'].includes(f.type)) {
          toast(`Skipped unsupported image type: ${f.name}`, 'info');
          continue;
        }
        inputs.push({
          bytes: await readFileAsUint8Array(f),
          mimeType: f.type as ImageToPdfInput['mimeType'],
          name: f.name,
        });
      }
      const pdfBytes = await imagesToPdf(inputs);
      const info = await inspectPdf(pdfBytes);
      const id = createId('pdf');
      const meta: PdfDocumentMeta = {
        id,
        title: `Images-to-PDF-${new Date().toLocaleDateString().replace(/\//g, '-')}`,
        fileName: `images-${Date.now()}.pdf`,
        fileSize: pdfBytes.byteLength,
        pageCount: info.pageCount,
        tags: ['images-to-pdf'],
        bookmarks: [],
        highlights: [],
        pageNotes: [],
        lastReadPage: 1,
        hasEmbeddedText: false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      await db.putBlob(id, pdfBytes, 'application/pdf');
      await db.put('pdfMeta', meta);
      setActiveId(id);
      bumpDataVersion();
      toast(`Created PDF from ${inputs.length} image(s)`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Images to PDF failed.', 'error');
    } finally {
      setBusyTool(false);
      e.target.value = '';
    }
  };

  const replaceActivePdfBytes = async (newBytes: Uint8Array, msg: string) => {
    if (!activeDoc) return;
    const info = await inspectPdf(newBytes);
    await db.putBlob(activeDoc.id, newBytes, 'application/pdf');
    await db.put('pdfMeta', {
      ...activeDoc,
      fileSize: newBytes.byteLength,
      pageCount: info.pageCount,
      lastReadPage: Math.min(pageNum, info.pageCount),
      updatedAt: nowIso(),
    });
    bumpDataVersion();
    await loadPdfDocument(activeDoc.id);
    toast(msg, 'success');
  };

  const deleteDoc = async (id: string) => {
    await db.delete('pdfMeta', id);
    await db.deleteBlob(id);
    if (activeId === id) {
      setActiveId(null);
      setPdfProxy(null);
      setActiveBytes(null);
    }
    bumpDataVersion();
    toast('PDF removed from local storage', 'info');
  };

  const toggleBookmark = async () => {
    if (!activeDoc) return;
    const exists = activeDoc.bookmarks.includes(pageNum);
    const bookmarks = exists
      ? activeDoc.bookmarks.filter((p) => p !== pageNum)
      : [...activeDoc.bookmarks, pageNum].sort((a, b) => a - b);
    await db.put('pdfMeta', { ...activeDoc, bookmarks, updatedAt: nowIso() });
    bumpDataVersion();
  };

  const addPageNote = async () => {
    if (!activeDoc || !noteInput.trim()) return;
    const updated: PdfDocumentMeta = {
      ...activeDoc,
      pageNotes: [
        ...activeDoc.pageNotes,
        {
          id: createId('pn'),
          page: pageNum,
          text: noteInput.trim(),
          createdAt: nowIso(),
          updatedAt: nowIso(),
        },
      ],
      updatedAt: nowIso(),
    };
    await db.put('pdfMeta', updated);
    setNoteInput('');
    bumpDataVersion();
    toast(`Saved note on page ${pageNum}`, 'success');
  };

  const addHighlight = async () => {
    if (!activeDoc || !highlightInput.trim()) return;
    const updated: PdfDocumentMeta = {
      ...activeDoc,
      highlights: [
        ...activeDoc.highlights,
        {
          id: createId('hl'),
          page: pageNum,
          color: '#FEF08A',
          quote: highlightInput.trim(),
          createdAt: nowIso(),
        },
      ],
      updatedAt: nowIso(),
    };
    await db.put('pdfMeta', updated);
    setHighlightInput('');
    bumpDataVersion();
    toast(`Highlight added on page ${pageNum}`, 'success');
  };

  const runSearch = async () => {
    if (!pdfProxy || !searchTerm.trim()) return;
    const needle = searchTerm.trim().toLowerCase();
    const hits: number[] = [];
    for (let p = 1; p <= pdfProxy.numPages; p++) {
      const page = await pdfProxy.getPage(p);
      const tc = await page.getTextContent();
      const txt = tc.items.map((it) => ('str' in it ? it.str : '')).join(' ').toLowerCase();
      if (txt.includes(needle)) hits.push(p);
    }
    setSearchMatches(hits);
    if (hits.length > 0) setPageNum(hits[0]);
    toast(
      hits.length > 0
        ? `Found "${searchTerm}" on ${hits.length} page(s)`
        : 'No text matches found (scanned PDFs require OCR).',
      hits.length > 0 ? 'success' : 'info'
    );
  };

  const handleRotate = async () => {
    if (!activeBytes) return;
    setBusyTool(true);
    try {
      const out = await rotatePdfPages(activeBytes, 90, [pageNum - 1]);
      await replaceActivePdfBytes(out, `Rotated page ${pageNum} by 90°`);
    } finally {
      setBusyTool(false);
    }
  };

  const handleRemovePage = async () => {
    if (!activeBytes || !activeDoc) return;
    if (activeDoc.pageCount <= 1) {
      toast('Cannot remove the only page in a PDF.', 'error');
      return;
    }
    setBusyTool(true);
    try {
      const out = await removePdfPages(activeBytes, [pageNum - 1]);
      await replaceActivePdfBytes(out, `Removed page ${pageNum}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to remove page', 'error');
    } finally {
      setBusyTool(false);
    }
  };

  const handleMovePage = async (dir: -1 | 1) => {
    if (!activeBytes || !activeDoc) return;
    const from = pageNum - 1;
    const to = from + dir;
    if (to < 0 || to >= activeDoc.pageCount) return;
    const order = Array.from({ length: activeDoc.pageCount }, (_, i) => i);
    [order[from], order[to]] = [order[to], order[from]];
    setBusyTool(true);
    try {
      const out = await reorderPdfPages(activeBytes, order);
      setPageNum(to + 1);
      await replaceActivePdfBytes(out, `Moved page to position ${to + 1}`);
    } finally {
      setBusyTool(false);
    }
  };

  const handleExtractRange = async () => {
    if (!activeBytes || !activeDoc) return;
    setBusyTool(true);
    try {
      const indices = parsePageRange(rangeSpec, activeDoc.pageCount);
      const out = await extractPdfPages(activeBytes, indices);
      downloadBytes(out, `${sanitizeFileName(activeDoc.title)}-extracted.pdf`, 'application/pdf');
      toast(`Extracted ${indices.length} page(s)`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Invalid page range', 'error');
    } finally {
      setBusyTool(false);
    }
  };

  const handleSplitAll = async () => {
    if (!activeBytes || !activeDoc) return;
    if (activeDoc.pageCount > 15) {
      toast('For browser stability, split PDFs with 15 pages or fewer (or use Extract).', 'info');
      return;
    }
    setBusyTool(true);
    try {
      const parts = await splitPdfIntoSinglePages(activeBytes);
      parts.forEach((p, i) =>
        downloadBytes(p, `${sanitizeFileName(activeDoc.title)}-p${i + 1}.pdf`, 'application/pdf')
      );
      toast(`Split into ${parts.length} downloadable pages`, 'success');
    } finally {
      setBusyTool(false);
    }
  };

  const handleOptimize = async () => {
    if (!activeBytes || !activeDoc) return;
    setBusyTool(true);
    try {
      const res = await optimizePdfLocally(activeBytes);
      downloadBytes(res.output, `${sanitizeFileName(activeDoc.title)}-optimized.pdf`, 'application/pdf');
      toast(
        `Saved ${formatBytes(res.originalSize)} → ${formatBytes(res.newSize)} (${res.savedPercent}% change). Note: raster images are not re-encoded locally.`,
        'info'
      );
    } finally {
      setBusyTool(false);
    }
  };

  const handleMergeSelected = async () => {
    if (mergeSelection.length < 2) {
      toast('Check at least 2 PDFs in the library list to merge.', 'error');
      return;
    }
    setBusyTool(true);
    try {
      const blobs: Uint8Array[] = [];
      for (const id of mergeSelection) {
        const b = await db.getBlob(id);
        if (b) blobs.push(b.bytes);
      }
      const merged = await mergePdfs(blobs);
      const info = await inspectPdf(merged);
      const id = createId('pdf');
      const meta: PdfDocumentMeta = {
        id,
        title: `Merged-PDF-${new Date().toLocaleDateString().replace(/\//g, '-')}`,
        fileName: `merged-${Date.now()}.pdf`,
        fileSize: merged.byteLength,
        pageCount: info.pageCount,
        tags: ['merged'],
        bookmarks: [],
        highlights: [],
        pageNotes: [],
        lastReadPage: 1,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      await db.putBlob(id, merged, 'application/pdf');
      await db.put('pdfMeta', meta);
      setMergeSelection([]);
      setActiveId(id);
      bumpDataVersion();
      toast(`Merged ${blobs.length} PDFs (${info.pageCount} pages)`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Merge failed', 'error');
    } finally {
      setBusyTool(false);
    }
  };

  const sendTextToNotes = async () => {
    if (!pageText.trim() || !activeDoc) {
      toast('No embedded text detected on this page.', 'info');
      return;
    }
    await db.put('notes', {
      id: createId('note'),
      title: `${activeDoc.title} — Page ${pageNum}`,
      content: pageText,
      folder: 'PDF Extracts',
      tags: ['pdf-extract'],
      isFavorite: false,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    bumpDataVersion();
    toast('Page text copied to a new Note!', 'success');
  };

  const isBookmarked = activeDoc?.bookmarks.includes(pageNum) ?? false;

  return (
    <div className="mx-auto max-w-7xl space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.nav.pdf}</h1>
          <p className="text-sm text-neutral-500">
            100% browser-side PDF reading, annotation, merging, splitting, rotating, and images-to-PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={uploadRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={handleUploadPdf} />
          <input ref={imgUploadRef} type="file" accept="image/png,image/jpeg" multiple className="hidden" onChange={handleImagesToPdf} />
          <button type="button" onClick={() => imgUploadRef.current?.click()} disabled={busyTool} className="sc-btn-secondary">
            <FileImage className="h-4 w-4" />
            Images to PDF
          </button>
          <button type="button" onClick={() => uploadRef.current?.click()} className="sc-btn-primary">
            <Upload className="h-4 w-4" />
            Import PDF
          </button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        {/* Library */}
        <div className="sc-card flex min-w-0 flex-col gap-3 p-4 xl:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Local Library ({docs.length})</h2>
            {mergeSelection.length >= 2 && (
              <button type="button" onClick={handleMergeSelected} disabled={busyTool} className="sc-btn-primary py-1 px-2.5 text-[11px]">
                <Merge className="h-3.5 w-3.5" />
                Merge ({mergeSelection.length})
              </button>
            )}
          </div>
          <p className="text-[11px] text-neutral-500">Check 2+ PDFs below to merge them locally.</p>

          <div className="max-h-[480px] space-y-2 overflow-y-auto">
            {docs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-200 p-5 text-center text-xs text-neutral-500 dark:border-neutral-700">
                <FileText className="mx-auto mb-2 h-6 w-6 text-neutral-400" />
                Import a PDF or convert images to get started.
              </div>
            ) : (
              docs.map((d) => {
                const checked = mergeSelection.includes(d.id);
                return (
                  <div
                    key={d.id}
                    className={`rounded-xl border p-2.5 transition ${
                      activeId === d.id
                        ? 'border-neutral-700 bg-neutral-100/70 dark:bg-neutral-900/30'
                        : 'border-neutral-200 dark:border-neutral-800'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        aria-label={`Select ${d.title} to merge`}
                        checked={checked}
                        onChange={() =>
                          setMergeSelection((prev) =>
                            checked ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                          )
                        }
                        className="mt-1 rounded accent-neutral-900"
                      />
                      <button
                        type="button"
                        onClick={() => setActiveId(d.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-semibold">{d.title}</p>
                        <p className="text-[10px] text-neutral-500">
                          {d.pageCount} pg · {formatBytes(d.fileSize)}
                        </p>
                      </button>
                      <button type="button" onClick={() => deleteDoc(d.id)} className="text-neutral-400 hover:text-neutral-700">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Viewer */}
        <div className="sc-card flex min-w-0 flex-col gap-3 p-3 sm:p-4 xl:col-span-6">
          {!activeDoc ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center text-center text-neutral-500">
              <FileText className="mb-3 h-10 w-10 text-neutral-300" />
              <p className="text-sm font-medium">Select or import a PDF to begin studying</p>
              <p className="mt-1 max-w-sm text-xs text-neutral-400">
                Files stay strictly on your device inside IndexedDB. Nothing is uploaded to a server.
              </p>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-100 p-2 dark:bg-neutral-800/80">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={pageNum <= 1}
                    onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                    className="rounded-lg p-1.5 hover:bg-white disabled:opacity-40 dark:hover:bg-neutral-700"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 text-xs font-semibold">
                    Page {pageNum} / {activeDoc.pageCount}
                  </span>
                  <button
                    type="button"
                    disabled={pageNum >= activeDoc.pageCount}
                    onClick={() => setPageNum((p) => Math.min(activeDoc.pageCount, p + 1))}
                    className="rounded-lg p-1.5 hover:bg-white disabled:opacity-40 dark:hover:bg-neutral-700"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))} className="rounded-lg p-1.5 hover:bg-white dark:hover:bg-neutral-700">
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="text-xs font-medium">{Math.round(zoom * 100)}%</span>
                  <button type="button" onClick={() => setZoom((z) => Math.min(2.2, z + 0.15))} className="rounded-lg p-1.5 hover:bg-white dark:hover:bg-neutral-700">
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={toggleBookmark} title="Bookmark page" className="rounded-lg p-1.5 hover:bg-white dark:hover:bg-neutral-700">
                    {isBookmarked ? <BookmarkCheck className="h-4 w-4 text-neutral-700" /> : <Bookmark className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    title="Download current PDF"
                    onClick={() => activeBytes && downloadBytes(activeBytes, activeDoc.fileName, 'application/pdf')}
                    className="rounded-lg p-1.5 hover:bg-white dark:hover:bg-neutral-700"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Text search bar */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-neutral-400" />
                  <input
                    className="sc-input py-1.5 pl-8 text-xs"
                    placeholder="Search embedded text in PDF..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && runSearch()}
                  />
                </div>
                <button type="button" onClick={runSearch} className="sc-btn-secondary py-1.5 text-xs">
                  Find
                </button>
              </div>
              {searchMatches.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-neutral-500">Matches:</span>
                  {searchMatches.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPageNum(p)}
                      className={`rounded px-2 py-0.5 font-medium ${
                        p === pageNum ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950' : 'bg-neutral-100 dark:bg-neutral-800'
                      }`}
                    >
                      p.{p}
                    </button>
                  ))}
                </div>
              )}

              {/* Canvas area */}
              <div className="flex max-h-[540px] min-h-[340px] items-start justify-center overflow-auto rounded-xl border border-neutral-200 bg-neutral-200/70 p-4 dark:border-neutral-800 dark:bg-neutral-950">
                {loadingPdf ? (
                  <p className="py-20 text-sm text-neutral-500">Rendering PDF locally...</p>
                ) : pdfError ? (
                  <p className="max-w-sm py-16 text-center text-sm text-neutral-900">{pdfError}</p>
                ) : (
                  <canvas ref={canvasRef} className="max-w-full rounded shadow-none" />
                )}
              </div>

              {hasEmbeddedText === false && (
                <p className="rounded-xl bg-neutral-100 px-3 py-2 text-[11px] text-neutral-900 dark:bg-neutral-900/40 dark:text-neutral-400">
                  No embedded text detected on this page. Scanned/image-only PDFs are not searchable because OCR is not built into the offline browser viewer.
                </p>
              )}
            </>
          )}
        </div>

        {/* Page tools & annotations */}
        <div className="sc-card flex min-w-0 flex-col gap-4 p-4 xl:col-span-3">
          {!activeDoc ? (
            <p className="text-xs text-neutral-500">Open a PDF to use page editor tools, bookmarks, highlights, and notes.</p>
          ) : (
            <>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Page Editor (pdf-lib)</h3>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button type="button" disabled={busyTool} onClick={handleRotate} className="sc-btn-secondary py-1.5 text-[11px]">
                    <RotateCw className="h-3.5 w-3.5" /> Rotate
                  </button>
                  <button type="button" disabled={busyTool} onClick={handleRemovePage} className="sc-btn-secondary py-1.5 text-[11px] text-neutral-700">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                  <button type="button" disabled={busyTool || pageNum <= 1} onClick={() => handleMovePage(-1)} className="sc-btn-secondary py-1.5 text-[11px]">
                    <ArrowLeft className="h-3.5 w-3.5" /> Move Left
                  </button>
                  <button type="button" disabled={busyTool || pageNum >= activeDoc.pageCount} onClick={() => handleMovePage(1)} className="sc-btn-secondary py-1.5 text-[11px]">
                    <ArrowRight className="h-3.5 w-3.5" /> Move Right
                  </button>
                </div>

                <div className="mt-3 space-y-1.5">
                  <label className="text-[11px] text-neutral-500">Extract range (e.g., 1-2, 4)</label>
                  <div className="flex gap-1.5">
                    <input className="sc-input py-1 text-xs" value={rangeSpec} onChange={(e) => setRangeSpec(e.target.value)} />
                    <button type="button" disabled={busyTool} onClick={handleExtractRange} className="sc-btn-secondary py-1 px-2.5 text-xs">
                      Extract
                    </button>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button type="button" disabled={busyTool} onClick={handleSplitAll} className="sc-btn-secondary py-1.5 text-[11px]">
                    <Scissors className="h-3.5 w-3.5" /> Split
                  </button>
                  <button type="button" disabled={busyTool} onClick={handleOptimize} className="sc-btn-secondary py-1.5 text-[11px]">
                    <Minimize2 className="h-3.5 w-3.5" /> Optimize
                  </button>
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-3 dark:border-neutral-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Text Actions</h3>
                <div className="mt-2 flex flex-col gap-1.5">
                  <button type="button" onClick={sendTextToNotes} className="sc-btn-secondary py-1.5 text-xs">
                    <NotebookPen className="h-3.5 w-3.5" /> Save Page Text to Notes
                  </button>
                  <Link href="/tutor" className="sc-btn-secondary py-1.5 text-xs">
                    <Sparkles className="h-3.5 w-3.5" /> Open Optional AI Tutor
                  </Link>
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-3 dark:border-neutral-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Bookmarks ({activeDoc.bookmarks.length})
                </h3>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {activeDoc.bookmarks.length === 0 ? (
                    <span className="text-[11px] text-neutral-400">None yet</span>
                  ) : (
                    activeDoc.bookmarks.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPageNum(p)}
                        className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400"
                      >
                        p.{p}
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-3 dark:border-neutral-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Highlights (Page {pageNum})</h3>
                <div className="mt-1.5 flex gap-1.5">
                  <input className="sc-input py-1 text-xs" placeholder="Quote to highlight..." value={highlightInput} onChange={(e) => setHighlightInput(e.target.value)} />
                  <button type="button" onClick={addHighlight} className="sc-btn-secondary py-1 px-2 text-xs">Add</button>
                </div>
                <div className="mt-2 max-h-24 space-y-1 overflow-y-auto">
                  {activeDoc.highlights
                    .filter((h) => h.page === pageNum)
                    .map((h) => (
                      <p key={h.id} className="rounded bg-neutral-100/80 px-2 py-1 text-[11px] text-neutral-900 dark:bg-neutral-900/40 dark:text-neutral-200">
                        “{h.quote}”
                      </p>
                    ))}
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-3 dark:border-neutral-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Page Notes (Page {pageNum})</h3>
                <div className="mt-1.5 flex gap-1.5">
                  <input className="sc-input py-1 text-xs" placeholder="Add study note..." value={noteInput} onChange={(e) => setNoteInput(e.target.value)} />
                  <button type="button" onClick={addPageNote} className="sc-btn-secondary py-1 px-2 text-xs">Save</button>
                </div>
                <div className="mt-2 max-h-24 space-y-1 overflow-y-auto">
                  {activeDoc.pageNotes
                    .filter((n) => n.page === pageNum)
                    .map((n) => (
                      <p key={n.id} className="rounded bg-neutral-100 px-2 py-1 text-[11px] dark:bg-neutral-800">
                        {n.text}
                      </p>
                    ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
