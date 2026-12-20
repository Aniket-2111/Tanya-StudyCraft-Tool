'use client';

import {
  applyImageFiltersToRgba,
  detectBlankPageFromRgba,
  detectDarkSlideFromRgba,
  type FlowFilterSettings,
} from '@studycraft/pdf-engine';

type PdfJsModule = typeof import('pdfjs-dist');
type PdfDocProxy = Awaited<ReturnType<PdfJsModule['getDocument']>['promise']>;

export async function loadPdfProxy(bytes: Uint8Array): Promise<PdfDocProxy> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  return pdfjs.getDocument({ data: bytes.slice() }).promise;
}

export async function renderPdfPageToCanvas(
  proxy: PdfDocProxy,
  pageOneBased: number,
  options: { scale?: number; rotationDelta?: number; filters?: FlowFilterSettings } = {}
): Promise<{
  canvas: HTMLCanvasElement;
  dataUrl: string;
  isDarkSlide: boolean;
  isBlank: boolean;
  appliedInvert: boolean;
}> {
  const page = await proxy.getPage(pageOneBased);
  const scale = options.scale ?? 0.5;
  const baseRot = page.rotate || 0;
  const rotation = (baseRot + (options.rotationDelta ?? 0) + 360) % 360;
  const viewport = page.getViewport({ scale, rotation });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not initialize canvas 2D context.');

  // Fill white base so transparent PDFs don't turn black on JPEG export
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const isDarkSlide = detectDarkSlideFromRgba(imgData.data).isDark;
  const isBlank = detectBlankPageFromRgba(imgData.data).isBlank;
  let appliedInvert = false;

  if (options.filters) {
    const res = applyImageFiltersToRgba(
      imgData.data,
      canvas.width,
      canvas.height,
      options.filters
    );
    appliedInvert = res.appliedInvert;
    ctx.putImageData(imgData, 0, 0);
  }

  return {
    canvas,
    dataUrl: canvas.toDataURL('image/png'),
    isDarkSlide,
    isBlank,
    appliedInvert,
  };
}

export function canvasToBytes(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/jpeg',
  quality = 0.9
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode canvas image.'));
          return;
        }
        resolve(new Uint8Array(await blob.arrayBuffer()));
      },
      mimeType,
      quality
    );
  });
}

export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}
