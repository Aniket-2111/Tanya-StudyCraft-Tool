'use client';

import { sanitizeFileName } from '@studycraft/shared';

export function downloadBytes(bytes: Uint8Array, fileName: string, mimeType: string): void {
  const safeName = sanitizeFileName(fileName);
  const blob = new Blob([bytes.slice()], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(content: string, fileName: string, mimeType = 'text/plain;charset=utf-8'): void {
  const bytes = new TextEncoder().encode(content);
  downloadBytes(bytes, fileName, mimeType);
}

export function downloadJson(data: unknown, fileName: string): void {
  downloadText(JSON.stringify(data, null, 2), fileName, 'application/json;charset=utf-8');
}

export async function shareContentOrDownload(options: {
  title: string;
  text: string;
  file?: { bytes: Uint8Array; name: string; mimeType: string };
}): Promise<'shared' | 'copied' | 'downloaded'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      if (options.file && typeof File !== 'undefined') {
        const f = new File([options.file.bytes.slice()], sanitizeFileName(options.file.name), {
          type: options.file.mimeType,
        });
        if (!navigator.canShare || navigator.canShare({ files: [f] })) {
          await navigator.share({ title: options.title, text: options.text, files: [f] });
          return 'shared';
        }
      }
      await navigator.share({ title: options.title, text: options.text });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  if (options.file) {
    downloadBytes(options.file.bytes, options.file.name, options.file.mimeType);
    return 'downloaded';
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(options.text);
    return 'copied';
  }

  downloadText(options.text, `${options.title}.txt`);
  return 'downloaded';
}

export async function readFileAsUint8Array(file: File): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  return new Uint8Array(buf);
}

export async function readFileAsText(file: File): Promise<string> {
  return file.text();
}
