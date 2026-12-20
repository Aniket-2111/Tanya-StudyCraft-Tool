import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { mmToPt } from './imposition';

export type PageNumberPosition =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'top-right';

export async function addPageNumbersToPdf(
  bytes: Uint8Array,
  options: {
    position?: PageNumberPosition;
    format?: 'number' | 'page-of-total';
    startNumber?: number;
    fontSize?: number;
    marginMm?: number;
  } = {}
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;
  const position = options.position ?? 'bottom-center';
  const format = options.format ?? 'page-of-total';
  const startNumber = options.startNumber ?? 1;
  const fontSize = options.fontSize ?? 10;
  const margin = mmToPt(options.marginMm ?? 8);

  pages.forEach((page, i) => {
    const { width, height } = page.getSize();
    const num = startNumber + i;
    const text = format === 'number' ? `${num}` : `Page ${num} of ${startNumber + total - 1}`;
    const textW = font.widthOfTextAtSize(text, fontSize);

    let x = (width - textW) / 2;
    let y = margin;

    if (position === 'bottom-right') {
      x = width - textW - margin;
    } else if (position === 'bottom-left') {
      x = margin;
    } else if (position === 'top-center') {
      y = height - margin - fontSize;
    } else if (position === 'top-right') {
      x = width - textW - margin;
      y = height - margin - fontSize;
    }

    page.drawText(text, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.25, 0.29, 0.36),
    });
  });

  return doc.save({ useObjectStreams: true });
}

export async function cropPdfPages(
  bytes: Uint8Array,
  trimMm: { top: number; right: number; bottom: number; left: number }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  const t = mmToPt(Math.max(0, trimMm.top));
  const r = mmToPt(Math.max(0, trimMm.right));
  const b = mmToPt(Math.max(0, trimMm.bottom));
  const l = mmToPt(Math.max(0, trimMm.left));

  for (const page of doc.getPages()) {
    const box = page.getMediaBox();
    const newW = box.width - l - r;
    const newH = box.height - t - b;
    if (newW < 20 || newH < 20) {
      throw new Error('Crop margins are too large for the page dimensions.');
    }
    page.setCropBox(box.x + l, box.y + b, newW, newH);
    page.setMediaBox(box.x + l, box.y + b, newW, newH);
  }

  return doc.save({ useObjectStreams: true });
}

export async function addPdfMargins(
  bytes: Uint8Array,
  marginMm: { top: number; right: number; bottom: number; left: number },
  bindingGutterMm = 0
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  const top = mmToPt(Math.max(0, marginMm.top));
  const right = mmToPt(Math.max(0, marginMm.right));
  const bottom = mmToPt(Math.max(0, marginMm.bottom));
  const left = mmToPt(Math.max(0, marginMm.left));
  const gutter = mmToPt(Math.max(0, bindingGutterMm));

  const pages = src.getPages();
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const embedded = await out.embedPage(p);
    const isOdd = i % 2 === 0;
    const padL = left + (isOdd ? gutter : 0);
    const padR = right + (!isOdd ? gutter : 0);
    const newW = embedded.width + padL + padR;
    const newH = embedded.height + top + bottom;

    const newPage = out.addPage([newW, newH]);
    newPage.drawPage(embedded, {
      x: padL,
      y: bottom,
      width: embedded.width,
      height: embedded.height,
    });
  }

  return out.save({ useObjectStreams: true });
}

export type BlankPagePlacement = 'end' | 'start' | 'after-every' | 'after-page';

export async function insertBlankPages(
  bytes: Uint8Array,
  options: {
    placement: BlankPagePlacement;
    count?: number;
    afterPageOneBased?: number;
  }
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  const total = src.getPageCount();
  const count = Math.max(1, Math.min(20, options.count ?? 1));
  const refSize = src.getPage(0).getSize();

  const appendBlanks = (n: number, size: { width: number; height: number }) => {
    for (let k = 0; k < n; k++) {
      out.addPage([size.width, size.height]);
    }
  };

  if (options.placement === 'start') {
    appendBlanks(count, refSize);
  }

  const copied = await out.copyPages(src, src.getPageIndices());
  for (let i = 0; i < total; i++) {
    out.addPage(copied[i]);
    const size = copied[i].getSize();
    if (options.placement === 'after-every' && i < total - 1) {
      appendBlanks(count, size);
    } else if (
      options.placement === 'after-page' &&
      options.afterPageOneBased === i + 1
    ) {
      appendBlanks(count, size);
    }
  }

  if (options.placement === 'end') {
    appendBlanks(count, src.getPage(total - 1).getSize());
  }

  return out.save({ useObjectStreams: true });
}

export interface NotebookCoverInput {
  title: string;
  subject: string;
  studentName: string;
  institution?: string;
  course?: string;
  semester?: string;
  style?: 'minimal' | 'bordered' | 'dark';
}

/**
 * Generates a crisp printable A4 notebook cover PDF locally via pdf-lib.
 */
export async function generateNotebookCoverPdf(
  input: NotebookCoverInput
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4 portrait
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);

  const safe = (s?: string) => (s ?? '').replace(/[^\x20-\x7E]/g, ' ').trim();
  const isDark = input.style === 'dark';
  const bg = isDark ? rgb(0.06, 0.06, 0.06) : rgb(1, 1, 1);
  const fg = isDark ? rgb(0.98, 0.98, 0.98) : rgb(0.05, 0.05, 0.05);
  const muted = isDark ? rgb(0.7, 0.7, 0.7) : rgb(0.38, 0.38, 0.38);

  page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: bg });

  if (input.style === 'bordered' || isDark) {
    page.drawRectangle({
      x: 34,
      y: 34,
      width: 595.28 - 68,
      height: 841.89 - 68,
      borderColor: fg,
      borderWidth: 2,
    });
  }

  const inst = safe(input.institution) || 'STUDYCRAFT NOTEBOOK';
  page.drawText(inst.toUpperCase(), { x: 60, y: 745, size: 11, font: bold, color: muted });

  page.drawLine({ start: { x: 60, y: 725 }, end: { x: 535, y: 725 }, thickness: 1, color: fg });

  const subject = safe(input.subject) || 'SUBJECT';
  page.drawText(subject.toUpperCase(), { x: 60, y: 640, size: 14, font: bold, color: muted });

  const title = (safe(input.title) || 'Study Notes').slice(0, 60);
  page.drawText(title, { x: 60, y: 585, size: 32, font: bold, color: fg });

  const courseLine = [safe(input.course), safe(input.semester)].filter(Boolean).join('  ·  ');
  if (courseLine) {
    page.drawText(courseLine, { x: 60, y: 540, size: 13, font: reg, color: muted });
  }

  page.drawLine({ start: { x: 60, y: 170 }, end: { x: 535, y: 170 }, thickness: 1, color: muted });
  page.drawText('PREPARED BY', { x: 60, y: 140, size: 9, font: bold, color: muted });
  page.drawText(safe(input.studentName) || 'Student', { x: 60, y: 112, size: 18, font: bold, color: fg });
  page.drawText('Created locally with STUDYCRAFT', { x: 60, y: 66, size: 9, font: reg, color: muted });

  return doc.save({ useObjectStreams: true });
}
