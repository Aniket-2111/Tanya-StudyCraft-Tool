'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { formatBytes, formatDuration } from '@studycraft/shared';
import { hasPdfMagicBytes, validatePdfFile } from '@studycraft/validation';
import {
  DEFAULT_FLOW_FILTERS,
  addPageNumbersToPdf,
  addPdfMargins,
  cropPdfPages,
  extractPdfPages,
  imagesToPdf,
  imposeRasterImagesNUp,
  insertBlankPages,
  inspectPdf,
  mergePdfs,
  optimizePdfLocally,
  parsePageRange,
  removePdfPages,
  reorderPdfPages,
  rotatePdfPages,
  splitPdfIntoSinglePages,
  type BlankPagePlacement,
  type ImageToPdfInput,
  type PageNumberPosition,
} from '@studycraft/pdf-engine';
import {
  canvasToBytes,
  loadPdfProxy,
  releaseCanvas,
  renderPdfPageToCanvas,
} from '@/lib/pdf-browser';
import { downloadBytes, readFileAsUint8Array } from '@/lib/client-files';
import type { PdfToolMeta } from '@/lib/pdf-tools-catalog';
import { useStudyCraft } from './StudyCraftProvider';

export function PdfToolRunner({ tool }: { tool: PdfToolMeta }) {
  const { toast } = useStudyCraft();
  const [files, setFiles] = useState<Array<{ name: string; bytes: Uint8Array; pages?: number }>>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [resultNote, setResultNote] = useState('');
  const [previewImages, setPreviewImages] = useState<Array<{ name: string; url: string; bytes: Uint8Array; mime: string }>>([]);

  // Tool-specific controls
  const [rangeSpec, setRangeSpec] = useState('1');
  const [orderSpec, setOrderSpec] = useState('');
  const [rotationDeg, setRotationDeg] = useState<90 | 180 | 270>(90);
  const [marginMm, setMarginMm] = useState(12);
  const [gutterMm, setGutterMm] = useState(6);
  const [numPos, setNumPos] = useState<PageNumberPosition>('bottom-center');
  const [blankPlacement, setBlankPlacement] = useState<BlankPagePlacement>('end');
  const [blankCount, setBlankCount] = useState(1);
  const [afterPage, setAfterPage] = useState(1);
  const [smartInvertOnly, setSmartInvertOnly] = useState(true);
  const [imgFormat, setImgFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/jpeg');
  const [imgQuality, setImgQuality] = useState(0.88);
  const [imgMaxWidth, setImgMaxWidth] = useState(1600);

  // Focus timer tool state
  const [timerMins, setTimerMins] = useState(25);
  const [timerSec, setTimerSec] = useState(25 * 60);
  const [timerRun, setTimerRun] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (tool.slug !== 'focus-timer' || !timerRun) return;
    const id = setInterval(() => {
      setTimerSec((s) => {
        if (s <= 1) {
          setTimerRun(false);
          toast('Focus timer complete!', 'success');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [tool.slug, timerRun, toast]);

  const isImageInput = tool.slug === 'images-to-pdf' || tool.slug === 'image-convert';
  const allowMultiple =
    tool.slug === 'merge' || tool.slug === 'images-to-pdf' || tool.slug === 'image-convert';

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setPreviewImages([]);
    setResultNote('');
    const list: Array<{ name: string; bytes: Uint8Array; pages?: number }> = [];

    for (const f of Array.from(fileList)) {
      if (isImageInput) {
        if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(f.type)) {
          toast(`Skipped unsupported file: ${f.name}`, 'info');
          continue;
        }
        list.push({ name: f.name, bytes: await readFileAsUint8Array(f) });
      } else {
        const valid = validatePdfFile({ name: f.name, size: f.size, type: f.type });
        if (!valid.valid) {
          toast(`${f.name}: ${valid.error}`, 'error');
          continue;
        }
        const bytes = await readFileAsUint8Array(f);
        if (!hasPdfMagicBytes(bytes)) {
          toast(`${f.name}: Invalid PDF header.`, 'error');
          continue;
        }
        try {
          const info = await inspectPdf(bytes);
          list.push({ name: f.name, bytes, pages: info.pageCount });
          if (list.length === 1) {
            setRangeSpec(`1-${Math.min(2, info.pageCount)}`);
            setOrderSpec(Array.from({ length: info.pageCount }, (_, i) => i + 1).join(','));
          }
        } catch {
          toast(`${f.name}: Could not read PDF (may be corrupted or encrypted).`, 'error');
        }
      }
    }
    setFiles(list);
  };

  const runTool = async () => {
    if (files.length === 0) {
      toast('Select a file first.', 'error');
      return;
    }
    setBusy(true);
    setStatus('Processing locally...');
    setResultNote('');
    setPreviewImages([]);

    try {
      const first = files[0];

      switch (tool.slug) {
        case 'merge': {
          const out = await mergePdfs(files.map((f) => f.bytes));
          downloadBytes(out, 'studycraft-merged.pdf', 'application/pdf');
          setResultNote(`Merged ${files.length} PDFs (${formatBytes(out.byteLength)}).`);
          break;
        }
        case 'split': {
          const parts = await splitPdfIntoSinglePages(first.bytes);
          if (parts.length > 20) {
            toast('Downloading first 20 pages to avoid browser popup limits. Use Extract for large PDFs.', 'info');
          }
          parts.slice(0, 20).forEach((p, idx) =>
            downloadBytes(p, `${first.name.replace(/\.pdf$/i, '')}-p${idx + 1}.pdf`, 'application/pdf')
          );
          setResultNote(`Split into ${parts.length} page PDF(s).`);
          break;
        }
        case 'compress': {
          const res = await optimizePdfLocally(first.bytes);
          downloadBytes(res.output, `optimized-${first.name}`, 'application/pdf');
          setResultNote(
            `${formatBytes(res.originalSize)} → ${formatBytes(res.newSize)} (${res.savedPercent}% saved). Note: raster images are not re-encoded locally.`
          );
          break;
        }
        case 'extract': {
          const indices = parsePageRange(rangeSpec, first.pages ?? 1);
          const out = await extractPdfPages(first.bytes, indices);
          downloadBytes(out, `extracted-${first.name}`, 'application/pdf');
          setResultNote(`Extracted ${indices.length} page(s).`);
          break;
        }
        case 'delete': {
          const del = parsePageRange(rangeSpec, first.pages ?? 1);
          const out = await removePdfPages(first.bytes, del);
          downloadBytes(out, `trimmed-${first.name}`, 'application/pdf');
          setResultNote(`Removed ${del.length} page(s).`);
          break;
        }
        case 'reorder':
        case 'organise': {
          const total = first.pages ?? 1;
          const seq = orderSpec
            .split(',')
            .map((s) => Number(s.trim()) - 1)
            .filter((n) => Number.isInteger(n) && n >= 0 && n < total);
          if (seq.length === 0) throw new Error('Enter valid 1-based page numbers (e.g., 3,1,2).');
          const out =
            seq.length === total && new Set(seq).size === total
              ? await reorderPdfPages(first.bytes, seq)
              : await extractPdfPages(first.bytes, seq);
          downloadBytes(out, `organised-${first.name}`, 'application/pdf');
          setResultNote(`Saved ${seq.length} page(s) in order: ${seq.map((i) => i + 1).join(', ')}.`);
          break;
        }
        case 'rotate': {
          const indices = rangeSpec.trim().toLowerCase() === 'all'
            ? undefined
            : parsePageRange(rangeSpec, first.pages ?? 1);
          const out = await rotatePdfPages(first.bytes, rotationDeg, indices);
          downloadBytes(out, `rotated-${first.name}`, 'application/pdf');
          setResultNote(`Rotated by ${rotationDeg}° locally.`);
          break;
        }
        case 'page-numbers': {
          const out = await addPageNumbersToPdf(first.bytes, { position: numPos });
          downloadBytes(out, `numbered-${first.name}`, 'application/pdf');
          setResultNote(`Added vector page numbers (${numPos}).`);
          break;
        }
        case 'crop': {
          const out = await cropPdfPages(first.bytes, {
            top: marginMm,
            right: marginMm,
            bottom: marginMm,
            left: marginMm,
          });
          downloadBytes(out, `cropped-${first.name}`, 'application/pdf');
          setResultNote(`Trimmed ${marginMm} mm from each side.`);
          break;
        }
        case 'margins': {
          const out = await addPdfMargins(
            first.bytes,
            { top: marginMm, right: marginMm, bottom: marginMm, left: marginMm },
            gutterMm
          );
          downloadBytes(out, `margins-${first.name}`, 'application/pdf');
          setResultNote(`Added ${marginMm} mm margins + ${gutterMm} mm alternating gutter.`);
          break;
        }
        case 'add-blank': {
          const out = await insertBlankPages(first.bytes, {
            placement: blankPlacement,
            count: blankCount,
            afterPageOneBased: afterPage,
          });
          downloadBytes(out, `with-blanks-${first.name}`, 'application/pdf');
          setResultNote(`Inserted blank page(s) (${blankPlacement}).`);
          break;
        }
        case 'remove-blank': {
          const proxy = await loadPdfProxy(first.bytes);
          const keepIndices: number[] = [];
          for (let p = 1; p <= proxy.numPages; p++) {
            setStatus(`Scanning page ${p} of ${proxy.numPages}...`);
            const rendered = await renderPdfPageToCanvas(proxy, p, { scale: 0.3 });
            releaseCanvas(rendered.canvas);
            if (!rendered.isBlank) keepIndices.push(p - 1);
          }
          const removed = proxy.numPages - keepIndices.length;
          if (keepIndices.length === 0) throw new Error('All pages appeared blank; aborted removal.');
          const out = await extractPdfPages(first.bytes, keepIndices);
          downloadBytes(out, `no-blanks-${first.name}`, 'application/pdf');
          setResultNote(`Removed ${removed} blank page(s); kept ${keepIndices.length}.`);
          break;
        }
        case 'invert': {
          const proxy = await loadPdfProxy(first.bytes);
          const rasterPages: Array<{ bytes: Uint8Array; mimeType: 'image/jpeg' }> = [];
          for (let p = 1; p <= proxy.numPages; p++) {
            setStatus(`Inverting page ${p} of ${proxy.numPages}...`);
            const rendered = await renderPdfPageToCanvas(proxy, p, {
              scale: 1.5,
              filters: {
                ...DEFAULT_FLOW_FILTERS,
                invert: !smartInvertOnly,
                smartDarkSlide: smartInvertOnly,
                whiteBackground: true,
                backgroundClear: 30,
              },
            });
            rasterPages.push({
              bytes: await canvasToBytes(rendered.canvas, 'image/jpeg', 0.88),
              mimeType: 'image/jpeg',
            });
            releaseCanvas(rendered.canvas);
          }
          const imposed = await imposeRasterImagesNUp(rasterPages, {
            nUp: 1,
            paperSize: 'a4',
            orientation: 'portrait',
            marginMm: { top: 4, right: 4, bottom: 4, left: 4 },
            bindingGutterMm: 0,
            cellGapMm: 0,
            drawBorder: false,
            showPageNumbers: false,
          });
          downloadBytes(imposed.bytes, `inverted-${first.name}`, 'application/pdf');
          setResultNote(`Inverted ${proxy.numPages} page(s) to printable light theme (rasterised).`);
          break;
        }
        case 'pdf-to-images': {
          const proxy = await loadPdfProxy(first.bytes);
          const previews: Array<{ name: string; url: string; bytes: Uint8Array; mime: string }> = [];
          const ext = imgFormat === 'image/png' ? 'png' : imgFormat === 'image/webp' ? 'webp' : 'jpg';
          for (let p = 1; p <= Math.min(proxy.numPages, 25); p++) {
            setStatus(`Rendering page ${p} of ${proxy.numPages}...`);
            const rendered = await renderPdfPageToCanvas(proxy, p, { scale: 1.5 });
            const b = await canvasToBytes(rendered.canvas, imgFormat, imgQuality);
            previews.push({
              name: `${first.name.replace(/\.pdf$/i, '')}-p${p}.${ext}`,
              url: rendered.dataUrl,
              bytes: b,
              mime: imgFormat,
            });
            releaseCanvas(rendered.canvas);
          }
          setPreviewImages(previews);
          setResultNote(`Rendered ${previews.length} page image(s). Click any image below to download.`);
          break;
        }
        case 'images-to-pdf': {
          const inputs: ImageToPdfInput[] = files.map((f) => ({
            bytes: f.bytes,
            mimeType: f.name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg',
            name: f.name,
          }));
          const out = await imagesToPdf(inputs);
          downloadBytes(out, 'studycraft-images.pdf', 'application/pdf');
          setResultNote(`Created PDF from ${inputs.length} image(s).`);
          break;
        }
        case 'image-convert': {
          const outImgs: Array<{ name: string; url: string; bytes: Uint8Array; mime: string }> = [];
          const ext = imgFormat === 'image/png' ? 'png' : imgFormat === 'image/webp' ? 'webp' : 'jpg';
          for (const f of files) {
            const blobUrl = URL.createObjectURL(new Blob([f.bytes.slice()]));
            const img = await new Promise<HTMLImageElement>((resolve, reject) => {
              const el = new Image();
              el.onload = () => resolve(el);
              el.onerror = () => reject(new Error(`Could not decode ${f.name}`));
              el.src = blobUrl;
            });
            URL.revokeObjectURL(blobUrl);
            const scale = Math.min(1, imgMaxWidth / img.width);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d')!;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const bytes = await canvasToBytes(canvas, imgFormat, imgQuality);
            const url = canvas.toDataURL(imgFormat, imgQuality);
            releaseCanvas(canvas);
            outImgs.push({ name: `${f.name.replace(/\.[^.]+$/, '')}.${ext}`, url, bytes, mime: imgFormat });
          }
          setPreviewImages(outImgs);
          setResultNote(`Converted ${outImgs.length} image(s) locally.`);
          break;
        }
        case 'focus-timer':
          break;
      }
      toast('Done! Processed locally on your device.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Processing failed.', 'error');
    } finally {
      setBusy(false);
      setStatus('');
    }
  };

  if (tool.slug === 'focus-timer') {
    return (
      <div className="mx-auto max-w-2xl space-y-5 animate-fade-in">
        <Link href="/tools-pdf" className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-900 hover:underline dark:text-neutral-400">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to PDF Tools
        </Link>
        <div className="sc-card space-y-5 p-8 text-center">
          <h1 className="text-2xl font-bold">{tool.title}</h1>
          <p className="text-sm text-neutral-500">{tool.description}</p>
          <p className="font-mono text-5xl font-extrabold text-neutral-900 dark:text-neutral-400 sm:text-6xl">
            {formatDuration(timerSec)}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {[15, 25, 45, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => { setTimerRun(false); setTimerMins(m); setTimerSec(m * 60); }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${timerMins === m ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950' : 'bg-neutral-100 dark:bg-neutral-800'}`}
              >
                {m} min
              </button>
            ))}
          </div>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={() => setTimerRun((r) => !r)} className="sc-btn-primary px-6">
              {timerRun ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timerRun ? 'Pause' : 'Start'}
            </button>
            <button type="button" onClick={() => { setTimerRun(false); setTimerSec(timerMins * 60); }} className="sc-btn-secondary">
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-in">
      <Link href="/tools-pdf" className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-900 hover:underline dark:text-neutral-400">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to PDF Tools
      </Link>

      <div className="space-y-1">
        <span className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900/60 dark:text-neutral-400">
          <ShieldCheck className="h-3.5 w-3.5" /> {tool.modeLabel} • Zero Uploads
        </span>
        <h1 className="text-2xl font-bold tracking-tight">{tool.title}</h1>
        <p className="text-sm text-neutral-500">{tool.description}</p>
      </div>

      <div className="sc-card space-y-4 p-6">
        <input
          ref={inputRef}
          type="file"
          multiple={allowMultiple}
          accept={isImageInput ? 'image/png,image/jpeg,image/webp' : '.pdf,application/pdf'}
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-300 p-8 text-center transition hover:border-neutral-700 dark:border-neutral-700"
        >
          <Upload className="h-7 w-7 text-neutral-700" />
          <p className="mt-2 text-sm font-semibold">
            {isImageInput ? 'Select Image File(s)' : allowMultiple ? 'Select 2 or more PDF files' : 'Select a PDF file'}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Processed locally in your browser — never uploaded.</p>
        </button>

        {files.length > 0 && (
          <div className="space-y-1.5 text-xs">
            {files.map((f, i) => (
              <div key={`${f.name}-${i}`} className="flex items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 dark:bg-neutral-800/60">
                <span className="truncate font-medium">{f.name}</span>
                <span className="ml-2 shrink-0 text-neutral-500">
                  {f.pages !== undefined ? `${f.pages} pg · ` : ''}
                  {formatBytes(f.bytes.byteLength)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Tool-specific options */}
        {(tool.slug === 'extract' || tool.slug === 'delete' || tool.slug === 'rotate') && (
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">
              Page Range (e.g., 1-3, 5{tool.slug === 'rotate' ? ' or "all"' : ''})
            </label>
            <input className="sc-input" value={rangeSpec} onChange={(e) => setRangeSpec(e.target.value)} />
          </div>
        )}

        {(tool.slug === 'reorder' || tool.slug === 'organise') && (
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">
              New Page Order (comma-separated 1-based page numbers, e.g., 3,1,2)
            </label>
            <input className="sc-input" value={orderSpec} onChange={(e) => setOrderSpec(e.target.value)} />
          </div>
        )}

        {tool.slug === 'rotate' && (
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Rotation Angle</label>
            <select className="sc-input" value={rotationDeg} onChange={(e) => setRotationDeg(Number(e.target.value) as 90 | 180 | 270)}>
              <option value={90}>90° Clockwise</option>
              <option value={180}>180°</option>
              <option value={270}>270° (90° Counter-clockwise)</option>
            </select>
          </div>
        )}

        {(tool.slug === 'crop' || tool.slug === 'margins') && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-500">
                {tool.slug === 'crop' ? 'Trim Each Side (mm)' : 'Margin All Sides (mm)'}
              </label>
              <input type="number" min={1} max={50} className="sc-input" value={marginMm} onChange={(e) => setMarginMm(Number(e.target.value))} />
            </div>
            {tool.slug === 'margins' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-500">Binding Gutter (mm)</label>
                <input type="number" min={0} max={30} className="sc-input" value={gutterMm} onChange={(e) => setGutterMm(Number(e.target.value))} />
              </div>
            )}
          </div>
        )}

        {tool.slug === 'page-numbers' && (
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Position</label>
            <select className="sc-input" value={numPos} onChange={(e) => setNumPos(e.target.value as PageNumberPosition)}>
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="top-center">Top Center</option>
              <option value="top-right">Top Right</option>
            </select>
          </div>
        )}

        {tool.slug === 'add-blank' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <select className="sc-input" value={blankPlacement} onChange={(e) => setBlankPlacement(e.target.value as BlankPagePlacement)}>
              <option value="end">At End</option>
              <option value="start">At Start</option>
              <option value="after-every">After Every Page</option>
              <option value="after-page">After Specific Page</option>
            </select>
            <input type="number" min={1} max={10} className="sc-input" value={blankCount} onChange={(e) => setBlankCount(Number(e.target.value))} placeholder="Count" />
            {blankPlacement === 'after-page' && (
              <input type="number" min={1} className="sc-input" value={afterPage} onChange={(e) => setAfterPage(Number(e.target.value))} placeholder="After page #" />
            )}
          </div>
        )}

        {tool.slug === 'invert' && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={smartInvertOnly} onChange={(e) => setSmartInvertOnly(e.target.checked)} className="rounded accent-neutral-900" />
            Smart dark-slide detection (only invert pages detected as dark)
          </label>
        )}

        {(tool.slug === 'pdf-to-images' || tool.slug === 'image-convert') && (
          <div className="grid gap-3 sm:grid-cols-3">
            <select className="sc-input" value={imgFormat} onChange={(e) => setImgFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WebP</option>
            </select>
            <input type="number" step="0.05" min="0.2" max="1" className="sc-input" value={imgQuality} onChange={(e) => setImgQuality(Number(e.target.value))} placeholder="Quality" />
            {tool.slug === 'image-convert' && (
              <input type="number" min={100} max={4000} className="sc-input" value={imgMaxWidth} onChange={(e) => setImgMaxWidth(Number(e.target.value))} placeholder="Max Width px" />
            )}
          </div>
        )}

        <button type="button" disabled={busy || files.length === 0} onClick={runTool} className="sc-btn-primary w-full py-2.5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {busy ? status || 'Processing...' : `Run ${tool.title}`}
        </button>

        {resultNote && (
          <p className="rounded-xl bg-neutral-100 px-3.5 py-2.5 text-xs font-medium text-neutral-900 dark:bg-neutral-900/40 dark:text-neutral-200">
            {resultNote}
          </p>
        )}
      </div>

      {previewImages.length > 0 && (
        <div className="sc-card p-5">
          <h2 className="mb-3 text-sm font-semibold">Output Images ({previewImages.length})</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {previewImages.map((img) => (
              <button
                key={img.name}
                type="button"
                onClick={() => downloadBytes(img.bytes, img.name, img.mime)}
                className="group overflow-hidden rounded-xl border border-neutral-200 p-2 text-left transition hover:border-neutral-700 dark:border-neutral-800"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.name} className="aspect-[3/4] w-full rounded object-contain bg-neutral-100" />
                <p className="mt-1.5 truncate text-[11px] font-medium group-hover:text-neutral-900">{img.name}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
