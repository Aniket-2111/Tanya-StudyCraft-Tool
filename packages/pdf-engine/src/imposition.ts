import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

export type PaperSizeId = 'a4' | 'a3' | 'letter' | 'legal' | 'custom';
export type OrientationMode = 'portrait' | 'landscape';
export type ArrangementMode = 'grid' | 'horizontal' | 'vertical';
export type NUpOption = 1 | 2 | 3 | 4 | 6 | 8 | 9 | 10 | 12 | 16;

export const PAPER_SIZES_MM: Record<Exclude<PaperSizeId, 'custom'>, { width: number; height: number }> = {
  a4: { width: 210, height: 297 },
  a3: { width: 297, height: 420 },
  letter: { width: 215.9, height: 279.4 },
  legal: { width: 215.9, height: 355.6 },
};

const MM_TO_PT = 72 / 25.4;

export function mmToPt(mm: number): number {
  return mm * MM_TO_PT;
}

export function resolvePaperPoints(
  paperSize: PaperSizeId,
  orientation: OrientationMode,
  customMm?: { width: number; height: number }
): { width: number; height: number } {
  const base =
    paperSize === 'custom' && customMm
      ? { width: Math.max(50, customMm.width), height: Math.max(50, customMm.height) }
      : PAPER_SIZES_MM[paperSize === 'custom' ? 'a4' : paperSize];

  const minDim = Math.min(base.width, base.height);
  const maxDim = Math.max(base.width, base.height);
  const wMm = orientation === 'landscape' ? maxDim : minDim;
  const hMm = orientation === 'landscape' ? minDim : maxDim;

  return { width: mmToPt(wMm), height: mmToPt(hMm) };
}

export function resolveGridForNUp(
  nUp: NUpOption | number,
  orientation: OrientationMode,
  customGrid?: { rows: number; cols: number },
  arrangement: ArrangementMode = 'grid'
): { rows: number; cols: number } {
  if (customGrid && customGrid.rows >= 1 && customGrid.cols >= 1) {
    return {
      rows: Math.min(8, Math.floor(customGrid.rows)),
      cols: Math.min(8, Math.floor(customGrid.cols)),
    };
  }
  const safe = Math.max(1, Math.floor(nUp));
  if (arrangement === 'horizontal') {
    return { rows: 1, cols: Math.min(16, safe) };
  }
  if (arrangement === 'vertical') {
    return { rows: Math.min(16, safe), cols: 1 };
  }
  const map: Record<number, { portrait: [number, number]; landscape: [number, number] }> = {
    1: { portrait: [1, 1], landscape: [1, 1] },
    2: { portrait: [2, 1], landscape: [1, 2] },
    3: { portrait: [3, 1], landscape: [1, 3] },
    4: { portrait: [2, 2], landscape: [2, 2] },
    6: { portrait: [3, 2], landscape: [2, 3] },
    8: { portrait: [4, 2], landscape: [2, 4] },
    9: { portrait: [3, 3], landscape: [3, 3] },
    10: { portrait: [5, 2], landscape: [2, 5] },
    12: { portrait: [4, 3], landscape: [3, 4] },
    16: { portrait: [4, 4], landscape: [4, 4] },
  };
  const entry = map[safe];
  if (entry) {
    const [rows, cols] = entry[orientation];
    return { rows, cols };
  }
  const cols = Math.ceil(Math.sqrt(safe));
  const rows = Math.ceil(safe / cols);
  return { rows, cols };
}

export interface FlowLayoutConfig {
  nUp: NUpOption;
  arrangement?: ArrangementMode;
  customGrid?: { rows: number; cols: number } | null;
  paperSize: PaperSizeId;
  customPaperMm?: { width: number; height: number };
  orientation: OrientationMode;
  marginMm: { top: number; right: number; bottom: number; left: number };
  bindingGutterMm: number; // Extra binding space alternating left (odd) / right (even)
  cellGapMm: number;
  drawBorder: boolean;
  showPageNumbers: boolean;
  headerStamp?: string; // Optional student name / subject label
}

export const DEFAULT_FLOW_LAYOUT: FlowLayoutConfig = {
  nUp: 4,
  arrangement: 'grid',
  customGrid: null,
  paperSize: 'a4',
  orientation: 'landscape',
  marginMm: { top: 8, right: 8, bottom: 10, left: 8 },
  bindingGutterMm: 6,
  cellGapMm: 4,
  drawBorder: true,
  showPageNumbers: true,
};

export interface VectorImpositionPageSpec {
  pdfBytes: Uint8Array;
  pageIndex: number; // 0-based
  extraRotation?: number; // 0 | 90 | 180 | 270
}

/**
 * Vector-preserving N-up imposition engine using pdf-lib embedPage().
 * Keeps original text selectable and vector graphics razor-sharp!
 */
