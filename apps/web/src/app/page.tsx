'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  FileText,
  HelpCircle,
  Layers,
  Lock,
  NotebookPen,
  Share2,
  ShieldCheck,
  Sparkles,
  Timer,
  Wrench,
} from 'lucide-react';
import { useStudyCraft } from '@/components/StudyCraftProvider';

export default function HomePage() {
  const { t } = useStudyCraft();

  const features = [
    { href: '/notes', icon: NotebookPen, title: t.nav.notes, desc: 'Rich markdown editor, autosave, folders, tags, and instant PDF/MD export.', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' },
    { href: '/pdf', icon: FileText, title: t.nav.pdf, desc: 'Read, search, highlight, bookmark, merge, split, rotate, reorder, and convert images to PDF locally.', color: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' },
    { href: '/quizzes', icon: HelpCircle, title: t.nav.quizzes, desc: 'MCQs, true/false, short-answer, timed tests, weak-topic insights, and offline note extraction.', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
    { href: '/flashcards', icon: Layers, title: t.nav.flashcards, desc: 'Custom decks with spaced revision tracking, known/difficult states, and easy friend sharing.', color: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
    { href: '/planner', icon: CalendarDays, title: t.nav.planner, desc: 'Daily & weekly timetable, tasks, assignments, exam countdowns, and revision reminders.', color: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300' },
    { href: '/rooms', icon: Timer, title: t.nav.rooms, desc: 'Focused Pomodoro & locally managed study sessions with goals and shareable friend invites.', color: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' },
    { href: '/shared', icon: Share2, title: t.nav.shared, desc: 'Build resource packs, generate QR codes, and share via WhatsApp or downloadable files.', color: 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300' },
    { href: '/tutor', icon: BrainCircuit, title: t.nav.tutor, desc: 'Optional AI assistant with explicit consent before sending any prompt or snippet.', color: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300' },
    { href: '/tools', icon: Wrench, title: t.nav.tools, desc: 'Safe scientific calculator, GPA/CGPA, unit converter, citations, timers, and word counter.', color: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  ];

  return (
    <div className="space-y-10 pb-10">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-indigo-600 via-indigo-700 to-teal-600 px-6 py-14 text-white dark:border-slate-800 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium backdrop-blur">
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
            {t.privacyBadge}
          </div>
          <h1 className="mt-5 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            {t.home.heroTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-indigo-100 sm:text-lg">
            {t.home.heroSubtitle}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
            >
              {t.home.openDashboard}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/notes"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <NotebookPen className="h-4 w-4" />
              {t.home.openNotes}
            </Link>
            <Link
              href="/pdf"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <FileText className="h-4 w-4" />
              {t.home.openPdf}
            </Link>
          </div>
        </div>
      </section>

      {/* Privacy guarantee strip */}
      <section className="mx-auto max-w-5xl px-4 lg:px-8">
        <div className="sc-card flex flex-col gap-4 border-emerald-200/80 bg-emerald-50/70 p-6 dark:border-emerald-900/60 dark:bg-emerald-950/30 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t.home.noLoginTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                {t.home.noLoginDesc}
              </p>
            </div>
          </div>
          <Link href="/privacy" className="sc-btn-secondary shrink-0">
            Privacy Details
          </Link>
        </div>
      </section>

      {/* Feature grid */}
      <section className="mx-auto max-w-5xl px-4 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Everything you need to study well</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Built for school, college, university, and competitive exam students in English, Hindi, and Marathi.
            </p>
          </div>
          <Sparkles className="hidden h-6 w-6 text-indigo-500 sm:block" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="sc-card group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-700"
              >
                <div>
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3.5 text-base font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  Open <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
