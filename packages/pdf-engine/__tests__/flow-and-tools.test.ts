import { describe, expect, it } from 'vitest';
import { PDFDocument, rgb, degrees } from 'pdf-lib';
import {
  DEFAULT_FLOW_FILTERS,
  DEFAULT_FLOW_LAYOUT,
  DEFAULT_PRINT_RATE_CARD,
  addPageNumbersToPdf,
  addPdfMargins,
  applyImageFiltersToRgba,
  buildPrintOrderSummaryText,
  calculatePrintQuote,
  createSimpleTextPdf,
  cropPdfPages,
  detectBlankPageFromRgba,
  detectDarkSlideFromRgba,
  generateNotebookCoverPdf,
  imposeVectorPagesNUp,
  insertBlankPages,
  inspectPdf,
  resolveGridForNUp,
  resolvePaperPoints,
  validatePinCode,
  type NUpOption,
} from '@studycraft/pdf-engine';

async function makeMultiPagePdf(count: number, rotateDeg = 0): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < count; i++) {
    const p = doc.addPage([400, 300]);
    p.drawRectangle({ x: 0, y: 0, width: 400, height: 300, color: i % 2 === 0 ? rgb(0.1, 0.1, 0.15) : rgb(1, 1, 1) });
    if (rotateDeg) p.setRotation(degrees(rotateDeg));
  }
  return doc.save();
}

describe('flow studio pixel filters & slide detection', () => {
  it('detects dark slides and auto-inverts only dark buffers in smart mode', () => {
    const dark = new Uint8ClampedArray(20 * 20 * 4).fill(255);
    for (let i = 0; i < dark.length; i += 4) {
      dark[i] = 15;
      dark[i + 1] = 18;
      dark[i + 2] = 28;
    }
    expect(detectDarkSlideFromRgba(dark).isDark).toBe(true);
    const resDark = applyImageFiltersToRgba(dark, 20, 20, {
      ...DEFAULT_FLOW_FILTERS,
      smartDarkSlide: true,
    });
    expect(resDark.appliedInvert).toBe(true);
    expect(dark[0]).toBeGreaterThan(200);

    const light = new Uint8ClampedArray(20 * 20 * 4).fill(250);
    expect(detectDarkSlideFromRgba(light).isDark).toBe(false);
    const resLight = applyImageFiltersToRgba(light, 20, 20, {
      ...DEFAULT_FLOW_FILTERS,
      smartDarkSlide: true,
    });
    expect(resLight.appliedInvert).toBe(false);
  });

  it('applies B&W threshold, grayscale, sharpness, and blank page detection', () => {
    const white = new Uint8ClampedArray(20 * 20 * 4).fill(255);
    expect(detectBlankPageFromRgba(white).isBlank).toBe(true);

    const mixed = new Uint8ClampedArray(10 * 10 * 4).fill(255);
    for (let i = 0; i < mixed.length; i += 8) {
      mixed[i] = 40;
      mixed[i + 1] = 60;
      mixed[i + 2] = 120;
    }
    expect(detectBlankPageFromRgba(mixed).isBlank).toBe(false);
    applyImageFiltersToRgba(mixed, 10, 10, {
      ...DEFAULT_FLOW_FILTERS,
      blackAndWhite: true,
      bwThreshold: 150,
      sharpness: 30,
      contrast: 20,
      backgroundClear: 25,
    });
    expect(mixed[0] === 0 || mixed[0] === 255).toBe(true);
  });
});

describe('flow N-up imposition & vector editing', () => {
  it('supports 1, 2, 3, 4, 6, 8, 9, 10, 12, 16 pages per sheet, A3, arrangements, and covers', async () => {
    const pdf = await makeMultiPagePdf(16);
    const options: NUpOption[] = [1, 2, 3, 4, 6, 8, 9, 10, 12, 16];

    for (const nUp of options) {
      const g = resolveGridForNUp(nUp, 'landscape');
      expect(g.rows * g.cols).toBeGreaterThanOrEqual(nUp);
      const res = await imposeVectorPagesNUp(
        [pdf],
        Array.from({ length: 16 }, (_, i) => ({ pdfBytes: pdf, pageIndex: i })),
        { ...DEFAULT_FLOW_LAYOUT, nUp, orientation: 'landscape', paperSize: nUp === 9 ? 'a3' : 'a4', headerStamp: 'Aniket · Physics' }
      );
      expect(res.sheetCount).toBe(Math.ceil(16 / (g.rows * g.cols)));
      expect((await inspectPdf(res.bytes)).pageCount).toBe(res.sheetCount);
    }

    expect(resolveGridForNUp(3, 'landscape', undefined, 'horizontal')).toEqual({ rows: 1, cols: 3 });
    expect(resolveGridForNUp(3, 'portrait', undefined, 'vertical')).toEqual({ rows: 3, cols: 1 });
    expect(resolvePaperPoints('a3', 'portrait').width).toBeGreaterThan(resolvePaperPoints('a4', 'portrait').width);

    const cover = await generateNotebookCoverPdf({
      title: 'Thermodynamics',
      subject: 'Physics',
      studentName: 'Tanya',
      institution: 'Example College',
      style: 'bordered',
    });
    expect((await inspectPdf(cover)).pageCount).toBe(1);

    const custom = resolveGridForNUp(4, 'portrait', { rows: 3, cols: 3 });
    expect(custom).toEqual({ rows: 3, cols: 3 });
  });

  it('adds page numbers, crops pages, adds margins, and inserts blank pages', async () => {
    const pdf = await createSimpleTextPdf(['Slide 1', 'Slide 2', 'Slide 3']);

    const numbered = await addPageNumbersToPdf(pdf, { position: 'bottom-center' });
    expect((await inspectPdf(numbered)).pageCount).toBe(3);

    const cropped = await cropPdfPages(pdf, { top: 10, right: 10, bottom: 10, left: 10 });
    expect((await inspectPdf(cropped)).pageCount).toBe(3);

    const margined = await addPdfMargins(pdf, { top: 10, right: 10, bottom: 10, left: 10 }, 6);
    expect((await inspectPdf(margined)).pageCount).toBe(3);

    const blanksEnd = await insertBlankPages(pdf, { placement: 'end', count: 2 });
    expect((await inspectPdf(blanksEnd)).pageCount).toBe(5);

    const blanksBetween = await insertBlankPages(pdf, { placement: 'after-every', count: 1 });
    expect((await inspectPdf(blanksBetween)).pageCount).toBe(5);
  });
});

describe('print studio quotation & PIN validation', () => {
  it('calculates duplex sheets, paper surcharge, binding, and free delivery threshold', () => {
    const quote = calculatePrintQuote(
      {
        pageCount: 100,
        copies: 2,
        colorMode: 'bw',
        paperType: 'premium-80gsm',
        sides: 'double',
        binding: 'wire-spiral',
        pinCode: '400001',
      },
      DEFAULT_PRINT_RATE_CARD
    );
    expect(quote.sheetsPerCopy).toBe(50);
    expect(quote.totalSheets).toBe(100);
    expect(quote.bindingCost).toBe(90);
    expect(quote.isIllustrativeEstimate).toBe(true);

    const summary = buildPrintOrderSummaryText('notes.pdf', {
      pageCount: 100,
      copies: 2,
      colorMode: 'bw',
      paperType: 'premium-80gsm',
      sides: 'double',
      binding: 'wire-spiral',
      pinCode: '400001',
    }, quote);
    expect(summary).toContain('ESTIMATE');
    expect(validatePinCode('400001').validFormat).toBe(true);
    expect(validatePinCode('01234').validFormat).toBe(false);
  });
});
