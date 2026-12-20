'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, X } from 'lucide-react';
import { sanitizeFileName } from '@studycraft/shared';

interface QrModalProps {
  open: boolean;
  title: string;
  payload: string;
  subtitle?: string;
  onClose: () => void;
}

export function QrModal({ open, title, payload, subtitle, onClose }: QrModalProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!open || !payload) return;
    setError('');
    if (payload.length > 2200) {
      setDataUrl('');
      setError('This resource is too large for a single QR code. Share it as a downloadable file instead.');
      return;
    }
    QRCode.toDataURL(payload, {
      width: 280,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    })
      .then((url) => setDataUrl(url))
      .catch(() => setError('Could not generate QR code for this payload.'));
  }, [open, payload]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm">
      <div className="sc-card max-h-[90dvh] w-full max-w-sm overflow-y-auto p-5 animate-fade-in sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-neutral-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR dialog"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl bg-neutral-50 p-5 dark:bg-neutral-950">
          {error ? (
            <p className="text-center text-sm text-neutral-900 dark:text-neutral-400">{error}</p>
          ) : dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={dataUrl} alt={title} className="aspect-square w-full max-w-[240px] rounded-xl bg-white p-2 shadow-sm" />
          ) : (
            <p className="text-sm text-neutral-500">Generating QR code...</p>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          {dataUrl && (
            <a
              href={dataUrl}
              download={`${sanitizeFileName(title)}-qr.png`}
              className="sc-btn-primary"
            >
              <Download className="h-4 w-4" />
              Save QR PNG
            </a>
          )}
          <button type="button" onClick={onClose} className="sc-btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
