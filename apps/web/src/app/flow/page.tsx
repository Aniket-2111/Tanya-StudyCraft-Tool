'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FlipHorizontal2,
  Grid2x2,
  Layers,
  Loader2,
  Redo2,
  RotateCw,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Trash2,
  Undo2,
  Upload,
  XCircle,
} from 'lucide-react';
import { createId, formatBytes, sanitizeFileName } from '@studycraft/shared';
import { hasPdfMagicBytes, validatePdfFile } from '@studycraft/validation';
import {
  DEFAULT_FLOW_FILTERS,
  DEFAULT_FLOW_LAYOUT,
  FLOW_FILTER_PRESETS,
  hasActiveFilters,
  imposeRasterImagesNUp,
  imposeVectorPagesNUp,
  inspectPdf,
  parsePageRange,
  resolveGridForNUp,
  resolvePaperPoints,
  type ArrangementMode,
  type FlowFilterSettings,
  type FlowLayoutConfig,
  type NUpOption,
  type OrientationMode,
  type PaperSizeId,
} from '@studycraft/pdf-engine';
import {
  canvasToBytes,
  loadPdfProxy,
  releaseCanvas,
  renderPdfPageToCanvas,
} from '@/lib/pdf-browser';
import { downloadBytes, readFileAsUint8Array } from '@/lib/client-files';
import { useStudyCraft } from '@/components/StudyCraftProvider';

type PdfDocProxy = Awaited<ReturnType<typeof loadPdfProxy>>;

interface SourceDoc {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
  proxy: PdfDocProxy;
}

interface FlowPageItem {
  id: string;
  sourceId: string;
  sourceName: string;
  pageIndex: number; // 0-based
  rotation: number; // 0 | 90 | 180 | 270
  selected: boolean;
  thumbUrl?: string;
}

const N_UP_CHOICES: NUpOption[] = [1, 2, 3, 4, 6, 8, 9, 12, 16];