export async function imposeVectorPagesNUp(
  sources: Uint8Array[],
  specs: VectorImpositionPageSpec[],
  layout: FlowLayoutConfig
): Promise<{ bytes: Uint8Array; sheetCount: number }> {
  if (specs.length === 0) {
    throw new Error('Select at least one page to export.');
  }

  const outDoc = await PDFDocument.create();
  const font =
    layout.showPageNumbers || layout.headerStamp
      ? await outDoc.embedFont(StandardFonts.Helvetica)
      : null;
  const { width: sheetW, height: sheetH } = resolvePaperPoints(
    layout.paperSize,
    layout.orientation,
    layout.customPaperMm
  );
  const { rows, cols } = resolveGridForNUp(
    layout.nUp,
    layout.orientation,
    layout.customGrid ?? undefined,
    layout.arrangement ?? 'grid'
  );
  const perSheet = rows * cols;
  const sheetCount = Math.ceil(specs.length / perSheet);

  // Cache loaded PDFDocuments by source byte buffer identity
  const loadedDocs = new Map<Uint8Array, PDFDocument>();
  for (const buf of sources) {
    if (!loadedDocs.has(buf)) {
      loadedDocs.set(buf, await PDFDocument.load(buf));
    }
  }

  const hasStamp = Boolean(layout.headerStamp?.trim());
  const mTop = mmToPt(layout.marginMm.top + (hasStamp ? 5 : 0));
  const mRight = mmToPt(layout.marginMm.right);
  const mBottom = mmToPt(layout.marginMm.bottom + (layout.showPageNumbers ? 5 : 0));
  const mLeft = mmToPt(layout.marginMm.left);
  const gutter = mmToPt(layout.bindingGutterMm);
  const gap = mmToPt(layout.cellGapMm);

  for (let s = 0; s < sheetCount; s++) {
    const sheet = outDoc.addPage([sheetW, sheetH]);
    const isOddSheet = s % 2 === 0;
    const leftPad = mLeft + (isOddSheet ? gutter : 0);
    const rightPad = mRight + (!isOddSheet ? gutter : 0);
    const usableW = Math.max(20, sheetW - leftPad - rightPad);
    const usableH = Math.max(20, sheetH - mTop - mBottom);
    const cellW = (usableW - gap * (cols - 1)) / cols;
    const cellH = (usableH - gap * (rows - 1)) / rows;

    const slice = specs.slice(s * perSheet, (s + 1) * perSheet);
    for (let i = 0; i < slice.length; i++) {
      const spec = slice[i];
      const srcDoc = loadedDocs.get(spec.pdfBytes);
      if (!srcDoc) continue;
      const srcPage = srcDoc.getPage(spec.pageIndex);
      const embedded = await outDoc.embedPage(srcPage);
      const row = Math.floor(i / cols);
      const col = i % cols;
      const cellX = leftPad + col * (cellW + gap);
      const cellY = sheetH - mTop - (row + 1) * cellH - row * gap;

      const rot = ((spec.extraRotation ?? 0) % 360 + 360) % 360;
      const swapped = rot === 90 || rot === 270;
      const srcW = swapped ? embedded.height : embedded.width;
      const srcH = swapped ? embedded.width : embedded.height;
      const scale = Math.min(cellW / srcW, cellH / srcH);
      const drawW = srcW * scale;
      const drawH = srcH * scale;

      const centerX = cellX + cellW / 2;
      const centerY = cellY + cellH / 2;

      const drawX = cellX + (cellW - drawW) / 2;
      const drawY = cellY + (cellH - drawH) / 2;

      if (rot === 0) {
        sheet.drawPage(embedded, {
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
        });
      } else if (rot === 90) {
        sheet.drawPage(embedded, {
          x: centerX + drawW / 2,
          y: centerY - drawH / 2,
          xScale: scale,
          yScale: scale,
          rotate: degrees(90),
        });
      } else if (rot === 180) {
        sheet.drawPage(embedded, {
          x: centerX + drawW / 2,
          y: centerY + drawH / 2,
          xScale: scale,
          yScale: scale,
          rotate: degrees(180),
        });
      } else {
        sheet.drawPage(embedded, {
          x: centerX - drawW / 2,
          y: centerY + drawH / 2,
          xScale: scale,
          yScale: scale,
          rotate: degrees(270),
        });
      }

      if (layout.drawBorder) {
        sheet.drawRectangle({
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
          borderColor: rgb(0.45, 0.45, 0.45),
          borderWidth: 0.75,
        });
      }
    }

    if (layout.showPageNumbers && font) {
      const label = `Sheet ${s + 1} / ${sheetCount}`;
      const size = 9;
      const tw = font.widthOfTextAtSize(label, size);
      sheet.drawText(label, {
        x: (sheetW - tw) / 2,
        y: mmToPt(Math.max(2.5, (layout.marginMm.bottom + 5) * 0.35)),
        size,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
    }
    if (layout.headerStamp?.trim() && font) {
      const stamp = layout.headerStamp.replace(/[^\x20-\x7E]/g, ' ').trim().slice(0, 80);
      if (stamp) {
        sheet.drawText(stamp, {
          x: leftPad,
          y: sheetH - mmToPt(Math.max(4.5, (layout.marginMm.top + 5) * 0.45)),
          size: 8.5,
          font,
          color: rgb(0.2, 0.2, 0.2),
        });
      }
    }
  }

  return { bytes: await outDoc.save({ useObjectStreams: true }), sheetCount };
}

export interface RasterImagePage {
  bytes: Uint8Array;
  mimeType: 'image/png' | 'image/jpeg';
}

/**
 * Composes pre-filtered rasterised page images onto N-up sheets.
 */
export async function imposeRasterImagesNUp(
  images: RasterImagePage[],
  layout: FlowLayoutConfig
): Promise<{ bytes: Uint8Array; sheetCount: number }> {
  if (images.length === 0) {
    throw new Error('No rendered pages available to impose.');
  }

  const outDoc = await PDFDocument.create();
  const font =
    layout.showPageNumbers || layout.headerStamp
      ? await outDoc.embedFont(StandardFonts.Helvetica)
      : null;
  const { width: sheetW, height: sheetH } = resolvePaperPoints(
    layout.paperSize,
    layout.orientation,
    layout.customPaperMm
  );
  const { rows, cols } = resolveGridForNUp(
    layout.nUp,
    layout.orientation,
    layout.customGrid ?? undefined,
    layout.arrangement ?? 'grid'
  );
  const perSheet = rows * cols;
  const sheetCount = Math.ceil(images.length / perSheet);

  const hasStamp = Boolean(layout.headerStamp?.trim());
  const mTop = mmToPt(layout.marginMm.top + (hasStamp ? 5 : 0));
  const mRight = mmToPt(layout.marginMm.right);
  const mBottom = mmToPt(layout.marginMm.bottom + (layout.showPageNumbers ? 5 : 0));
  const mLeft = mmToPt(layout.marginMm.left);
  const gutter = mmToPt(layout.bindingGutterMm);
  const gap = mmToPt(layout.cellGapMm);

  for (let s = 0; s < sheetCount; s++) {
    const sheet = outDoc.addPage([sheetW, sheetH]);
    const isOddSheet = s % 2 === 0;
    const leftPad = mLeft + (isOddSheet ? gutter : 0);
    const rightPad = mRight + (!isOddSheet ? gutter : 0);
    const usableW = Math.max(20, sheetW - leftPad - rightPad);
    const usableH = Math.max(20, sheetH - mTop - mBottom);
    const cellW = (usableW - gap * (cols - 1)) / cols;
    const cellH = (usableH - gap * (rows - 1)) / rows;

    const slice = images.slice(s * perSheet, (s + 1) * perSheet);
    for (let i = 0; i < slice.length; i++) {
      const imgItem = slice[i];
      const embedded =
        imgItem.mimeType === 'image/png'
          ? await outDoc.embedPng(imgItem.bytes)
          : await outDoc.embedJpg(imgItem.bytes);
      const row = Math.floor(i / cols);
      const col = i % cols;
      const cellX = leftPad + col * (cellW + gap);
      const cellY = sheetH - mTop - (row + 1) * cellH - row * gap;

      const scale = Math.min(cellW / embedded.width, cellH / embedded.height);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      const drawX = cellX + (cellW - drawW) / 2;
      const drawY = cellY + (cellH - drawH) / 2;

      sheet.drawImage(embedded, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });

      if (layout.drawBorder) {
        sheet.drawRectangle({
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
          borderColor: rgb(0.45, 0.45, 0.45),
          borderWidth: 0.75,
        });
      }
    }

    if (layout.showPageNumbers && font) {
      const label = `Sheet ${s + 1} / ${sheetCount}`;
      const size = 9;
      const tw = font.widthOfTextAtSize(label, size);
      sheet.drawText(label, {
        x: (sheetW - tw) / 2,
        y: mmToPt(Math.max(2.5, (layout.marginMm.bottom + 5) * 0.35)),
        size,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
    }
    if (layout.headerStamp?.trim() && font) {
      const stamp = layout.headerStamp.replace(/[^\x20-\x7E]/g, ' ').trim().slice(0, 80);
      if (stamp) {
        sheet.drawText(stamp, {
          x: leftPad,
          y: sheetH - mmToPt(Math.max(4.5, (layout.marginMm.top + 5) * 0.45)),
          size: 8.5,
          font,
          color: rgb(0.2, 0.2, 0.2),
        });
      }
    }
  }

  return { bytes: await outDoc.save({ useObjectStreams: true }), sheetCount };
}
