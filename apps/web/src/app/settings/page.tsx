'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  type GradingSystemId,
  type LanguageCode,
  type ThemeMode,
} from '@studycraft/shared';
import { useStudyCraft } from '@/components/StudyCraftProvider';

export default function SettingsPage() {
  const { preferences, updatePreferences, toast, t } = useStudyCraft();
  const [displayName, setDisplayName] = useState(preferences.displayName);
  const [dailyTarget, setDailyTarget] = useState(preferences.dailyTargetMinutes);
  const [pomoFocus, setPomoFocus] = useState(preferences.pomodoroFocusMinutes);
  const [pomoBreak, setPomoBreak] = useState(preferences.pomodoroBreakMinutes);
  const [gradingSystem, setGradingSystem] = useState<GradingSystemId>(preferences.gradingSystem);

  useEffect(() => {
    setDisplayName(preferences.displayName);
    setDailyTarget(preferences.dailyTargetMinutes);
    setPomoFocus(preferences.pomodoroFocusMinutes);
    setPomoBreak(preferences.pomodoroBreakMinutes);
    setGradingSystem(preferences.gradingSystem);
  }, [preferences]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePreferences({
      displayName: displayName.trim() || 'Student',
      dailyTargetMinutes: Math.max(15, Math.min(960, Number(dailyTarget) || 120)),
      pomodoroFocusMinutes: Math.max(5, Math.min(120, Number(pomoFocus) || 25)),
      pomodoroBreakMinutes: Math.max(1, Math.min(60, Number(pomoBreak) || 5)),
      gradingSystem,
    });
    toast('Settings saved locally on this device', 'success');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t.nav.settings}</h1>
        <p className="text-sm text-neutral-500">
          Customize language, theme, daily study goals, and timer defaults. Saved locally.
        </p>
      </div>

      <form onSubmit={handleSave} className="sc-card space-y-5 p-6">
        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-500">Display Name (local greeting only)</label>
          <input className="sc-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Language</label>
            <select
              className="sc-input"
              value={preferences.language}
              onChange={(e) => updatePreferences({ language: e.target.value as LanguageCode })}
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.name})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Theme</label>
            <select
              className="sc-input"
              value={preferences.theme}
              onChange={(e) => updatePreferences({ theme: e.target.value as ThemeMode })}
            >
              <option value="system">System Default</option>
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Daily Target (min)</label>
            <input type="number" min={15} max={960} className="sc-input" value={dailyTarget} onChange={(e) => setDailyTarget(Number(e.target.value))} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Pomodoro Focus (min)</label>
            <input type="number" min={5} max={120} className="sc-input" value={pomoFocus} onChange={(e) => setPomoFocus(Number(e.target.value))} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-500">Pomodoro Break (min)</label>
            <input type="number" min={1} max={60} className="sc-input" value={pomoBreak} onChange={(e) => setPomoBreak(Number(e.target.value))} />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-500">Default GPA / Grading System</label>
          <select className="sc-input" value={gradingSystem} onChange={(e) => setGradingSystem(e.target.value as GradingSystemId)}>
            <option value="indian-10">10-Point CGPA (India)</option>
            <option value="us-4">4.0 GPA Scale (US)</option>
            <option value="percentage">Percentage</option>
          </select>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="sc-btn-primary">
            <Save className="h-4 w-4" />
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