export default function FlowStudioPage() {
  const { toast, preferences } = useStudyCraft();
  const [sources, setSources] = useState<SourceDoc[]>([]);
  const [pages, setPages] = useState<FlowPageItem[]>([]);
  const [undoStack, setUndoStack] = useState<FlowPageItem[][]>([]);
  const [redoStack, setRedoStack] = useState<FlowPageItem[][]>([]);
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [rangeInput, setRangeInput] = useState('');
  const [lastClickedIdx, setLastClickedIdx] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [filters, setFilters] = useState<FlowFilterSettings>({ ...DEFAULT_FLOW_FILTERS });
  const [filterScope, setFilterScope] = useState<'all' | 'selected' | 'current'>('all');
  const [layout, setLayout] = useState<FlowLayoutConfig>({ ...DEFAULT_FLOW_LAYOUT });
  const [includeStudentStamp, setIncludeStudentStamp] = useState(false);
  const [customStampText, setCustomStampText] = useState('');
  const [useCustomGrid, setUseCustomGrid] = useState(false);
  const [customRows, setCustomRows] = useState(2);
  const [customCols, setCustomCols] = useState(3);
  const [customW, setCustomW] = useState(210);
  const [customH, setCustomH] = useState(297);
  const [dpiScale, setDpiScale] = useState<number>(1.5); // 1.25=Standard, 1.5=High, 2.0=Print

  const [panel, setPanel] = useState<'pages' | 'filters' | 'layout'>('pages');
  const [previewMode, setPreviewMode] = useState<'side-by-side' | 'after' | 'before' | 'sheet'>('sheet');
  const [beforeUrl, setBeforeUrl] = useState('');
  const [afterUrl, setAfterUrl] = useState('');
  const [previewDarkDetected, setPreviewDarkDetected] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, stage: '' });
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFileName, setExportFileName] = useState('');
  const [lastExport, setLastExport] = useState<{ name: string; sheets: number } | null>(null);
  const cancelRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtersActive = hasActiveFilters(filters);
  const activeItem = pages.find((p) => p.id === activePageId) ?? pages[0] ?? null;
  const selectedPages = useMemo(() => pages.filter((p) => p.selected), [pages]);
  const unselectedCount = pages.length - selectedPages.length;

  const studentStampText = useMemo(() => {
    if (!includeStudentStamp) return undefined;
    const manual = customStampText.trim();
    if (manual) return manual;
    const profileLine = [preferences.displayName, preferences.defaultSubject, preferences.course]
      .filter(Boolean)
      .join(' · ');
    return profileLine || 'Student';
  }, [includeStudentStamp, customStampText, preferences]);

  const effectiveLayout = useMemo<FlowLayoutConfig>(
    () => ({
      ...layout,
      customGrid: useCustomGrid ? { rows: customRows, cols: customCols } : null,
      customPaperMm: layout.paperSize === 'custom' ? { width: customW, height: customH } : undefined,
      headerStamp: studentStampText,
    }),
    [layout, useCustomGrid, customRows, customCols, customW, customH, studentStampText]
  );

  const grid = useMemo(
    () =>
      resolveGridForNUp(
        effectiveLayout.nUp,
        effectiveLayout.orientation,
        effectiveLayout.customGrid ?? undefined,
        effectiveLayout.arrangement ?? 'grid'
      ),
    [effectiveLayout]
  );

  const sheetCount = Math.ceil(
    (selectedPages.length || pages.length) / Math.max(1, grid.rows * grid.cols)
  );

  // Add one or more PDF files locally
  const ingestFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const addedSources: SourceDoc[] = [];
    const addedPages: FlowPageItem[] = [];

    for (const file of files) {
      const check = validatePdfFile({ name: file.name, size: file.size, type: file.type });
      if (!check.valid) {
        toast(`${file.name}: ${check.error}`, 'error');
        continue;
      }
      try {
        const bytes = await readFileAsUint8Array(file);
        if (!hasPdfMagicBytes(bytes)) {
          toast(`${file.name}: Invalid PDF file header.`, 'error');
          continue;
        }
        const proxy = await loadPdfProxy(bytes);
        const srcId = createId('src');
        addedSources.push({ id: srcId, name: file.name, bytes, pageCount: proxy.numPages, proxy });

        for (let i = 0; i < proxy.numPages; i++) {
          addedPages.push({
            id: createId('fp'),
            sourceId: srcId,
            sourceName: file.name,
            pageIndex: i,
            rotation: 0,
            selected: true,
          });
        }
        toast(`Loaded ${file.name} (${proxy.numPages} pages, ${formatBytes(bytes.byteLength)})`, 'success');
      } catch (err) {
        toast(
          `Failed to load ${file.name}: ${err instanceof Error ? err.message : 'corrupted or encrypted PDF'}`,
          'error'
        );
      }
    }

    if (addedSources.length > 0) {
      setSources((prev) => [...prev, ...addedSources]);
      setPages((prev) => {
        const next = [...prev, ...addedPages];
        if (!activePageId && next.length > 0) setActivePageId(next[0].id);
        return next;
      });
    }
  };

  // Lazy-generate low-res thumbnails on demand (caps batch to avoid UI freeze)
  useEffect(() => {
    let cancelled = false;
    const missing = pages.filter((p) => !p.thumbUrl).slice(0, 24);
    if (missing.length === 0) return;

    (async () => {
      for (const item of missing) {
        if (cancelled) break;
        const src = sources.find((s) => s.id === item.sourceId);
        if (!src) continue;
        try {
          const rendered = await renderPdfPageToCanvas(src.proxy, item.pageIndex + 1, {
            scale: 0.5,
            rotationDelta: item.rotation,
          });
          releaseCanvas(rendered.canvas);
          if (!cancelled) {
            setPages((prev) =>
              prev.map((p) => (p.id === item.id ? { ...p, thumbUrl: rendered.dataUrl } : p))
            );
          }
        } catch {
          // Ignore individual thumbnail failure
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pages, sources]);

  // Live Before/After preview of the active page
  useEffect(() => {
    if (!activeItem) {
      setBeforeUrl('');
      setAfterUrl('');
      return;
    }
    const src = sources.find((s) => s.id === activeItem.sourceId);
    if (!src) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const raw = await renderPdfPageToCanvas(src.proxy, activeItem.pageIndex + 1, {
          scale: 0.75,
          rotationDelta: activeItem.rotation,
        });
        releaseCanvas(raw.canvas);
        if (cancelled) return;
        setBeforeUrl(raw.dataUrl);
        setPreviewDarkDetected(raw.isDarkSlide);

        if (filtersActive) {
          const filt = await renderPdfPageToCanvas(src.proxy, activeItem.pageIndex + 1, {
            scale: 0.75,
            rotationDelta: activeItem.rotation,
            filters,
          });
          releaseCanvas(filt.canvas);
          if (!cancelled) setAfterUrl(filt.dataUrl);
        } else {
          setAfterUrl(raw.dataUrl);
        }
      } catch {
        // Ignore preview cancellation
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeItem, sources, filters, filtersActive]);

  const handleSelectAll = (val: boolean) => {
    setPages((prev) => prev.map((p) => ({ ...p, selected: val })));
  };

  const handleInvertSelection = () => {
    setPages((prev) => prev.map((p) => ({ ...p, selected: !p.selected })));
  };

  const toggleSlideSelection = (slideId: string) => {
    const idx = pages.findIndex((p) => p.id === slideId);
    if (idx === -1) return;
    const willSelect = !pages[idx].selected;
    setPages((prev) =>
      prev.map((p) => (p.id === slideId ? { ...p, selected: willSelect } : p))
    );
    toast(
      willSelect ? `Selected slide #${idx + 1} (kept)` : `Deselected slide #${idx + 1} (will remove)`,
      'info'
    );
  };

  const handleSelectParity = (parity: 'odd' | 'even') => {
    setPages((prev) =>
      prev.map((p, idx) => ({
        ...p,
        selected: parity === 'odd' ? (idx + 1) % 2 === 1 : (idx + 1) % 2 === 0,
      }))
    );
  };

  const handleSelectRange = () => {
    if (!rangeInput.trim()) {
      toast('Enter slide numbers or ranges like 1-5, 10, 20-35.', 'error');
      return;
    }
    try {
      const indices = new Set(parsePageRange(rangeInput, pages.length));
      setPages((prev) => prev.map((p, idx) => ({ ...p, selected: indices.has(idx) })));
      toast(`Selected ${indices.size} slide(s).`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Invalid range.', 'error');
    }
  };

  const handleRemoveRange = () => {
    if (!rangeInput.trim()) {
      toast('Enter slide numbers or ranges to remove (e.g., 1-5, 12).', 'error');
      return;
    }
    try {
      const toRemove = new Set(parsePageRange(rangeInput, pages.length));
      const keep = pages.filter((_, idx) => !toRemove.has(idx));
      if (keep.length === 0) {
        toast('Keep at least one slide in the workspace.', 'error');
        return;
      }
      commitPages(() => keep);
      setRangeInput('');
      if (!keep.some((p) => p.id === activePageId)) setActivePageId(keep[0].id);
      toast(`Removed ${toRemove.size} slide(s). Use Undo to restore.`, 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Invalid range.', 'error');
    }
  };

  const commitPages = (updater: (prev: FlowPageItem[]) => FlowPageItem[]) => {
    setPages((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-14), prev]);
      setRedoStack([]);
      return next;
    });
  };

  const handleUndo = () => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      setRedoStack((r) => [...r, pages]);
      setPages(previous);
      return u.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setUndoStack((u) => [...u, pages]);
      setPages(next);
      return r.slice(0, -1);
    });
  };

  const handleRemoveUnselected = () => {
    if (unselectedCount === 0) {
      toast('Uncheck (deselect) the slides you want to remove first.', 'info');
      return;
    }
    const keep = pages.filter((p) => p.selected);
    if (keep.length === 0) {
      toast('Keep at least one slide checked in the workspace.', 'error');
      return;
    }
    const removedCount = pages.length - keep.length;
    commitPages(() => keep);
    setLastClickedIdx(null);
    if (!keep.some((p) => p.id === activePageId)) setActivePageId(keep[0].id);
    toast(`Removed ${removedCount} deselected slide(s) (original PDF untouched).`, 'info');
  };

  const handleRotateSelected = (delta: number) => {
    commitPages((prev) =>
      prev.map((p) =>
        p.selected
          ? { ...p, rotation: (p.rotation + delta + 360) % 360, thumbUrl: undefined }
          : p
      )
    );
  };

  const handleReverseOrder = () => {
    commitPages((prev) => [...prev].reverse());
    toast('Reversed page order', 'info');
  };

  const handleDropReorder = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) return;
    commitPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
    setDragIdx(null);
  };

  const handleMoveStep = (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= pages.length) return;
    commitPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const clearWorkspace = () => {
    setSources([]);
    setPages([]);
    setUndoStack([]);
    setRedoStack([]);
    setLastClickedIdx(null);
    setRangeInput('');
    setActivePageId(null);
    setBeforeUrl('');
    setAfterUrl('');
    setPreviewDarkDetected(false);
    setPanel('pages');
  };

  const buildDefaultExportName = () => {
    const base =
      sources.length === 1
        ? sources[0].name.replace(/\.pdf$/i, '')
        : `${preferences.displayName && preferences.displayName !== 'Student' ? `${preferences.displayName}-` : ''}studycraft-flow`;
    return sanitizeFileName(`${base}-${effectiveLayout.nUp}up`);
  };

  const openExportDialog = () => {
    const targets = selectedPages.length > 0 ? selectedPages : pages;
    if (targets.length === 0) {
      toast('Upload a PDF first.', 'error');
      return;
    }
    setExportFileName(buildDefaultExportName());
    setExportModalOpen(true);
  };

  const handleExport = async (requestedName?: string) => {
    const targets = selectedPages.length > 0 ? selectedPages : pages;
    if (targets.length === 0) {
      toast('Upload a PDF first.', 'error');
      return;
    }

    setExportModalOpen(false);
    cancelRef.current = false;
    setProcessing(true);

    try {
      const cleanedBase = sanitizeFileName(
        (requestedName ?? buildDefaultExportName()).replace(/\.pdf$/i, '').trim()
      );
      const outName = `${cleanedBase || 'studycraft-export'}.pdf`;

      if (!filtersActive) {
        setProgress({ current: 1, total: 2, stage: 'Composing vector-preserving PDF...' });
        const result = await imposeVectorPagesNUp(
          sources.map((s) => s.bytes),
          targets.map((item) => ({
            pdfBytes: sources.find((s) => s.id === item.sourceId)!.bytes,
            pageIndex: item.pageIndex,
            extraRotation: item.rotation,
          })),
          effectiveLayout
        );
        const verify = await inspectPdf(result.bytes);
        downloadBytes(result.bytes, outName, 'application/pdf');
        setLastExport({ name: outName, sheets: verify.pageCount });
        toast(`Downloaded "${outName}" (${verify.pageCount} sheet(s)). Keep editing or click Add PDF(s) / Clear!`, 'success');
      } else {
        const renderedImages: Array<{ bytes: Uint8Array; mimeType: 'image/jpeg' }> = [];
        for (let i = 0; i < targets.length; i++) {
          if (cancelRef.current) {
            toast('Export cancelled.', 'info');
            return;
          }
          const item = targets[i];
          const src = sources.find((s) => s.id === item.sourceId)!;
          const applyHere =
            filterScope === 'all' ||
            (filterScope === 'selected' && item.selected) ||
            (filterScope === 'current' && item.id === activeItem?.id);

          setProgress({
            current: i + 1,
            total: targets.length,
            stage: `Processing page ${i + 1} of ${targets.length}...`,
          });
          const res = await renderPdfPageToCanvas(src.proxy, item.pageIndex + 1, {
            scale: dpiScale,
            rotationDelta: item.rotation,
            filters: applyHere ? filters : undefined,
          });
          const jpgBytes = await canvasToBytes(res.canvas, 'image/jpeg', dpiScale >= 2 ? 0.94 : 0.88);
          releaseCanvas(res.canvas);
          renderedImages.push({ bytes: jpgBytes, mimeType: 'image/jpeg' });
        }

        setProgress({ current: targets.length, total: targets.length, stage: 'Packing & verifying sheets...' });
        const result = await imposeRasterImagesNUp(renderedImages, effectiveLayout);
        const verify = await inspectPdf(result.bytes);
        downloadBytes(result.bytes, outName, 'application/pdf');
        setLastExport({ name: outName, sheets: verify.pageCount });
        toast(`Downloaded "${outName}" (${verify.pageCount} sheet(s)). Keep editing or click Add PDF(s) / Clear!`, 'success');
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setProcessing(false);
      setProgress({ current: 0, total: 0, stage: '' });
    }
  };

  const firstSheetItems = (selectedPages.length > 0 ? selectedPages : pages).slice(0, grid.rows * grid.cols);

  return (
    <div className="mx-auto max-w-7xl space-y-5 overflow-x-hidden animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900/60 dark:text-neutral-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">100% On-Device • Zero Uploads</span>
          </span>
          <h1 className="mt-1.5 text-xl font-bold tracking-tight sm:text-3xl">FLOW Studio</h1>
          <p className="text-xs text-neutral-500 sm:text-sm">
            Turn dark lecture slides and multi-PDF notes into crisp, print-ready N-up sheets entirely in your browser.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 sm:shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) ingestFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <button type="button" onClick={() => fileInputRef.current?.click()} className="sc-btn-secondary flex-1 sm:flex-none">
            <Upload className="h-4 w-4" />
            Add PDF(s)
          </button>
          {pages.length > 0 && (
            <button type="button" onClick={clearWorkspace} className="sc-btn-secondary text-neutral-900 dark:text-neutral-400">
              Clear
            </button>
          )}
          <button type="button" disabled={processing || pages.length === 0} onClick={openExportDialog} className="sc-btn-primary w-full sm:w-auto">
            {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Export PDF ({sheetCount} {sheetCount === 1 ? 'sheet' : 'sheets'})
          </button>
        </div>
      </div>

      {/* Progress / Cancel Bar */}
      {processing && (
        <div className="sc-card flex flex-wrap items-center justify-between gap-3 border-neutral-300 bg-neutral-100/70 p-4 dark:border-neutral-700 dark:bg-neutral-900/30">
          <div className="flex-1 min-w-[200px]">
            <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-200">{progress.stage}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-900">
              <div
                className="h-full bg-neutral-950 transition-all"
                style={{ width: `${progress.total ? Math.round((progress.current / progress.total) * 100) : 25}%` }}
              />
            </div>
          </div>
          <button type="button" onClick={() => { cancelRef.current = true; }} className="sc-btn-danger py-1.5 text-xs">
            <XCircle className="h-4 w-4" /> Cancel
          </button>
        </div>
      )}

      {/* Rasterisation disclosure */}
      {filtersActive && (
        <div className="sc-card flex items-start gap-2.5 border-neutral-300 bg-neutral-100/70 px-4 py-3 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900/30 dark:text-neutral-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Rasterisation active:</strong> Pixel filters (invert, dark-slide cleanup, B&W, brightness, contrast, sharpness, background clear) render pages as high-DPI images before packing. Turn all filters off (&ldquo;Original (Vector)&rdquo;) to preserve selectable vector text.
          </p>
        </div>
      )}

      {/* Dropzone when empty */}
      {pages.length === 0 ? (
        <div className="space-y-4">
          {lastExport && (
            <div className="sc-card flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <span>
                <strong>Done!</strong> Downloaded{' '}
                <span className="font-mono font-semibold">{lastExport.name}</span> ({lastExport.sheets}{' '}
                {lastExport.sheets === 1 ? 'sheet' : 'sheets'}). Ready for your next PDF.
              </span>
              <button
                type="button"
                onClick={() => setLastExport(null)}
                className="text-neutral-500 underline hover:text-neutral-950 dark:hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}
          <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files) ingestFiles(e.dataTransfer.files);
          }}
          className={`sc-card flex min-h-[340px] flex-col items-center justify-center border-2 border-dashed p-10 text-center transition ${
            dragOver
              ? 'border-neutral-700 bg-neutral-100/70 dark:bg-neutral-900/30'
              : 'border-neutral-300 dark:border-neutral-700'
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400">
            <Layers className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold">Drop one or more PDFs here</h2>
          <p className="mt-1 max-w-md text-sm text-neutral-500">
            Merge multiple lecture decks, remove unwanted slides, convert dark backgrounds to white, and pack 1–16 slides per A4 sheet — locally on your device.
          </p>
          <button type="button" onClick={() => fileInputRef.current?.click()} className="sc-btn-primary mt-5">
            <Upload className="h-4 w-4" /> Select PDF Files
          </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:items-start">
          {/* LEFT: Page Thumbnails (full-width on portrait/narrow, tall left column on wide desktop) */}
          <div className="sc-card flex min-w-0 flex-col gap-3 p-4 xl:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">Page Thumbnails ({pages.length})</h2>
                <p className="text-[11px] text-neutral-500">
                  {selectedPages.length} kept · {unselectedCount} deselected · Uncheck slides to remove
                </p>
              </div>
              <button
                type="button"
                disabled={unselectedCount === 0}
                onClick={handleRemoveUnselected}
                className="sc-btn-danger shrink-0 py-1 px-2.5 text-[11px]"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove Deselected ({unselectedCount})
              </button>
            </div>
            <div className="grid max-h-[55vh] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 xl:max-h-[72vh] xl:grid-cols-2">
              {pages.map((item, idx) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropReorder(idx)}
                  onClick={() => setActivePageId(item.id)}
                  onDoubleClick={() => toggleSlideSelection(item.id)}
                  title="Click to preview · Double-click to select/deselect"
                  className={`cursor-pointer rounded-xl border p-1.5 transition ${
                    activeItem?.id === item.id
                      ? 'border-neutral-950 ring-2 ring-neutral-950/20 dark:border-white dark:ring-white/20'
                      : item.selected
                      ? 'border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900'
                      : 'border-dashed border-neutral-200 opacity-50 dark:border-neutral-800'
                  }`}
                >
                  <div className="flex aspect-[16/10] items-center justify-center overflow-hidden rounded bg-neutral-100 dark:bg-neutral-800">
                    {item.thumbUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.thumbUrl} alt={`Page ${item.pageIndex + 1}`} className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-[10px] text-neutral-400">{item.pageIndex + 1}</span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5 text-[11px]">
                    <label
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5 py-0.5"
                    >
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (e.shiftKey && lastClickedIdx !== null) {
                            const start = Math.min(lastClickedIdx, idx);
                            const end = Math.max(lastClickedIdx, idx);
                            const targetVal = !item.selected;
                            setPages((prev) =>
                              prev.map((p, i) =>
                                i >= start && i <= end ? { ...p, selected: targetVal } : p
                              )
                            );
                          } else {
                            setPages((prev) =>
                              prev.map((p) =>
                                p.id === item.id ? { ...p, selected: !p.selected } : p
                              )
                            );
                          }
                          setLastClickedIdx(idx);
                        }}
                        onChange={() => {}}
                        className="h-4 w-4 rounded accent-neutral-900"
                      />
                      <span className="font-mono text-neutral-500">#{idx + 1}</span>
                    </label>
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        aria-label={`Move slide ${idx + 1} earlier`}
                        disabled={idx === 0}
                        onClick={() => handleMoveStep(idx, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move slide ${idx + 1} later`}
                        disabled={idx === pages.length - 1}
                        onClick={() => handleMoveStep(idx, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Live Preview on TOP + Controls below (sticky on wide desktop) */}
          <div className="flex min-w-0 flex-col gap-4 xl:col-span-7 xl:sticky xl:top-16">
            {/* Controls Card (below Live Preview) */}
            <div className="sc-card order-2 flex min-w-0 flex-col gap-4 p-4">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800">
              {[
                { id: 'pages', label: 'Pages', icon: Layers },
                { id: 'filters', label: 'Filters', icon: SlidersHorizontal },
                { id: 'layout', label: 'Layout', icon: Grid2x2 },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      const next = t.id as 'pages' | 'filters' | 'layout';
                      setPanel(next);
                      if (next === 'layout') setPreviewMode('sheet');
                    }}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                      panel === t.id
                        ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-900 dark:text-neutral-400'
                        : 'text-neutral-500'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {t.label}
                  </button>
                );
              })}
            </div>

            {panel === 'pages' && (
              <div className="space-y-3">
                {/* Selection row */}
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-neutral-500">Quick Selection</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button type="button" onClick={() => handleSelectAll(true)} className="sc-btn-secondary px-2 py-1.5 text-xs">
                      <CheckSquare className="h-3.5 w-3.5" /> All
                    </button>
                    <button type="button" onClick={() => handleSelectAll(false)} className="sc-btn-secondary px-2 py-1.5 text-xs">
                      <Square className="h-3.5 w-3.5" /> None
                    </button>
                    <button type="button" onClick={handleInvertSelection} className="sc-btn-secondary px-2 py-1.5 text-xs">
                      <FlipHorizontal2 className="h-3.5 w-3.5" /> Invert
                    </button>
                    <button type="button" onClick={() => handleSelectParity('odd')} className="sc-btn-secondary px-2 py-1.5 text-xs">
                      Odd
                    </button>
                    <button type="button" onClick={() => handleSelectParity('even')} className="sc-btn-secondary px-2 py-1.5 text-xs">
                      Even
                    </button>
                    <button type="button" onClick={() => handleRotateSelected(90)} className="sc-btn-secondary px-2 py-1.5 text-xs">
                      <RotateCw className="h-3.5 w-3.5" /> +90°
                    </button>
                  </div>
                </div>

                {/* Multi-select / Multi-remove by range */}
                <div className="space-y-1.5 rounded-lg border border-neutral-200 p-2.5 dark:border-neutral-800">
                  <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
                    Multi-Select or Remove Slides by Range
                  </label>
                  <input
                    className="sc-input py-1.5 text-xs"
                    placeholder="e.g. 1-5, 10, 20-35"
                    value={rangeInput}
                    onChange={(e) => setRangeInput(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={handleSelectRange} className="sc-btn-secondary py-1.5 text-xs">
                      Select Range
                    </button>
                    <button type="button" onClick={handleRemoveRange} className="sc-btn-danger py-1.5 text-xs">
                      <Trash2 className="h-3.5 w-3.5" /> Remove Range
                    </button>
                  </div>
                </div>

                {/* Primary bulk actions */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={unselectedCount === 0}
                    onClick={handleRemoveUnselected}
                    className="sc-btn-danger col-span-2 py-2 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Deselected ({unselectedCount})
                  </button>
                  <button type="button" onClick={handleReverseOrder} className="sc-btn-secondary py-1.5 text-xs">
                    <ArrowLeftRight className="h-3.5 w-3.5" /> Reverse
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" title="Undo" disabled={undoStack.length === 0} onClick={handleUndo} className="sc-btn-secondary py-1.5 px-2 text-xs">
                      <Undo2 className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" title="Redo" disabled={redoStack.length === 0} onClick={handleRedo} className="sc-btn-secondary py-1.5 px-2 text-xs">
                      <Redo2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-neutral-500">
                  {selectedPages.length} of {pages.length} selected · Tip: Shift+click checkboxes for multi-select, or drag thumbnails to reorder.
                </p>

                <div className="space-y-1.5 text-xs">
                  <p className="font-semibold text-neutral-600 dark:text-neutral-300">Loaded Files ({sources.length})</p>
                  {sources.map((s) => (
                    <div key={s.id} className="flex items-center justify-between rounded-lg bg-neutral-50 px-2.5 py-1.5 dark:bg-neutral-800/60">
                      <span className="truncate font-medium">{s.name}</span>
                      <span className="ml-2 shrink-0 text-neutral-400">{s.pageCount} pg</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {panel === 'filters' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-1.5">
                  {FLOW_FILTER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setFilters({ ...preset.settings })}
                      className="rounded-xl border border-neutral-200 p-2 text-left transition hover:border-neutral-700 dark:border-neutral-700"
                    >
                      <p className="font-semibold">{preset.label}</p>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  {[
                    { key: 'invert', label: 'Invert Colors' },
                    { key: 'smartDarkSlide', label: 'Smart Dark-Slide' },
                    { key: 'whiteBackground', label: 'White Background' },
                    { key: 'grayscale', label: 'Grayscale' },
                    { key: 'blackAndWhite', label: 'Black & White' },
                  ].map((opt) => (
                    <label key={opt.key} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={Boolean(filters[opt.key as keyof FlowFilterSettings])}
                        onChange={(e) => setFilters((f) => ({ ...f, [opt.key]: e.target.checked }))}
                        className="rounded accent-neutral-900"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>

                {[
                  { key: 'brightness', label: 'Brightness', min: -100, max: 100 },
                  { key: 'contrast', label: 'Contrast', min: -100, max: 100 },
                  { key: 'exposure', label: 'Exposure', min: -100, max: 100 },
                  { key: 'sharpness', label: 'Sharpness', min: 0, max: 100 },
                  { key: 'backgroundClear', label: 'Background Clear', min: 0, max: 100 },
                  { key: 'bwThreshold', label: 'B&W Threshold', min: 40, max: 230 },
                ].map((sl) => (
                  <div key={sl.key}>
                    <div className="flex justify-between">
                      <span>{sl.label}</span>
                      <span className="font-mono text-neutral-500">
                        {String(filters[sl.key as keyof FlowFilterSettings])}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={sl.min}
                      max={sl.max}
                      value={Number(filters[sl.key as keyof FlowFilterSettings])}
                      onChange={(e) => setFilters((f) => ({ ...f, [sl.key]: Number(e.target.value) }))}
                      className="w-full accent-neutral-900"
                    />
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium">Apply Filter To</label>
                    <select
                      className="sc-input py-1.5 text-xs"
                      value={filterScope}
                      onChange={(e) => setFilterScope(e.target.value as 'all' | 'selected' | 'current')}
                    >
                      <option value="all">All Pages</option>
                      <option value="selected">Selected Pages</option>
                      <option value="current">Current Page Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium">Export Quality</label>
                    <select
                      className="sc-input py-1.5 text-xs"
                      value={dpiScale}
                      onChange={(e) => setDpiScale(Number(e.target.value))}
                    >
                      <option value={1.25}>Standard</option>
                      <option value={1.5}>High</option>
                      <option value={2.0}>Print Quality</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFilters({ ...DEFAULT_FLOW_FILTERS })}
                  className="sc-btn-secondary w-full py-1.5 text-xs"
                >
                  Reset Filters to Original
                </button>
              </div>
            )}

            {panel === 'layout' && (
              <div className="space-y-3 text-xs">
                <div>
                  <p className="mb-1.5 font-semibold">Pages per Sheet</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {N_UP_CHOICES.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setUseCustomGrid(false);
                          // Auto-pick best sheet orientation for 16:9 lecture slides so words stay large & never look shrunk
                          const recommendedOrientation: OrientationMode =
                            n === 2 || n === 3 || n === 6 || n === 8 ? 'portrait' : 'landscape';
                          setLayout((l) => ({
                            ...l,
                            nUp: n,
                            orientation: recommendedOrientation,
                          }));
                          setPreviewMode('sheet');
                        }}
                        className={`rounded-lg py-1.5 font-semibold transition ${
                          !useCustomGrid && layout.nUp === n
                            ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                            : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={useCustomGrid} onChange={(e) => setUseCustomGrid(e.target.checked)} />
                  Custom rows × columns ({grid.rows} × {grid.cols})
                </label>
                {useCustomGrid && (
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" min={1} max={8} className="sc-input py-1" value={customRows} onChange={(e) => setCustomRows(Number(e.target.value))} />
                    <input type="number" min={1} max={8} className="sc-input py-1" value={customCols} onChange={(e) => setCustomCols(Number(e.target.value))} />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <select className="sc-input py-1.5" value={layout.paperSize} onChange={(e) => setLayout((l) => ({ ...l, paperSize: e.target.value as PaperSizeId }))}>
                    <option value="a4">A4</option>
                    <option value="a3">A3</option>
                    <option value="letter">Letter</option>
                    <option value="legal">Legal</option>
                    <option value="custom">Custom (mm)</option>
                  </select>
                  <select className="sc-input py-1.5" value={layout.orientation} onChange={(e) => setLayout((l) => ({ ...l, orientation: e.target.value as OrientationMode }))}>
                    <option value="landscape">Landscape</option>
                    <option value="portrait">Portrait</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Arrangement</label>
                  <select
                    className="sc-input py-1.5"
                    value={layout.arrangement ?? 'grid'}
                    onChange={(e) => setLayout((l) => ({ ...l, arrangement: e.target.value as ArrangementMode }))}
                  >
                    <option value="grid">Grid</option>
                    <option value="horizontal">Horizontal Row</option>
                    <option value="vertical">Vertical Stack</option>
                  </select>
                </div>

                {layout.paperSize === 'custom' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" className="sc-input py-1" value={customW} onChange={(e) => setCustomW(Number(e.target.value))} placeholder="Width mm" />
                    <input type="number" className="sc-input py-1" value={customH} onChange={(e) => setCustomH(Number(e.target.value))} placeholder="Height mm" />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-neutral-500">Outer Margin (mm)</label>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      className="sc-input py-1"
                      value={layout.marginMm.top}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        const v = Number.isFinite(raw) ? Math.max(0, Math.min(40, raw)) : 0;
                        setLayout((l) => ({ ...l, marginMm: { top: v, right: v, bottom: v, left: v } }));
                        setPreviewMode('sheet');
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-neutral-500">Binding Gutter (mm)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      className="sc-input py-1"
                      value={layout.bindingGutterMm}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        const v = Number.isFinite(raw) ? Math.max(0, Math.min(30, raw)) : 0;
                        setLayout((l) => ({ ...l, bindingGutterMm: v }));
                        setPreviewMode('sheet');
                      }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={layout.drawBorder}
                      onChange={(e) => {
                        setLayout((l) => ({ ...l, drawBorder: e.target.checked }));
                        setPreviewMode('sheet');
                      }}
                      className="rounded accent-neutral-900"
                    />
                    Cell Borders
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={layout.showPageNumbers}
                      onChange={(e) => {
                        setLayout((l) => ({ ...l, showPageNumbers: e.target.checked }));
                        setPreviewMode('sheet');
                      }}
                      className="rounded accent-neutral-900"
                    />
                    Sheet Numbers
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeStudentStamp}
                      onChange={(e) => {
                        setIncludeStudentStamp(e.target.checked);
                        setPreviewMode('sheet');
                      }}
                      className="rounded accent-neutral-900"
                    />
                    Add My Name / Subject
                  </label>
                </div>
                {includeStudentStamp && (
                  <input
                    className="sc-input py-1.5 text-xs"
                    placeholder={[preferences.displayName, preferences.defaultSubject, preferences.course].filter(Boolean).join(' · ') || 'e.g., Tanya · Physics'}
                    value={customStampText}
                    onChange={(e) => {
                      setCustomStampText(e.target.value);
                      setPreviewMode('sheet');
                    }}
                  />
                )}
              </div>
            )}
            {/* End Controls Card — Live Preview card follows right below */}
          </div>

          {/* Live Preview Card (TOP of right column) */}
          <div className="order-1 space-y-4">
            <div className="sc-card space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Eye className="h-4 w-4 text-neutral-700" />
                  Live Preview
                  {previewDarkDetected && (
                    <span className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400">
                      Dark slide detected
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1 rounded-lg bg-neutral-100 p-0.5 text-[11px] dark:bg-neutral-800">
                  {(['side-by-side', 'after', 'before', 'sheet'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPreviewMode(m)}
                      className={`rounded-md px-2 py-1 font-medium capitalize ${previewMode === m ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-900 dark:text-neutral-400' : 'text-neutral-500'}`}
                    >
                      {m.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {previewMode === 'sheet' ? (
                <div className="rounded-xl bg-neutral-200/70 p-2.5 dark:bg-neutral-950">
                  {(() => {
                    const paperPt = resolvePaperPoints(
                      effectiveLayout.paperSize,
                      effectiveLayout.orientation,
                      effectiveLayout.customPaperMm
                    );
                    const paperWMm = paperPt.width / (72 / 25.4);
                    const paperHMm = paperPt.height / (72 / 25.4);
                    const topPct = Math.min(25, ((layout.marginMm.top + (studentStampText ? 5 : 0)) / paperHMm) * 100);
                    const bottomPct = Math.min(25, ((layout.marginMm.bottom + (layout.showPageNumbers ? 5 : 0)) / paperHMm) * 100);
                    const leftPct = Math.min(30, ((layout.marginMm.left + layout.bindingGutterMm) / paperWMm) * 100);
                    const rightPct = Math.min(25, (layout.marginMm.right / paperWMm) * 100);
                    const gutterPct = Math.min(20, (layout.bindingGutterMm / paperWMm) * 100);

                    return (
                      <div
                        className={`relative mx-auto w-full overflow-hidden rounded border border-neutral-300 bg-white ${
                          layout.orientation === 'landscape' ? 'max-w-full' : 'max-w-[560px]'
                        }`}
                        style={{ aspectRatio: `${paperWMm} / ${paperHMm}` }}
                      >
                        {/* Visual binding gutter strip */}
                        {layout.bindingGutterMm > 0 && (
                          <div
                            title={`Binding Gutter: ${layout.bindingGutterMm} mm`}
                            className="pointer-events-none absolute inset-y-0 left-0 border-r border-dashed border-neutral-400 bg-neutral-200/60"
                            style={{ width: `${gutterPct}%` }}
                          />
                        )}

                        {/* Optional student header stamp */}
                        {studentStampText && (
                          <p
                            className="pointer-events-none absolute truncate text-[9px] font-medium text-neutral-700"
                            style={{ top: '2%', left: `${leftPct}%`, right: `${rightPct}%` }}
                          >
                            {studentStampText}
                          </p>
                        )}

                        {/* Grid area obeying exact Outer Margin + Binding Gutter */}
                        <div
                          className="absolute grid gap-1.5"
                          style={{
                            top: `${topPct}%`,
                            bottom: `${bottomPct}%`,
                            left: `${leftPct}%`,
                            right: `${rightPct}%`,
                            gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
                            gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`,
                          }}
                        >
                          {firstSheetItems.map((it) => (
                            <div
                              key={it.id}
                              onClick={() => setActivePageId(it.id)}
                              onDoubleClick={() => toggleSlideSelection(it.id)}
                              title="Click to inspect · Double-click to deselect/re-select"
                              className={`flex cursor-pointer items-center justify-center overflow-hidden p-0 transition ${
                                !it.selected ? 'opacity-35' : ''
                              }`}
                            >
                              {it.thumbUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={it.thumbUrl}
                                  alt=""
                                  className={`max-h-full max-w-full object-contain ${
                                    layout.drawBorder
                                      ? activeItem?.id === it.id
                                        ? 'border-2 border-neutral-950'
                                        : 'border border-neutral-500'
                                      : ''
                                  }`}
                                />
                              ) : (
                                <span
                                  className={`flex h-full w-full items-center justify-center bg-neutral-50 text-[10px] text-neutral-400 ${
                                    layout.drawBorder ? 'border border-neutral-400' : ''
                                  }`}
                                >
                                  p.{it.pageIndex + 1}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Optional sheet page number */}
                        {layout.showPageNumbers && (
                          <p
                            className="pointer-events-none absolute inset-x-0 text-center text-[9px] font-medium text-neutral-700"
                            style={{ bottom: '2%' }}
                          >
                            Sheet 1 / {sheetCount}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                  <p className="mt-2 text-center text-[11px] text-neutral-500">
                    Sheet 1 Preview ({effectiveLayout.paperSize.toUpperCase()} {layout.orientation} · {grid.rows}×{grid.cols} · Margin {layout.marginMm.top}mm · Gutter {layout.bindingGutterMm}mm · {sheetCount} sheet{sheetCount === 1 ? '' : 's'}) · Double-click any slide to deselect
                  </p>
                </div>
              ) : (
                <div className={`grid gap-3 rounded-xl bg-neutral-200/70 p-4 dark:bg-neutral-950 ${previewMode === 'side-by-side' ? 'sm:grid-cols-2' : ''}`}>
                  {previewMode !== 'after' && (
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">Before</span>
                      {beforeUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={beforeUrl}
                          alt="Original preview"
                          onDoubleClick={() => activeItem && toggleSlideSelection(activeItem.id)}
                          title="Double-click to deselect/re-select this slide"
                          className={`max-h-64 cursor-pointer rounded border border-neutral-300 bg-white shadow-sm transition ${
                            activeItem && !activeItem.selected ? 'opacity-35' : ''
                          }`}
                        />
                      ) : (
                        <p className="py-12 text-xs text-neutral-400">Loading...</p>
                      )}
                    </div>
                  )}
                  {previewMode !== 'before' && (
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-900">After (Export)</span>
                      {afterUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={afterUrl}
                          alt="Filtered preview"
                          onDoubleClick={() => activeItem && toggleSlideSelection(activeItem.id)}
                          title="Double-click to deselect/re-select this slide"
                          className={`max-h-64 cursor-pointer rounded border border-neutral-300 bg-white shadow-sm transition ${
                            activeItem && !activeItem.selected ? 'opacity-35' : ''
                          }`}
                        />
                      ) : (
                        <p className="py-12 text-xs text-neutral-400">Loading...</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Ask file name before exporting PDF */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleExport(exportFileName);
            }}
            className="sc-card max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto p-5 sm:p-6"
          >
            <div>
              <h2 className="text-base font-bold">Export PDF — File Name</h2>
              <p className="mt-1 text-xs text-neutral-500">
                Choose a name for your PDF ({sheetCount} {sheetCount === 1 ? 'sheet' : 'sheets'}).
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                File Name
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  autoFocus
                  className="sc-input"
                  value={exportFileName}
                  onChange={(e) => setExportFileName(e.target.value)}
                  placeholder="e.g., Physics-Lecture-07-4up"
                />
                <span className="shrink-0 text-xs font-mono text-neutral-500">.pdf</span>
              </div>
              <p className="mt-1.5 text-[11px] text-neutral-500">
                Saves as:{' '}
                <span className="font-mono font-medium text-neutral-900 dark:text-neutral-200">
                  {sanitizeFileName(exportFileName.replace(/\.pdf$/i, '').trim() || 'studycraft-export')}.pdf
                </span>
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="sc-btn-secondary py-1.5 text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="sc-btn-primary py-1.5 text-xs">
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
