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
          <span className="sc-badge bg-neutral-100 text-neutral-900 dark:bg-neutral-900/60 dark:text-neutral-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Free • No Login • No Limits • Local-Only
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">PDF Tools</h1>
          <p className="text-sm text-neutral-500">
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
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'border border-neutral-200 bg-white text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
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
            className="sc-card group flex flex-col justify-between p-5 transition hover:border-neutral-950 dark:hover:border-white"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-900 dark:bg-neutral-900/60 dark:text-neutral-400">
                  <Wrench className="h-4 w-4" />
                </div>
                <span className="sc-badge bg-neutral-100 text-[10px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                  {tool.modeLabel}
                </span>
              </div>
              <h2 className="mt-3 text-base font-semibold group-hover:text-neutral-900 dark:group-hover:text-neutral-400">
                {tool.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">{tool.description}</p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-neutral-500 group-hover:text-neutral-950 dark:group-hover:text-white">
              Open <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
