'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Printer,
  Share2,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { buildWhatsAppShareUrl, formatBytes } from '@studycraft/shared';
import { hasPdfMagicBytes, validatePdfFile } from '@studycraft/validation';
import {
  DEFAULT_PRINT_RATE_CARD,
  buildPrintOrderSummaryText,
  calculatePrintQuote,
  inspectPdf,
  validatePinCode,
  type PrintBinding,
  type PrintColorMode,
  type PrintPaperType,
  type PrintSides,
} from '@studycraft/pdf-engine';
import { downloadJson, downloadText, readFileAsUint8Array } from '@/lib/client-files';
import { useStudyCraft } from '@/components/StudyCraftProvider';

export default function PrintStudioPage() {
  const { toast, preferences } = useStudyCraft();
  const [studentName, setStudentName] = useState(preferences.displayName === 'Student' ? '' : preferences.displayName);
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

  const quote = useMemo(
    () =>
      calculatePrintQuote(
        { pageCount, copies, colorMode, paperType, sides, binding, pinCode },
        DEFAULT_PRINT_RATE_CARD
      ),
    [pageCount, copies, colorMode, paperType, sides, binding, pinCode]
  );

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
      toast(`Inspecting "${file.name}" (${info.pageCount} pages) locally — not uploaded.`, 'success');
    } catch {
      toast('Could not inspect PDF.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const summaryText = buildPrintOrderSummaryText(
    fileName || 'Sample Estimate (no file attached)',
    { pageCount, copies, colorMode, paperType, sides, binding, pinCode },
    quote
  ) + (studentName || subjectName ? `\nStudent: ${studentName || 'Student'}${subjectName ? ` | Subject: ${subjectName}` : ''}` : '');

  const whatsappDestination = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');
  const whatsappUrl = whatsappDestination
    ? `https://wa.me/${whatsappDestination}?text=${encodeURIComponent(summaryText)}`
    : buildWhatsAppShareUrl(summaryText);

  const requireConsentAndRun = (fn: () => void) => {
    if (!consentChecked) {
      toast('Please confirm the external fulfilment disclosure before exporting a print handoff.', 'error');
      return;
    }
    fn();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div>
        <span className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900/60 dark:text-neutral-400">
          <ShieldAlert className="h-3.5 w-3.5" />
          Separate from Local-Only FLOW &amp; TOOLS
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Print Studio</h1>
        <p className="text-sm text-neutral-500">
          Estimate printing specs, sheet counts, and binding costs — then hand off transparently to your chosen print shop or future authorised provider.
        </p>
      </div>

      {/* Critical Privacy Exception Banner */}
      <div className="sc-card flex items-start gap-3 border-neutral-300 bg-neutral-100/70 p-4 text-xs text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900/30 dark:text-neutral-200">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-neutral-900" />
        <div className="space-y-1">
          <p className="font-semibold">Honest Quotation &amp; No Fake Checkout Notice</p>
          <p>
            No live print-fulfilment vendor is configured on this deployment. Prices shown below are{' '}
            <strong>configurable illustrative estimates</strong> (INR) — live carrier serviceability, checkout payment, and order tracking require an authorised external fulfilment provider. StudyCraft stores <strong>zero</strong> print PDFs, addresses, or orders in any database.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="sc-card space-y-4 p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Printer className="h-5 w-5 text-neutral-900" /> Print Configuration
          </h2>

          <input ref={fileRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={handleUpload} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-300 px-4 py-5 text-sm font-medium transition hover:border-neutral-700 dark:border-neutral-700"
          >
            <Upload className="h-4 w-4 text-neutral-700" />
            {fileName ? `${fileName} (${pageCount} pg · ${formatBytes(fileSize)})` : 'Load PDF locally to count pages automatically'}
          </button>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Pages per Copy</label>
              <input type="number" min={1} max={5000} className="sc-input" value={pageCount} onChange={(e) => setPageCount(Math.max(1, Number(e.target.value) || 1))} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Copies</label>
              <input type="number" min={1} max={100} className="sc-input" value={copies} onChange={(e) => setCopies(Math.max(1, Number(e.target.value) || 1))} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Print Mode</label>
              <select className="sc-input" value={colorMode} onChange={(e) => setColorMode(e.target.value as PrintColorMode)}>
                <option value="bw">Black &amp; White (Est. ₹{DEFAULT_PRINT_RATE_CARD.bwPerPage}/pg)</option>
                <option value="color">Colour (Est. ₹{DEFAULT_PRINT_RATE_CARD.colorPerPage}/pg)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Sides</label>
              <select className="sc-input" value={sides} onChange={(e) => setSides(e.target.value as PrintSides)}>
                <option value="double">Double-sided (duplex, 10% est. savings)</option>
                <option value="single">Single-sided</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Paper Type</label>
              <select className="sc-input" value={paperType} onChange={(e) => setPaperType(e.target.value as PrintPaperType)}>
                <option value="standard-70gsm">Standard 70 GSM</option>
                <option value="premium-80gsm">Premium 80 GSM (+₹0.50/sheet)</option>
                <option value="thick-100gsm">Thick 100 GSM (+₹1.20/sheet)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Student Name (optional)</label>
              <input className="sc-input" placeholder="e.g., Tanya" value={studentName} onChange={(e) => setStudentName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Subject (optional)</label>
              <input className="sc-input" placeholder="e.g., Organic Chemistry" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Binding / Product</label>
              <select className="sc-input" value={binding} onChange={(e) => setBinding(e.target.value as PrintBinding)}>
                <option value="loose">Loose Printed Sheets (₹0)</option>
                <option value="staple">Corner Staple (₹15/copy)</option>
                <option value="wire-spiral">Spiral / Wiro-Bound Notebook (₹45/copy)</option>
                <option value="soft-cover">Custom Subject Notebook w/ Cover (₹85/copy)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-neutral-500">Delivery PIN Code (format check only)</label>
            <input className="sc-input" maxLength={6} placeholder="e.g., 400001" value={pinCode} onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))} />
            {pinStatus && (
              <p className={`mt-1 text-[11px] ${pinStatus.validFormat ? 'text-neutral-900 dark:text-neutral-400' : 'text-neutral-700'}`}>
                {pinStatus.message}
              </p>
            )}
          </div>
        </div>

        {/* Summary & Handoff */}
        <div className="sc-card flex flex-col justify-between gap-4 p-6 lg:col-span-5">
          <div className="space-y-3">
            <h2 className="text-base font-bold">Illustrative Cost Estimate</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Sheets needed</span>
                <span className="font-medium">{quote.sheetsPerCopy}/copy ({quote.totalSheets} total)</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Printing ({quote.totalPagesPrinted} pages)</span>
                <span>₹{quote.printCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Paper upgrade</span>
                <span>₹{quote.paperCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Binding ({copies}×)</span>
                <span>₹{quote.bindingCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <span>Delivery (free above ₹{DEFAULT_PRINT_RATE_CARD.freeDeliveryAbove})</span>
                <span>{quote.deliveryFee === 0 ? 'Free' : `₹${quote.deliveryFee.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-3 text-lg font-bold dark:border-neutral-800">
                <span>Estimated Total</span>
                <span className="text-neutral-900 dark:text-neutral-400">₹{quote.totalEstimate.toFixed(2)}</span>
              </div>
            </div>

            <label className="mt-4 flex items-start gap-2 rounded-xl bg-neutral-50 p-3 text-xs dark:bg-neutral-800/60">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 rounded accent-neutral-900"
              />
              <span>
                I understand that sending my PDF or delivery details to any external print shop or provider happens outside StudyCraft under that provider&apos;s own privacy policy.
              </span>
            </label>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() =>
                requireConsentAndRun(() => {
                  downloadText(summaryText, 'studycraft-print-quote.txt');
                  toast('Order specification downloaded!', 'success');
                })
              }
              className="sc-btn-primary w-full"
            >
              <Download className="h-4 w-4" /> Download Order Specification (.txt)
            </button>
            <button
              type="button"
              onClick={() =>
                requireConsentAndRun(() => {
                  downloadJson({ fileName, spec: { pageCount, copies, colorMode, paperType, sides, binding, pinCode }, quote }, 'studycraft-print-quote.json');
                  toast('JSON handoff downloaded!', 'success');
                })
              }
              className="sc-btn-secondary w-full"
            >
              Export JSON Handoff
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
