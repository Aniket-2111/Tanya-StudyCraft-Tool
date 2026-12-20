'use client';

import React, { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { sanitizeFileName } from '@studycraft/shared';
import { generateNotebookCoverPdf } from '@studycraft/pdf-engine';
import { downloadBytes } from '@/lib/client-files';
import { useStudyCraft } from '@/components/StudyCraftProvider';

export default function NotebookCoverPage() {
  const { preferences, toast } = useStudyCraft();
  const [title, setTitle] = useState('Study Notes');
  const [subject, setSubject] = useState(preferences.defaultSubject || 'Mathematics');
  const [studentName, setStudentName] = useState(preferences.displayName || 'Student');
  const [institution, setInstitution] = useState(preferences.institution || '');
  const [course, setCourse] = useState(preferences.course || '');
  const [semester, setSemester] = useState('');
  const [style, setStyle] = useState<'minimal' | 'bordered' | 'dark'>('bordered');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (preferences.displayName && preferences.displayName !== 'Student') {
      setStudentName(preferences.displayName);
    }
    if (preferences.institution) setInstitution(preferences.institution);
    if (preferences.course) setCourse(preferences.course);
    if (preferences.defaultSubject) setSubject(preferences.defaultSubject);
  }, [preferences]);

  const handleDownload = async () => {
    setBusy(true);
    try {
      const bytes = await generateNotebookCoverPdf({
        title,
        subject,
        studentName,
        institution,
        course,
        semester,
        style,
      });
      downloadBytes(
        bytes,
        `${sanitizeFileName(`${studentName}-${subject}-cover`)}.pdf`,
        'application/pdf'
      );
      toast('Notebook cover PDF downloaded!', 'success');
    } catch {
      toast('Could not generate cover PDF.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const isDark = style === 'dark';

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notebook Cover Designer</h1>
        <p className="text-sm text-neutral-500">
          Create a clean, personalised printable A4 cover page locally on your device.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="sc-card space-y-3 p-5 lg:col-span-5">
          <div>
            <label className="mb-1 block text-xs text-neutral-500">Notebook Title</label>
            <input className="sc-input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-neutral-500">Subject</label>
            <input className="sc-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-neutral-500">Student Name</label>
            <input className="sc-input" value={studentName} onChange={(e) => setStudentName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-neutral-500">Institution / School / College</label>
            <input className="sc-input" placeholder="Optional" value={institution} onChange={(e) => setInstitution(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Course / Class</label>
              <input className="sc-input" placeholder="Optional" value={course} onChange={(e) => setCourse(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-500">Semester / Year</label>
              <input className="sc-input" placeholder="Optional" value={semester} onChange={(e) => setSemester(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-neutral-500">Cover Style</label>
            <div className="grid grid-cols-3 gap-2">
              {(['minimal', 'bordered', 'dark'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStyle(s)}
                  className={`rounded-lg border px-2 py-2 text-xs font-medium capitalize ${
                    style === s
                      ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                      : 'border-neutral-300 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <button type="button" disabled={busy} onClick={handleDownload} className="sc-btn-primary mt-2 w-full">
            <Download className="h-4 w-4" />
            {busy ? 'Generating...' : 'Download Cover PDF (A4)'}
          </button>
        </div>

        <div className="flex items-center justify-center rounded-xl border border-neutral-200 bg-neutral-100 p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6 lg:col-span-7">
          <div
            className={`flex aspect-[210/297] w-full max-w-sm flex-col justify-between p-5 sm:p-8 ${
              isDark
                ? 'border-2 border-white bg-neutral-950 text-white'
                : style === 'bordered'
                ? 'border-2 border-neutral-950 bg-white text-neutral-950'
                : 'border border-neutral-300 bg-white text-neutral-950'
            }`}
          >
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                {institution || 'STUDYCRAFT NOTEBOOK'}
              </p>
              <div className={`mt-2 h-px w-full ${isDark ? 'bg-white' : 'bg-neutral-950'}`} />
              <p className={`mt-10 text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                {subject || 'SUBJECT'}
              </p>
              <h2 className="mt-2 text-2xl font-bold leading-tight">{title || 'Study Notes'}</h2>
              {(course || semester) && (
                <p className={`mt-3 text-xs ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  {[course, semester].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>

            <div>
              <div className={`mb-3 h-px w-full ${isDark ? 'bg-neutral-700' : 'bg-neutral-300'}`} />
              <p className={`text-[9px] font-bold uppercase tracking-widest ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Prepared By
              </p>
              <p className="mt-1 text-base font-bold">{studentName || 'Student'}</p>
              <p className={`mt-4 flex items-center gap-1 text-[9px] ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
                <FileText className="h-3 w-3" /> Created locally with STUDYCRAFT
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
