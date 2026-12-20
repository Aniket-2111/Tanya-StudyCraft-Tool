'use client';

import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  FileText,
  Grid2x2,
  HelpCircle,
  Layers,
  NotebookPen,
  Printer,
  Share2,
  Timer,
  Wrench,
} from 'lucide-react';
import { useStudyCraft } from '@/components/StudyCraftProvider';

export default function HomePage() {
  const { t } = useStudyCraft();

  const tools = [
    { href: '/flow', icon: Grid2x2, title: 'FLOW Studio', desc: 'Convert dark slides to white, apply clean filters, reorder pages, and pack 1–16 per sheet.' },
    { href: '/tools-pdf', icon: Wrench, title: 'PDF Tools (18)', desc: 'Merge, split, compress, crop, rotate, extract, delete, margins, blanks, and image conversion.' },
    { href: '/print', icon: Printer, title: 'Print Studio', desc: 'Estimate print & binding costs with clear consent-gated external handoff.' },
    { href: '/notes', icon: NotebookPen, title: t.nav.notes, desc: 'Simple Markdown editor with local autosave, folders, tags, and PDF/MD export.' },
    { href: '/pdf', icon: FileText, title: t.nav.pdf, desc: 'Read, search, highlight, and bookmark PDFs stored directly on your device.' },
    { href: '/quizzes', icon: HelpCircle, title: t.nav.quizzes, desc: 'Practice MCQs, true/false, and short-answer tests with weak-topic tracking.' },
    { href: '/flashcards', icon: Layers, title: t.nav.flashcards, desc: 'Create flashcard decks and revise with known/difficult spaced intervals.' },
    { href: '/planner', icon: CalendarDays, title: t.nav.planner, desc: 'Manage daily tasks, weekly timetable, and upcoming exam countdowns.' },
    { href: '/rooms', icon: Timer, title: t.nav.rooms, desc: 'Simple Pomodoro timer and locally managed study sessions with goals.' },
    { href: '/shared', icon: Share2, title: t.nav.shared, desc: 'Share notes, quizzes, and decks via files, QR codes, or WhatsApp.' },
    { href: '/tools', icon: Wrench, title: t.nav.tools, desc: 'Scientific calculator, GPA calculator, word counter, unit converter, and citations.' },
    { href: '/privacy', icon: FileText, title: t.nav.privacy, desc: 'Inspect local storage usage, export backups, restore data, or erase everything.' },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:space-y-10 sm:py-10 lg:px-8 lg:py-14">
      {/* Simple monochrome hero */}
      <section className="border-b border-neutral-200 pb-10 dark:border-neutral-800">
        <p className="text-xs font-medium uppercase tracking-widest text-neutral-500">
          Free · Local-First · No Login
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight text-neutral-950 dark:text-white sm:text-5xl">
          Simple study &amp; PDF tools. All on your device.
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
          No accounts, no ads, no clutter, no student database. Open a tool and get straight to work in light or dark mode.
        </p>
        <div className="mt-7 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
          <Link href="/flow" className="sc-btn-primary px-5 py-2.5">
            Open FLOW Studio
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/tools-pdf" className="sc-btn-secondary px-5 py-2.5">
            18 PDF Tools
          </Link>
          <Link href="/print" className="sc-btn-secondary px-5 py-2.5">
            Print Studio
          </Link>
          <Link href="/dashboard" className="sc-btn-secondary px-5 py-2.5">
            {t.home.openDashboard}
          </Link>
        </div>
      </section>

      {/* Clean tool grid */}
      <section>
        <h2 className="mb-5 text-sm font-semibold uppercase tracking-wider text-neutral-500">
          All Tools
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="sc-card group flex flex-col justify-between p-5 hover:border-neutral-950 dark:hover:border-white"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-neutral-950 dark:text-white" />
                    <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {item.desc}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-neutral-500 group-hover:text-neutral-950 dark:group-hover:text-white">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
