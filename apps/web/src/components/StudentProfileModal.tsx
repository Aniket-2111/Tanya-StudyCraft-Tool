'use client';

import React, { useEffect, useState } from 'react';
import { User, X } from 'lucide-react';
import { useStudyCraft } from './StudyCraftProvider';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function StudentProfileModal({ open, onClose }: Props) {
  const { preferences, updatePreferences, toast } = useStudyCraft();
  const [name, setName] = useState(preferences.displayName);
  const [institution, setInstitution] = useState(preferences.institution ?? '');
  const [course, setCourse] = useState(preferences.course ?? '');
  const [subject, setSubject] = useState(preferences.defaultSubject ?? '');

  useEffect(() => {
    if (!open) return;
    setName(preferences.displayName === 'Student' ? '' : preferences.displayName);
    setInstitution(preferences.institution ?? '');
    setCourse(preferences.course ?? '');
    setSubject(preferences.defaultSubject ?? '');
  }, [open, preferences]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePreferences({
      displayName: name.trim() || 'Student',
      institution: institution.trim() || undefined,
      course: course.trim() || undefined,
      defaultSubject: subject.trim() || undefined,
      profileSetupDone: true,
    });
    toast('Local profile saved on this device.', 'success');
    onClose();
  };

  const handleClear = async () => {
    await updatePreferences({
      displayName: 'Student',
      institution: undefined,
      course: undefined,
      defaultSubject: undefined,
      profileSetupDone: true,
    });
    toast('Local profile cleared.', 'info');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="sc-card max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto p-5 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5" />
            <div>
              <h2 className="text-base font-bold">Your Local Profile</h2>
              <p className="text-xs text-neutral-500">Not an account — stored only on this device.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">Student Name</label>
            <input className="sc-input" placeholder="e.g., Tanya or Aniket" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">School / College (optional)</label>
            <input className="sc-input" placeholder="Optional" value={institution} onChange={(e) => setInstitution(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">Course / Class</label>
              <input className="sc-input" placeholder="Optional" value={course} onChange={(e) => setCourse(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">Subject</label>
              <input className="sc-input" placeholder="Optional" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
          </div>
          <p className="text-[11px] text-neutral-500">
            Used only to personalise greetings, filenames, notebook covers, and print order specs. Never sent to any server without consent.
          </p>
          <div className="flex flex-wrap justify-between gap-2 pt-1">
            <button type="button" onClick={handleClear} className="sc-btn-secondary py-1.5 text-xs">Clear</button>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="sc-btn-secondary py-1.5 text-xs">Skip</button>
              <button type="submit" className="sc-btn-primary py-1.5 text-xs">Save Locally</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
