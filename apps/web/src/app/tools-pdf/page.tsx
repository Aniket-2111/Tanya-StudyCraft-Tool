'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, Wrench } from 'lucide-react';
import { PDF_TOOLS_CATALOG } from '@/lib/pdf-tools-catalog';

const CATEGORIES = ['All', 'Organise', 'Optimize & Visual', 'Convert', 'Study Utility'] as const;

export default function PdfToolsDirectoryPage() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('All');
  const filtered =
    cat === 'All' ? PDF_TOOLS_CATALOG : PDF_TOOLS_CATALOG.filter((t) => t.category === cat);

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="sc-badge bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Free • No Login • No Limits • Local-Only
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">PDF Tools</h1>
          <p className="text-sm text-slate-500">
            18 dedicated browser-side document utilities. Your PDFs never leave your device.
          </p>
        </div>
        <Link href="/flow" className="sc-btn-primary">
          Open FLOW Studio <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              cat === c
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tool) => (
          <Link
            key={tool.slug}
            href={`/tools-pdf/${tool.slug}`}
            className="sc-card group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-700"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                  <Wrench className="h-4 w-4" />
                </div>
                <span className="sc-badge bg-slate-100 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {tool.modeLabel}
                </span>
              </div>
              <h2 className="mt-3 text-base font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                {tool.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{tool.description}</p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Launch Tool <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
