import { describe, expect, it } from 'vitest';
import {
  createSimpleTextPdf,
  exportNoteToPdf,
  extractPdfPages,
  inspectPdf,
  mergePdfs,
  optimizePdfLocally,
  parsePageRange,
  removePdfPages,
  reorderPdfPages,
  rotatePdfPages,
  splitPdfIntoSinglePages,
} from '@studycraft/pdf-engine';

describe('pdf-engine', () => {
  it('parses page ranges accurately and catches errors', () => {
    expect(parsePageRange('1-3, 5, 2', 6)).toEqual([0, 1, 2, 4]);
    expect(() => parsePageRange('10', 4)).toThrow(/out of range/i);
    expect(() => parsePageRange('4-2', 5)).toThrow(/Invalid/i);
  });

  it('merges, extracts, removes, reorders, rotates, splits, and optimizes PDFs', async () => {
    const pdfA = await createSimpleTextPdf(['Page A1', 'Page A2']);
    const pdfB = await createSimpleTextPdf(['Page B1']);

    const merged = await mergePdfs([pdfA, pdfB]);
    expect((await inspectPdf(merged)).pageCount).toBe(3);

    const extracted = await extractPdfPages(merged, [0, 2]);
    expect((await inspectPdf(extracted)).pageCount).toBe(2);

    const removed = await removePdfPages(merged, [1]);
    expect((await inspectPdf(removed)).pageCount).toBe(2);

    const reordered = await reorderPdfPages(merged, [2, 1, 0]);
    expect((await inspectPdf(reordered)).pageCount).toBe(3);

    const rotated = await rotatePdfPages(pdfA, 90, [0]);
    expect((await inspectPdf(rotated)).pageCount).toBe(2);

    const splits = await splitPdfIntoSinglePages(merged);
    expect(splits.length).toBe(3);

    const opt = await optimizePdfLocally(merged);
    expect(opt.newSize).toBeGreaterThan(0);
  });

  it('exports notes to valid PDF and flags non-WinAnsi Unicode fallback', async () => {
    const enRes = await exportNoteToPdf('Physics Notes', 'Force equals mass times acceleration.');
    expect((await inspectPdf(enRes.bytes)).pageCount).toBe(1);
    expect(enRes.usedUnicodeFallback).toBe(false);

    const hiRes = await exportNoteToPdf('नोट्स', 'प्रकाश संश्लेषण प्रक्रिया');
    expect((await inspectPdf(hiRes.bytes)).pageCount).toBe(1);
    expect(hiRes.usedUnicodeFallback).toBe(true);
  });
});
