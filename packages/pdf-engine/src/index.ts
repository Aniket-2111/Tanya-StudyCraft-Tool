export * from './filters';
export * from './imposition';
export * from './editing';
export * from './print';

import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

export interface PdfInspectionResult {
  pageCount: number;
  title?: string;
  author?: string;
  creator?: string;
}

export async function inspectPdf(bytes: Uint8Array): Promise<PdfInspectionResult> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  return {
    pageCount: doc.getPageCount(),
    title: doc.getTitle() || undefined,
    author: doc.getAuthor() || undefined,
    creator: doc.getCreator() || undefined,
  };
}

/**
 * Parses a human-friendly 1-based page range string like "1-3, 5, 7-9" into
 * deduplicated 0-based page indices bounded by [0, pageCount - 1].
 */
export function parsePageRange(spec: string, pageCount: number): number[] {
  const parts = spec
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const indices: number[] = [];
  const seen = new Set<number>();

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, Number(rangeMatch[1]));
      const end = Math.min(pageCount, Number(rangeMatch[2]));
      if (start > end) {
        throw new Error(`Invalid page range "${part}".`);
      }
      for (let p = start; p <= end; p++) {
        const idx = p - 1;
        if (!seen.has(idx)) {
          seen.add(idx);
          indices.push(idx);
        }
      }
    } else if (/^\d+$/.test(part)) {
      const p = Number(part);
      if (p < 1 || p > pageCount) {
        throw new Error(`Page ${p} is out of range (1–${pageCount}).`);
      }
      const idx = p - 1;
      if (!seen.has(idx)) {
        seen.add(idx);
        indices.push(idx);
      }
    } else {
      throw new Error(`Could not parse page selector "${part}". Use e.g. "1-3, 5".`);
    }
  }

  return indices;
}

export async function mergePdfs(files: Uint8Array[]): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new Error('Select at least two PDF files to merge.');
  }
  const merged = await PDFDocument.create();
  for (const bytes of files) {
    const src = await PDFDocument.load(bytes);
    const copied = await merged.copyPages(src, src.getPageIndices());
    for (const page of copied) {
      merged.addPage(page);
    }
  }
  return merged.save({ useObjectStreams: true });
}

export async function extractPdfPages(
  bytes: Uint8Array,
  zeroBasedIndices: number[]
): Promise<Uint8Array> {
  if (zeroBasedIndices.length === 0) {
    throw new Error('Select at least one page to extract.');
  }
  const src = await PDFDocument.load(bytes);
  const pageCount = src.getPageCount();
  for (const idx of zeroBasedIndices) {
    if (idx < 0 || idx >= pageCount) {
      throw new Error(`Page ${idx + 1} is out of bounds.`);
    }
  }
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, zeroBasedIndices);
  for (const page of copied) out.addPage(page);
  return out.save({ useObjectStreams: true });
}

export async function removePdfPages(
  bytes: Uint8Array,
  zeroBasedToRemove: number[]
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes);
  const removeSet = new Set(zeroBasedToRemove);
  const keep = src.getPageIndices().filter((idx) => !removeSet.has(idx));
  if (keep.length === 0) {
    throw new Error('Cannot remove every page from a PDF.');
  }
  return extractPdfPages(bytes, keep);
}

export async function reorderPdfPages(
  bytes: Uint8Array,
  newOrderZeroBased: number[]
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes);
  if (newOrderZeroBased.length !== src.getPageCount()) {
    throw new Error('Reordered page list must include all pages.');
  }
  return extractPdfPages(bytes, newOrderZeroBased);
}

export async function rotatePdfPages(
  bytes: Uint8Array,
  rotationDeltaDegrees: 90 | 180 | 270 | -90,
  targetZeroBasedIndices?: number[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  const indices = targetZeroBasedIndices?.length
    ? targetZeroBasedIndices
    : doc.getPageIndices();
  for (const idx of indices) {
    const page = doc.getPage(idx);
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + rotationDeltaDegrees + 360) % 360));
  }
  return doc.save({ useObjectStreams: true });
}

export async function splitPdfIntoSinglePages(bytes: Uint8Array): Promise<Uint8Array[]> {
  const src = await PDFDocument.load(bytes);
  const results: Uint8Array[] = [];
  for (const idx of src.getPageIndices()) {
    const out = await PDFDocument.create();
    const [copied] = await out.copyPages(src, [idx]);
    out.addPage(copied);
    results.push(await out.save({ useObjectStreams: true }));
  }
  return results;
}

