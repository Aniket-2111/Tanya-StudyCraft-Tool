'use client';

import React from 'react';
import Link from 'next/link';
import {
  Globe2,
  GraduationCap,
  Layers,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { APP_VERSION, SUPPORTED_LANGUAGES } from '@studycraft/shared';
import { useStudyCraft } from '@/components/StudyCraftProvider';

export default function AboutPage() {
  const { t } = useStudyCraft();

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div className="sc-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-950 dark:bg-neutral-900 text-white">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t.nav.about}</h1>
            <p className="text-xs text-neutral-500">Version {APP_VERSION} · Free, privacy-first, local-first student ecosystem</p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          STUDYCRAFT was built to help students and their friends study independently and together without mandatory accounts, subscription paywalls, ads, or a central database storing their personal academic life.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="sc-card space-y-2 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <ShieldCheck className="h-4 w-4 text-neutral-700" />
            Database-Free Architecture
          </h2>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Built with Next.js, React, TypeScript, Tailwind CSS, IndexedDB, PDF.js, and pdf-lib. There is no Supabase, Firebase, PostgreSQL, MySQL, or MongoDB behind your notes.
          </p>
        </div>

        <div className="sc-card space-y-2 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Smartphone className="h-4 w-4 text-neutral-700" />
            Web + Android Ecosystem
          </h2>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            The website deploys on Vercel with optional serverless AI routes. The companion Android app uses React Native + Expo with device-local storage and builds separately via Expo EAS.
          </p>
        </div>

        <div className="sc-card space-y-2 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Globe2 className="h-4 w-4 text-neutral-700" />
            Multilingual & Extensible
          </h2>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Currently supports {SUPPORTED_LANGUAGES.map((l) => `${l.name} (${l.nativeName})`).join(', ')}. Additional languages can be plugged into <code>@studycraft/shared</code> via <code>registerLanguage()</code>.
          </p>
        </div>

        <div className="sc-card space-y-2 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Layers className="h-4 w-4 text-neutral-700" />
            AI Cost Transparency
          </h2>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            StudyCraft never charges students. However, if the project owner enables the optional AI Tutor, external AI providers may charge API usage fees or enforce rate limits. We never promise unlimited free AI.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/dashboard" className="sc-btn-primary">Go to Dashboard</Link>
        <Link href="/privacy" className="sc-btn-secondary">Privacy & Backups</Link>
      </div>
    </div>
  );
}
