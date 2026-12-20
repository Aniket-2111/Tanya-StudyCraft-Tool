'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  CalendarDays,
  FileText,
  FolderKanban,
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
  Sun,
  Timer,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '@studycraft/shared';
import { useStudyCraft } from './StudyCraftProvider';
import { ErrorBoundary } from './ErrorBoundary';
import { StudentProfileModal } from './StudentProfileModal';
import { BrandLogo } from './BrandLogo';

interface NavEntry {
  href: string;
  label?: string;
  key?: keyof ReturnType<typeof useStudyCraft>['t']['nav'];
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'study' | 'collab' | 'system';
}

const NAV_ITEMS: NavEntry[] = [
  // Most-used core workflow right at the top
  { href: '/flow', label: 'FLOW Studio', icon: Grid2x2, group: 'core' },
  { href: '/tools-pdf', label: 'PDF Tools (18)', icon: Wrench, group: 'core' },
  { href: '/print', label: 'Print Studio', icon: Printer, group: 'core' },
  { href: '/pdf', label: 'My Documents', icon: FileText, group: 'core' },
  { href: '/cover', label: 'Notebook Cover', icon: BookOpen, group: 'core' },
  { href: '/notes', key: 'notes', icon: NotebookPen, group: 'core' },
  { href: '/dashboard', key: 'dashboard', icon: LayoutDashboard, group: 'core' },
  { href: '/', key: 'home', icon: Home, group: 'core' },
  // Study workspace
  { href: '/subjects', key: 'subjects', icon: FolderKanban, group: 'study' },
  { href: '/planner', key: 'planner', icon: CalendarDays, group: 'study' },
  { href: '/quizzes', key: 'quizzes', icon: HelpCircle, group: 'study' },
  { href: '/flashcards', key: 'flashcards', icon: Layers, group: 'study' },
  { href: '/rooms', key: 'rooms', icon: Timer, group: 'collab' },
  { href: '/shared', key: 'shared', icon: Share2, group: 'collab' },
  { href: '/tools', key: 'tools', icon: Wrench, group: 'collab' },
  // System & help
  { href: '/help', label: 'Help & Guide', icon: HelpCircle, group: 'system' },
  { href: '/settings', key: 'settings', icon: Settings, group: 'system' },
  { href: '/privacy', key: 'privacy', icon: ShieldCheck, group: 'system' },
  { href: '/about', key: 'about', icon: Info, group: 'system' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t, preferences, resolvedTheme, setLanguage, setTheme } = useStudyCraft();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isHome = pathname === '/';

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Primary navigation">
      {(['core', 'study', 'collab', 'system'] as const).map((group) => {
        const items = NAV_ITEMS.filter((item) => item.group === group);
        const label =
          group === 'core'
            ? 'Main'
            : group === 'study'
            ? 'Study'
            : group === 'collab'
            ? 'Share & Tools'
            : 'System';
        return (
          <div key={group} className="pb-2">
            <p className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              {label}
            </p>
            {items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white'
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
    <div className="flex min-h-screen bg-white text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950 lg:flex">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
          <Link href="/" className="flex items-center gap-2.5 text-sm font-extrabold tracking-widest text-neutral-950 dark:text-white">
            <BrandLogo className="h-7 w-7" />
            <span>STUDYCRAFT</span>
          </Link>
        </div>
        {renderLinks()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-dvh w-72 max-w-[85vw] flex-col border-r border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5 dark:border-neutral-800">
              <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 text-sm font-extrabold tracking-widest">
                <BrandLogo className="h-7 w-7" />
                <span>STUDYCRAFT</span>
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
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
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 py-2.5 dark:border-neutral-800 dark:bg-neutral-950 sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link href="/" className="flex min-w-0 items-center gap-2 lg:hidden">
              <BrandLogo className="h-6 w-6" />
              <span className="truncate text-xs font-bold tracking-wider">STUDYCRAFT</span>
            </Link>
            <span className="hidden text-xs text-neutral-500 dark:text-neutral-400 lg:inline">
              {t.privacyBadge}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label="Open local profile"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 px-2.5 text-xs font-medium text-neutral-800 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden max-w-[90px] truncate sm:inline">{preferences.displayName}</span>
            </button>
            <select
              aria-label="Select language"
              value={preferences.language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="h-9 max-w-[92px] rounded-lg border border-neutral-300 bg-white px-2 text-xs font-medium text-neutral-800 focus:border-neutral-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 sm:max-w-none sm:px-2.5"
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
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-neutral-300 px-2.5 text-xs font-medium text-neutral-800 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{resolvedTheme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        <main className={`flex-1 overflow-x-clip pb-8 ${isHome ? '' : 'px-3 py-4 sm:px-4 sm:py-5 lg:px-8 lg:py-8'}`}>
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>

        <footer className="border-t border-neutral-200 px-4 py-4 pb-[calc(4.75rem+env(safe-area-inset-bottom))] text-xs text-neutral-500 dark:border-neutral-800 sm:px-6 lg:pb-4">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <span>STUDYCRAFT — Free, local-first student workspace</span>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              <Link href="/pricing" className="hover:text-neutral-950 dark:hover:text-white">Free Access</Link>
              <Link href="/faq" className="hover:text-neutral-950 dark:hover:text-white">FAQ</Link>
              <Link href="/privacy" className="hover:text-neutral-950 dark:hover:text-white">Privacy</Link>
              <Link href="/terms" className="hover:text-neutral-950 dark:hover:text-white">Terms</Link>
              <Link href="/contact" className="hover:text-neutral-950 dark:hover:text-white">Contact</Link>
            </div>
          </div>
        </footer>

        {/* Mobile quick bottom navigation */}
        <nav
          aria-label="Quick mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-neutral-200 bg-white px-1 pb-[calc(0.375rem+env(safe-area-inset-bottom))] pt-1.5 dark:border-neutral-800 dark:bg-neutral-950 lg:hidden"
        >
          {[
            { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
            { href: '/flow', label: 'Flow', icon: Grid2x2 },
            { href: '/tools-pdf', label: 'Tools', icon: Wrench },
            { href: '/notes', label: 'Notes', icon: NotebookPen },
            { href: '/print', label: 'Print', icon: Printer },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center gap-0.5 rounded-md py-1 text-[10px] font-medium ${
                  active
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      <StudentProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