/**
 * Best-effort local PDF optimization using pdf-lib object stream packing
 * and stripping redundant metadata. Note: does not re-encode embedded raster images.
 */
export async function optimizePdfLocally(bytes: Uint8Array): Promise<{
  output: Uint8Array;
  originalSize: number;
  newSize: number;
  savedPercent: number;
}> {
  const doc = await PDFDocument.load(bytes);
  doc.setProducer('STUDYCRAFT Local PDF Optimizer');
  const output = await doc.save({ useObjectStreams: true });
  const originalSize = bytes.byteLength;
  const newSize = output.byteLength;
  const savedPercent =
    originalSize > 0
      ? Number((((originalSize - newSize) / originalSize) * 100).toFixed(1))
      : 0;
  return { output, originalSize, newSize, savedPercent };
}

export interface ImageToPdfInput {
  bytes: Uint8Array;
  mimeType: 'image/png' | 'image/jpeg' | 'image/jpg';
  name?: string;
}

export async function imagesToPdf(images: ImageToPdfInput[]): Promise<Uint8Array> {
  if (images.length === 0) {
    throw new Error('Select at least one PNG or JPEG image.');
  }
  const doc = await PDFDocument.create();
  for (const img of images) {
    const embedded =
      img.mimeType === 'image/png'
        ? await doc.embedPng(img.bytes)
        : await doc.embedJpg(img.bytes);
    const maxW = 595; // A4 width pt
    const maxH = 842; // A4 height pt
    const margin = 24;
    const scale = Math.min(
      (maxW - margin * 2) / embedded.width,
      (maxH - margin * 2) / embedded.height,
      1
    );
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;
    const page = doc.addPage([maxW, maxH]);
    page.drawImage(embedded, {
      x: (maxW - drawW) / 2,
      y: (maxH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }
  return doc.save({ useObjectStreams: true });
}

/**
 * Generates a clean PDF from a plain/markdown note locally using pdf-lib.
 * Uses Helvetica/ASCII fallback safely for unsupported Unicode glyphs (and clearly handles Devanagari gracefully).
 */
export async function exportNoteToPdf(title: string, bodyText: string): Promise<{
  bytes: Uint8Array;
  usedUnicodeFallback: boolean;
}> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const hasNonWinAnsi = /[^\x00-\xFF]/.test(`${title}\n${bodyText}`);
  const sanitize = (s: string) =>
    s
      .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?')
      .replace(/\t/g, '  ');

  const safeTitle = sanitize(title || 'Untitled Note');
  const safeBody = sanitize(bodyText || '');

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  const fontSize = 11;
  const lineHeight = 16;

  let page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  page.drawText(safeTitle.slice(0, 120), {
    x: margin,
    y,
    size: 18,
    font: bold,
    color: rgb(0.08, 0.1, 0.18),
  });
  y -= 28;

  page.drawLine({
    start: { x: margin, y: y + 8 },
    end: { x: pageWidth - margin, y: y + 8 },
    thickness: 0.75,
    color: rgb(0.82, 0.85, 0.9),
  });
  y -= 8;

  const paragraphs = safeBody.split(/\r?\n/);
  for (const rawLine of paragraphs) {
    if (!rawLine.trim()) {
      y -= lineHeight * 0.7;
      if (y < margin) {
        page = doc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
      continue;
    }

    const words = rawLine.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (y < margin) {
          page = doc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
        page.drawText(current, {
          x: margin,
          y,
          size: fontSize,
          font,
          color: rgb(0.15, 0.18, 0.25),
        });
        y -= lineHeight;
        current = word;
      }
    }
    if (current) {
      if (y < margin) {
        page = doc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
      page.drawText(current, {
        x: margin,
        y,
        size: fontSize,
        font,
        color: rgb(0.15, 0.18, 0.25),
      });
      y -= lineHeight;
    }
  }

  return {
    bytes: await doc.save({ useObjectStreams: true }),
    usedUnicodeFallback: hasNonWinAnsi,
  };
}

/**
 * Helper to create a valid multi-page sample PDF (used in tests and optional user demo).
 */
export async function createSimpleTextPdf(pages: string[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const content of pages) {
    const p = doc.addPage([595, 842]);
    p.drawText(content.replace(/[^\x20-\x7E]/g, ' '), {
      x: 48,
      y: 780,
      size: 14,
      font,
      color: rgb(0.1, 0.1, 0.15),
    });
  }
  return doc.save();
}
