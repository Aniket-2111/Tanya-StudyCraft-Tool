'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookMarked,
  BrainCircuit,
  CalendarDays,
  FileText,
  FolderKanban,
  GraduationCap,
  Grid2x2,
  HelpCircle,
  Home,
  Info,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  NotebookPen,
  Printer,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  Sun,
  Timer,
  Wrench,
  X,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '@studycraft/shared';
import { useStudyCraft } from './StudyCraftProvider';
import { ErrorBoundary } from './ErrorBoundary';

interface NavEntry {
  href: string;
  label?: string;
  key?: keyof ReturnType<typeof useStudyCraft>['t']['nav'];
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'study' | 'collab' | 'system';
}

const NAV_ITEMS: NavEntry[] = [
  { href: '/', key: 'home', icon: Home, group: 'core' },
  { href: '/dashboard', key: 'dashboard', icon: LayoutDashboard, group: 'core' },
  { href: '/flow', label: 'FLOW Studio', icon: Grid2x2, group: 'core' },
  { href: '/tools-pdf', label: 'PDF Tools (18)', icon: Wrench, group: 'core' },
  { href: '/print', label: 'Print Studio', icon: Printer, group: 'core' },
  { href: '/tutor', key: 'tutor', icon: BrainCircuit, group: 'core' },
  { href: '/notes', key: 'notes', icon: NotebookPen, group: 'study' },
  { href: '/pdf', key: 'pdf', icon: FileText, group: 'study' },
  { href: '/subjects', key: 'subjects', icon: FolderKanban, group: 'study' },
  { href: '/planner', key: 'planner', icon: CalendarDays, group: 'study' },
  { href: '/quizzes', key: 'quizzes', icon: HelpCircle, group: 'study' },
  { href: '/flashcards', key: 'flashcards', icon: Layers, group: 'study' },
  { href: '/rooms', key: 'rooms', icon: Timer, group: 'collab' },
  { href: '/shared', key: 'shared', icon: Share2, group: 'collab' },
  { href: '/tools', key: 'tools', icon: Wrench, group: 'collab' },
  { href: '/download', label: 'Android App', icon: Smartphone, group: 'system' },
  { href: '/settings', key: 'settings', icon: Settings, group: 'system' },
  { href: '/privacy', key: 'privacy', icon: ShieldCheck, group: 'system' },
  { href: '/about', key: 'about', icon: Info, group: 'system' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t, preferences, resolvedTheme, setLanguage, setTheme } = useStudyCraft();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = pathname === '/';

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Primary navigation">
      {(['core', 'study', 'collab', 'system'] as const).map((group) => {
        const items = NAV_ITEMS.filter((item) => item.group === group);
        const label =
          group === 'core'
            ? 'Start'
            : group === 'study'
            ? 'Workspace'
            : group === 'collab'
            ? 'Together & Tools'
            : 'System';
        return (
          <div key={group} className="pb-2">
            <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {label}
            </p>
            {items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label ?? (item.key ? t.nav[item.key] : '')}</span>
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-500 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <Link href="/" className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
              STUDYCRAFT
            </Link>
            <p className="truncate text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
              {t.common.localOnly}
            </p>
          </div>
        </div>
        {renderLinks()}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{t.common.noAccountRequired}</span>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-teal-500 text-white">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <span className="font-bold tracking-tight">STUDYCRAFT</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/85 lg:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <BookMarked className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span className="font-bold tracking-tight">STUDYCRAFT</span>
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              <span className="sc-badge bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.privacyBadge}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Select language"
              value={preferences.language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label={resolvedTheme === 'dark' ? t.common.lightMode : t.common.darkMode}
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className={`flex-1 pb-20 lg:pb-6 ${isHome ? '' : 'px-4 py-5 lg:px-8 lg:py-6'}`}>
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>

        <footer className="mb-14 border-t border-slate-200/80 px-6 py-4 text-xs text-slate-500 dark:border-slate-800 lg:mb-0">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span>STUDYCRAFT — Free, local-first student PDF &amp; learning ecosystem</span>
            <div className="flex flex-wrap gap-3">
              <Link href="/pricing" className="hover:text-indigo-600 dark:hover:text-indigo-400">Free Access</Link>
              <Link href="/faq" className="hover:text-indigo-600 dark:hover:text-indigo-400">FAQ</Link>
              <Link href="/privacy" className="hover:text-indigo-600 dark:hover:text-indigo-400">Privacy</Link>
              <Link href="/terms" className="hover:text-indigo-600 dark:hover:text-indigo-400">Terms</Link>
              <Link href="/contact" className="hover:text-indigo-600 dark:hover:text-indigo-400">Contact</Link>
              <Link href="/support" className="hover:text-indigo-600 dark:hover:text-indigo-400">Support</Link>
              <Link href="/download" className="hover:text-indigo-600 dark:hover:text-indigo-400">Android App</Link>
            </div>
          </div>
        </footer>

        {/* Mobile quick bottom navigation */}
        <nav
          aria-label="Quick mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
        >
          {[
            { href: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
            { href: '/notes', label: t.nav.notes, icon: NotebookPen },
            { href: '/pdf', label: t.nav.pdf, icon: FileText },
            { href: '/quizzes', label: t.nav.quizzes, icon: HelpCircle },
            { href: '/tools', label: t.nav.tools, icon: Wrench },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="max-w-full truncate px-1">{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
