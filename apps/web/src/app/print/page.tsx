'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Printer,
  Share2,
  Upload,
} from 'lucide-react';
import { buildWhatsAppShareUrl, formatBytes } from '@studycraft/shared';
import { hasPdfMagicBytes, validatePdfFile } from '@studycraft/validation';
import {
  inspectPdf,
  validatePinCode,
  type PrintBinding,
  type PrintColorMode,
  type PrintPaperType,
  type PrintSides,
} from '@studycraft/pdf-engine';
import { downloadJson, downloadText, readFileAsUint8Array } from '@/lib/client-files';
import { useStudyCraft } from '@/components/StudyCraftProvider';

const PAPER_LABELS: Record<PrintPaperType, string> = {
  'standard-70gsm': 'Standard 70 GSM',
  'premium-80gsm': 'Premium 80 GSM',
  'thick-100gsm': 'Thick 100 GSM',
};

const BINDING_LABELS: Record<PrintBinding, string> = {
  loose: 'Loose Printed Sheets',
  staple: 'Corner Staple',
  'wire-spiral': 'Spiral / Wiro-Bound Notebook',
  'soft-cover': 'Custom Subject Notebook w/ Cover',
};

export default function PrintStudioPage() {
  const { toast, preferences } = useStudyCraft();
  const [studentName, setStudentName] = useState(
    preferences.displayName === 'Student' ? '' : preferences.displayName
  );
  const [subjectName, setSubjectName] = useState(preferences.defaultSubject ?? '');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [pageCount, setPageCount] = useState(40);
  const [copies, setCopies] = useState(1);
  const [colorMode, setColorMode] = useState<PrintColorMode>('bw');
  const [paperType, setPaperType] = useState<PrintPaperType>('standard-70gsm');
  const [sides, setSides] = useState<PrintSides>('double');
  const [binding, setBinding] = useState<PrintBinding>('wire-spiral');
  const [pinCode, setPinCode] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const pinStatus = useMemo(
    () => (pinCode.trim() ? validatePinCode(pinCode) : null),
    [pinCode]
  );

  const sheetsPerCopy = sides === 'double' ? Math.ceil(pageCount / 2) : pageCount;
  const totalSheets = sheetsPerCopy * copies;
  const totalPagesPrinted = pageCount * copies;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const check = validatePdfFile({ name: file.name, size: file.size, type: file.type });
      if (!check.valid) {
        toast(check.error ?? 'Invalid PDF.', 'error');
        return;
      }
      const bytes = await readFileAsUint8Array(file);
      if (!hasPdfMagicBytes(bytes)) {
        toast('File is not a valid PDF.', 'error');
        return;
      }
      const info = await inspectPdf(bytes);
      setFileName(file.name);
      setFileSize(bytes.byteLength);
      setPageCount(info.pageCount);
      toast(`Loaded "${file.name}" (${info.pageCount} pages) locally — not uploaded.`, 'success');
    } catch {
      toast('Could not inspect PDF.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const summaryText = [
    'STUDYCRAFT — Print Specification',
    `Document: ${fileName || 'No file attached'}`,
    studentName ? `Student: ${studentName}` : '',
    subjectName ? `Subject: ${subjectName}` : '',
    `Pages per copy: ${pageCount} | Copies: ${copies}`,
    `Total pages printed: ${totalPagesPrinted} | Sheets: ${sheetsPerCopy}/copy (${totalSheets} total)`,
    `Print Mode: ${colorMode === 'color' ? 'Colour' : 'Black & White'}`,
    `Sides: ${sides === 'double' ? 'Double-sided (duplex)' : 'Single-sided'}`,
    `Paper: ${PAPER_LABELS[paperType]}`,
    `Binding / Product: ${BINDING_LABELS[binding]}`,
    pinCode ? `Delivery PIN: ${pinCode}` : '',
    'Note: Confirm printing directly with your chosen print shop.',
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappDestination = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');
  const whatsappUrl = whatsappDestination
    ? `https://wa.me/${whatsappDestination}?text=${encodeURIComponent(summaryText)}`
    : buildWhatsAppShareUrl(summaryText);

  const requireConsentAndRun = (fn: () => void) => {
    if (!consentChecked) {
      toast('Please confirm the notice before sharing your print specification.', 'error');
      return;
    }
    fn();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Print Studio</h1>
        <p className="text-sm text-neutral-500">
          Prepare clean print specifications and sheet counts locally, then send them to any print shop. No payment or online checkout here.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="sc-card space-y-4 p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Printer className="h-5 w-5" /> Print Configuration
          </h2>

          <input ref={fileRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={handleUpload} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-300 px-4 py-5 text-sm font-medium transition hover:border-neutral-950 dark:border-neutral-700 dark:hover:border-white"
          >
            <Upload className="h-4 w-4" />
            {fileName
              ? `${fileName} (${pageCount} pg · ${formatBytes(fileSize)})`
              : 'Load PDF locally to count pages automatically'}
          </button>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Pages per Copy</label>
              <input
                type="number"
                min={1}
                max={5000}
                className="sc-input"
                value={pageCount}
                onChange={(e) => setPageCount(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Copies</label>
              <input
                type="number"
                min={1}
                max={100}
                className="sc-input"
                value={copies}
                onChange={(e) => setCopies(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Print Mode</label>
              <select
                className="sc-input"
                value={colorMode}
                onChange={(e) => setColorMode(e.target.value as PrintColorMode)}
              >
                <option value="bw">Black &amp; White</option>
                <option value="color">Colour</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Sides</label>
              <select
                className="sc-input"
                value={sides}
                onChange={(e) => setSides(e.target.value as PrintSides)}
              >
                <option value="double">Double-sided (duplex)</option>
                <option value="single">Single-sided</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Paper Type</label>
              <select
                className="sc-input"
                value={paperType}
                onChange={(e) => setPaperType(e.target.value as PrintPaperType)}
              >
                <option value="standard-70gsm">Standard 70 GSM</option>
                <option value="premium-80gsm">Premium 80 GSM</option>
                <option value="thick-100gsm">Thick 100 GSM</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Binding / Product</label>
              <select
                className="sc-input"
                value={binding}
                onChange={(e) => setBinding(e.target.value as PrintBinding)}
              >
                <option value="loose">Loose Printed Sheets</option>
                <option value="staple">Corner Staple</option>
                <option value="wire-spiral">Spiral / Wiro-Bound Notebook</option>
                <option value="soft-cover">Custom Subject Notebook w/ Cover</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Student Name (optional)</label>
              <input
                className="sc-input"
                placeholder="e.g., Tanya"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Subject (optional)</label>
              <input
                className="sc-input"
                placeholder="e.g., Organic Chemistry"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-neutral-500">Delivery PIN Code (optional format check)</label>
            <input
              className="sc-input"
              maxLength={6}
              placeholder="e.g., 400001"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
            />
            {pinStatus && (
              <p className="mt-1 text-[11px] text-neutral-500">{pinStatus.message}</p>
            )}
          </div>
        </div>

        {/* Summary & Handoff */}
        <div className="sc-card flex flex-col justify-between gap-4 p-6 lg:col-span-5">
          <div className="space-y-3">
            <h2 className="text-base font-bold">Print Specification Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Pages per copy</span>
                <span className="font-medium text-neutral-950 dark:text-white">{pageCount}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Copies</span>
                <span className="font-medium text-neutral-950 dark:text-white">{copies}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Total pages printed</span>
                <span className="font-medium text-neutral-950 dark:text-white">{totalPagesPrinted}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Mode</span>
                <span className="font-medium text-neutral-950 dark:text-white">
                  {colorMode === 'color' ? 'Colour' : 'Black & White'}
                </span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Sides</span>
                <span className="font-medium text-neutral-950 dark:text-white">
                  {sides === 'double' ? 'Double-sided' : 'Single-sided'}
                </span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Paper</span>
                <span className="font-medium text-neutral-950 dark:text-white">{PAPER_LABELS[paperType]}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Binding</span>
                <span className="font-medium text-neutral-950 dark:text-white">{BINDING_LABELS[binding]}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-3 text-lg font-bold dark:border-neutral-800">
                <span>Total Sheets</span>
                <span>{totalSheets}</span>
              </div>
            </div>

            <label className="mt-4 flex items-start gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs dark:border-neutral-800 dark:bg-neutral-900">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 rounded accent-neutral-900"
              />
              <span>
                I understand that sending my PDF or details to any external print shop happens outside StudyCraft under their own privacy policy.
              </span>
            </label>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() =>
                requireConsentAndRun(() => {
                  downloadText(summaryText, 'studycraft-print-spec.txt');
                  toast('Print specification downloaded!', 'success');
                })
              }
              className="sc-btn-primary w-full"
            >
              <Download className="h-4 w-4" /> Download Print Specification (.txt)
            </button>
            <button
              type="button"
              onClick={() =>
                requireConsentAndRun(() => {
                  downloadJson(
                    {
                      fileName,
                      studentName: studentName || undefined,
                      subjectName: subjectName || undefined,
                      spec: { pageCount, copies, colorMode, paperType, sides, binding, pinCode },
                      sheetsPerCopy,
                      totalSheets,
                      totalPagesPrinted,
                    },
                    'studycraft-print-spec.json'
                  );
                  toast('JSON specification downloaded!', 'success');
                })
              }
              className="sc-btn-secondary w-full"
            >
              Export JSON Specification
            </button>
            <button
              type="button"
              onClick={() =>
                requireConsentAndRun(() => {
                  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
                })
              }
              className="sc-btn-secondary w-full"
            >
              <Share2 className="h-4 w-4" /> Send Spec via WhatsApp to Print Shop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
