'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_PREFERENCES,
  getTranslations,
  nowIso,
  type LanguageCode,
  type ThemeMode,
  type TranslationDictionary,
  type UserPreferences,
} from '@studycraft/shared';
import type { StorageAdapter } from '@studycraft/storage';
import { getLocalDb } from '@/lib/db';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface StudyCraftContextValue {
  db: StorageAdapter;
  ready: boolean;
  preferences: UserPreferences;
  t: TranslationDictionary;
  dataVersion: number;
  resolvedTheme: 'light' | 'dark';
  bumpDataVersion: () => void;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  toast: (text: string, tone?: ToastMessage['tone']) => void;
}

const StudyCraftContext = createContext<StudyCraftContextValue | null>(null);

export function StudyCraftProvider({ children }: { children: React.ReactNode }) {
  const db = useMemo(() => getLocalDb(), []);
  const [ready, setReady] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');
  const [dataVersion, setDataVersion] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const bumpDataVersion = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await db.getById('preferences', 'default');
        if (!cancelled && stored) {
          const { id: _id, ...rest } = stored;
          setPreferences({ ...DEFAULT_PREFERENCES, ...rest });
        }
      } catch {
        // IndexedDB may be disabled in strict private browsing; keep defaults in memory
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [db]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const apply = () => {
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
      const mode: 'light' | 'dark' =
        preferences.theme === 'system' ? (prefersDark ? 'dark' : 'light') : preferences.theme;
      setResolvedTheme(mode);
      document.documentElement.classList.toggle('dark', mode === 'dark');
    };
    apply();
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener?.('change', apply);
    return () => mq?.removeEventListener?.('change', apply);
  }, [preferences.theme]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = preferences.language;
    }
  }, [preferences.language]);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next: UserPreferences = {
        ...preferences,
        ...patch,
        updatedAt: nowIso(),
      };
      setPreferences(next);
      try {
        await db.put('preferences', { id: 'default', ...next });
      } catch {
        toast('Could not persist preferences to local storage.', 'error');
      }
    },
    [db, preferences, toast]
  );

  const setLanguage = useCallback(
    async (lang: LanguageCode) => {
      await updatePreferences({ language: lang });
    },
    [updatePreferences]
  );

  const setTheme = useCallback(
    async (theme: ThemeMode) => {
      await updatePreferences({ theme });
    },
    [updatePreferences]
  );

  const t = useMemo(() => getTranslations(preferences.language), [preferences.language]);

  const value = useMemo<StudyCraftContextValue>(
    () => ({
      db,
      ready,
      preferences,
      t,
      dataVersion,
      resolvedTheme,
      bumpDataVersion,
      updatePreferences,
      setLanguage,
      setTheme,
      toast,
    }),
    [
      db,
      ready,
      preferences,
      t,
      dataVersion,
      resolvedTheme,
      bumpDataVersion,
      updatePreferences,
      setLanguage,
      setTheme,
      toast,
    ]
  );

  return (
    <StudyCraftContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 left-3 right-3 z-[100] flex flex-col gap-2 sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-sm"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto animate-fade-in rounded-xl border px-4 py-2.5 text-sm font-medium shadow-none ${
              item.tone === 'success'
                ? 'border-neutral-300 bg-neutral-100 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200'
                : item.tone === 'error'
                ? 'border-neutral-300 bg-neutral-100 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200'
                : 'border-neutral-200 bg-white text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100'
            }`}
          >
            {item.text}
          </div>
        ))}
      </div>
    </StudyCraftContext.Provider>
  );
}

export function useStudyCraft(): StudyCraftContextValue {
  const ctx = useContext(StudyCraftContext);
  if (!ctx) {
    throw new Error('useStudyCraft must be used inside StudyCraftProvider');
  }
  return ctx;
}
