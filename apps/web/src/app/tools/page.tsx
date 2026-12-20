'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Calculator,
  Clock,
  Copy,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { formatDuration, getDailyMotivation } from '@studycraft/shared';
import {
  analyzeTextMetrics,
  calculateGPA,
  calculatePercentage,
  convertUnit,
  evaluateScientificExpression,
  formatCitation,
  getUnitOptions,
  type CourseGradeInput,
  type UnitCategory,
} from '@studycraft/study-engine';
import { useStudyCraft } from '@/components/StudyCraftProvider';

type ToolTab = 'timers' | 'calc' | 'gpa' | 'text' | 'units' | 'cite' | 'focus';

export default function StudentToolsPage() {
  const { preferences, toast, t } = useStudyCraft();
  const [tab, setTab] = useState<ToolTab>('timers');

  // Timers
  const [swSec, setSwSec] = useState(0);
  const [swRun, setSwRun] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const [cdMinutes, setCdMinutes] = useState(10);
  const [cdSec, setCdSec] = useState(600);
  const [cdRun, setCdRun] = useState(false);

  // Scientific calc
  const [expr, setExpr] = useState('');
  const [angleMode, setAngleMode] = useState<'deg' | 'rad'>('deg');
  const [calcResult, setCalcResult] = useState('');
  const [calcErr, setCalcErr] = useState('');

  // Percentage & GPA
  const [obt, setObt] = useState('450');
  const [tot, setTot] = useState('500');
  const [scaleId, setScaleId] = useState<'indian-10' | 'us-4' | 'percentage'>(
    preferences.gradingSystem === 'custom' ? 'indian-10' : preferences.gradingSystem
  );
  const [courses, setCourses] = useState<CourseGradeInput[]>([
    { name: 'Mathematics', credits: 4, percentOrPoints: 88, inputMode: 'percent' },
    { name: 'Physics', credits: 3, percentOrPoints: 79, inputMode: 'percent' },
  ]);

  // Text counter
  const [sampleText, setSampleText] = useState('');

  // Unit converter
  const [unitCat, setUnitCat] = useState<UnitCategory>('length');
  const [unitVal, setUnitVal] = useState('1');
  const [fromUnit, setFromUnit] = useState('km');
  const [toUnit, setToUnit] = useState('m');

  // Citation helper
  const [citeStyle, setCiteStyle] = useState<'APA' | 'MLA' | 'Chicago' | 'IEEE'>('APA');
  const [citeAuthor, setCiteAuthor] = useState('');
  const [citeTitle, setCiteTitle] = useState('');
  const [citeYear, setCiteYear] = useState('2025');
  const [citeSource, setCiteSource] = useState('');
  const [citeUrl, setCiteUrl] = useState('');

  // Focus mode
  const [focusFullscreen, setFocusFullscreen] = useState(false);
  const [focusSec, setFocusSec] = useState(25 * 60);
  const [focusRun, setFocusRun] = useState(false);

  useEffect(() => {
    if (!swRun) return;
    const id = setInterval(() => setSwSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [swRun]);

  useEffect(() => {
    if (!cdRun) return;
    const id = setInterval(() => {
      setCdSec((s) => {
        if (s <= 1) {
          setCdRun(false);
          toast('Countdown finished!', 'success');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [cdRun, toast]);

  useEffect(() => {
    if (!focusRun) return;
    const id = setInterval(() => {
      setFocusSec((s) => {
        if (s <= 1) {
          setFocusRun(false);
          toast('Focus session complete!', 'success');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [focusRun, toast]);

  const handleEval = () => {
    setCalcErr('');
    try {
      const val = evaluateScientificExpression(expr, angleMode);
      setCalcResult(String(val));
    } catch (err) {
      setCalcResult('');
      setCalcErr(err instanceof Error ? err.message : 'Invalid expression');
    }
  };

  const metrics = analyzeTextMetrics(sampleText);
  const pctResult = calculatePercentage(Number(obt), Number(tot));
  const gpaResult = calculateGPA(courses, scaleId);
  const unitOptions = getUnitOptions(unitCat);
  const converted = (() => {
    try {
      return convertUnit(unitCat, Number(unitVal), fromUnit, toUnit);
    } catch {
      return NaN;
    }
  })();
  const citation = formatCitation(
    { author: citeAuthor, title: citeTitle, year: citeYear, source: citeSource, url: citeUrl },
    citeStyle
  );

  const changeUnitCategory = (cat: UnitCategory) => {
    setUnitCat(cat);
    const opts = getUnitOptions(cat);
    setFromUnit(opts[0]);
    setToUnit(opts[1] ?? opts[0]);
  };

  if (focusFullscreen) {
    return (
      <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-neutral-950 p-6 text-white">
        <button
          type="button"
          onClick={() => setFocusFullscreen(false)}
          className="absolute right-6 top-6 rounded-xl border border-neutral-700 px-3 py-2 text-xs text-neutral-300 hover:bg-neutral-800"
        >
          <Minimize2 className="mr-1 inline h-4 w-4" /> Exit Focus Mode
        </button>
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">Deep Focus Mode</p>
        <p className="mt-4 font-mono text-5xl font-bold sm:text-8xl">{formatDuration(focusSec)}</p>
        <p className="mt-6 max-w-md text-center text-sm text-neutral-400">
          {getDailyMotivation(preferences.language)}
        </p>
        <div className="mt-8 flex gap-3">
          <button type="button" onClick={() => setFocusRun((r) => !r)} className="sc-btn-primary px-6 py-2.5">
            {focusRun ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {focusRun ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => {
              setFocusRun(false);
              setFocusSec(25 * 60);
            }}
            className="sc-btn-secondary border-neutral-700 bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t.nav.tools}</h1>
        <p className="text-sm text-neutral-500">
          Offline everyday utilities: timers, safe scientific calculator, GPA, word counter, units, and citations.
        </p>
      </div>

      <div className="sc-card flex items-center gap-2.5 bg-neutral-100/70 px-4 py-3 text-sm text-neutral-900 dark:bg-neutral-900/30 dark:text-neutral-200">
        <Sparkles className="h-4 w-4 shrink-0 text-neutral-700" />
        <span>{getDailyMotivation(preferences.language)}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'timers', label: 'Timers' },
          { id: 'calc', label: 'Scientific Calculator' },
          { id: 'gpa', label: 'Percentage & GPA' },
          { id: 'text', label: 'Word & Reading Counter' },
          { id: 'units', label: 'Unit Converter' },
          { id: 'cite', label: 'Citation Helper' },
          { id: 'focus', label: 'Focus Mode' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as ToolTab)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              tab === item.id
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'border border-neutral-200 bg-white text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'timers' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="sc-card space-y-4 p-6 text-center">
            <h2 className="flex items-center justify-center gap-2 text-base font-semibold">
              <Clock className="h-4 w-4 text-neutral-700" /> Stopwatch
            </h2>
            <p className="font-mono text-5xl font-bold">{formatDuration(swSec)}</p>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={() => setSwRun((r) => !r)} className="sc-btn-primary">
                {swRun ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {swRun ? 'Pause' : 'Start'}
              </button>
              <button type="button" onClick={() => setLaps((p) => [swSec, ...p])} disabled={swSec === 0} className="sc-btn-secondary">
                Lap
              </button>
              <button type="button" onClick={() => { setSwRun(false); setSwSec(0); setLaps([]); }} className="sc-btn-secondary">
                Reset
              </button>
            </div>
            {laps.length > 0 && (
              <div className="max-h-28 space-y-1 overflow-y-auto text-xs text-neutral-500">
                {laps.map((l, i) => (
                  <p key={`${l}-${i}`}>Lap {laps.length - i}: {formatDuration(l)}</p>
                ))}
              </div>
            )}
          </div>

          <div className="sc-card space-y-4 p-6 text-center">
            <h2 className="text-base font-semibold">Countdown Timer</h2>
            <p className="font-mono text-5xl font-bold">{formatDuration(cdSec)}</p>
            <div className="flex items-center justify-center gap-2">
              <input
                type="number"
                min={1}
                max={180}
                className="sc-input w-24 text-center"
                value={cdMinutes}
                onChange={(e) => {
                  const m = Math.max(1, Number(e.target.value) || 1);
                  setCdMinutes(m);
                  if (!cdRun) setCdSec(m * 60);
                }}
              />
              <span className="text-xs text-neutral-500">minutes</span>
            </div>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={() => setCdRun((r) => !r)} className="sc-btn-primary">
                {cdRun ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {cdRun ? 'Pause' : 'Start'}
              </button>
              <button type="button" onClick={() => { setCdRun(false); setCdSec(cdMinutes * 60); }} className="sc-btn-secondary">
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'calc' && (
        <div className="sc-card max-w-xl space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Calculator className="h-4 w-4 text-neutral-700" /> Safe Scientific Calculator
            </h2>
            <div className="flex gap-1 rounded-lg bg-neutral-100 p-0.5 text-xs dark:bg-neutral-800">
              {(['deg', 'rad'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAngleMode(m)}
                  className={`rounded-md px-2.5 py-1 font-medium uppercase ${angleMode === m ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950' : ''}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <input
            className="sc-input font-mono text-base"
            placeholder="e.g., sin(30) + sqrt(144) * 2^3"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleEval()}
          />
          <div className="flex flex-wrap gap-1.5">
            {['sin(', 'cos(', 'tan(', 'sqrt(', 'log(', 'ln(', 'abs(', 'pi', 'e', '^', '!', '(', ')'].map((tok) => (
              <button
                key={tok}
                type="button"
                onClick={() => setExpr((prev) => prev + tok)}
                className="rounded-lg bg-neutral-100 px-2.5 py-1.5 font-mono text-xs hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700"
              >
                {tok}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleEval} className="sc-btn-primary">Calculate</button>
            <button type="button" onClick={() => { setExpr(''); setCalcResult(''); setCalcErr(''); }} className="sc-btn-secondary">Clear</button>
          </div>
          {calcResult && (
            <div className="rounded-xl bg-neutral-100 p-4 font-mono text-2xl font-bold text-neutral-900 dark:bg-neutral-900/40 dark:text-neutral-200">
              = {calcResult}
            </div>
          )}
          {calcErr && <p className="text-xs text-neutral-700">{calcErr}</p>}
          <p className="text-[11px] text-neutral-400">Uses a custom safe parser (never calls eval).</p>
        </div>
      )}

      {tab === 'gpa' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="sc-card space-y-4 p-5">
            <h2 className="text-base font-semibold">Percentage Calculator</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-neutral-500">Marks Obtained</label>
                <input type="number" className="sc-input" value={obt} onChange={(e) => setObt(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-neutral-500">Total Marks</label>
                <input type="number" className="sc-input" value={tot} onChange={(e) => setTot(e.target.value)} />
              </div>
            </div>
            <div className="rounded-xl bg-neutral-100 p-4 text-center dark:bg-neutral-900/30">
              <p className="text-xs text-neutral-500">Percentage</p>
              <p className="text-3xl font-bold text-neutral-900 dark:text-neutral-400">{pctResult}%</p>
            </div>
          </div>

          <div className="sc-card space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">GPA / CGPA Calculator</h2>
              <select
                className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs dark:border-neutral-700 dark:bg-neutral-800"
                value={scaleId}
                onChange={(e) => setScaleId(e.target.value as 'indian-10' | 'us-4' | 'percentage')}
              >
                <option value="indian-10">10-Point (India)</option>
                <option value="us-4">4.0 Scale (US)</option>
                <option value="percentage">Percentage</option>
              </select>
            </div>
            <div className="space-y-2">
              {courses.map((c, i) => (
                <div key={i} className="grid grid-cols-12 items-center gap-1.5">
                  <input
                    className="sc-input col-span-12 py-1.5 text-xs sm:col-span-5"
                    placeholder="Subject"
                    value={c.name}
                    onChange={(e) => setCourses((p) => p.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)))}
                  />
                  <input
                    type="number"
                    className="sc-input col-span-5 py-1.5 text-xs sm:col-span-3"
                    placeholder="Credits"
                    value={c.credits}
                    onChange={(e) => setCourses((p) => p.map((x, idx) => (idx === i ? { ...x, credits: Number(e.target.value) } : x)))}
                  />
                  <input
                    type="number"
                    className="sc-input col-span-5 py-1.5 text-xs sm:col-span-3"
                    placeholder="%"
                    value={c.percentOrPoints}
                    onChange={(e) => setCourses((p) => p.map((x, idx) => (idx === i ? { ...x, percentOrPoints: Number(e.target.value) } : x)))}
                  />
                  <button
                    type="button"
                    aria-label="Remove course"
                    onClick={() => setCourses((p) => p.filter((_, idx) => idx !== i))}
                    className="col-span-2 flex h-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 hover:bg-neutral-100 dark:border-neutral-700 sm:col-span-1 sm:border-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCourses((p) => [...p, { name: '', credits: 3, percentOrPoints: 80, inputMode: 'percent' }])}
              className="sc-btn-secondary py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Course
            </button>
            <div className="rounded-xl bg-neutral-100 p-4 text-center dark:bg-neutral-900/30">
              <p className="text-xs text-neutral-500">Estimated GPA ({gpaResult.totalCredits} credits)</p>
              <p className="text-3xl font-bold text-neutral-900 dark:text-neutral-400">
                {gpaResult.gpa} / {gpaResult.scaleMax}
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'text' && (
        <div className="sc-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Word, Character & Reading Time Counter</h2>
            <Link href="/tutor" className="text-xs font-medium text-neutral-900 hover:underline dark:text-neutral-400">
              Need AI Summary? Open AI Tutor →
            </Link>
          </div>
          <textarea
            className="sc-input"
            rows={6}
            placeholder="Paste an essay, paragraph, or notes here..."
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Words', value: metrics.words },
              { label: 'Characters', value: metrics.characters },
              { label: 'No Spaces', value: metrics.charactersNoSpaces },
              { label: 'Sentences', value: metrics.sentences },
              { label: 'Reading Time', value: `${metrics.readingTimeMinutes} min` },
            ].map((m) => (
              <div key={m.label} className="rounded-xl bg-neutral-50 p-3 text-center dark:bg-neutral-800/60">
                <p className="text-xl font-bold">{m.value}</p>
                <p className="text-xs text-neutral-500">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'units' && (
        <div className="sc-card max-w-xl space-y-4 p-5">
          <h2 className="text-base font-semibold">Unit Converter</h2>
          <select className="sc-input" value={unitCat} onChange={(e) => changeUnitCategory(e.target.value as UnitCategory)}>
            <option value="length">Length</option>
            <option value="mass">Mass / Weight</option>
            <option value="temperature">Temperature</option>
            <option value="data">Digital Storage</option>
            <option value="time">Time</option>
            <option value="speed">Speed</option>
          </select>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input type="number" className="sc-input" value={unitVal} onChange={(e) => setUnitVal(e.target.value)} />
            <select className="sc-input" value={fromUnit} onChange={(e) => setFromUnit(e.target.value)}>
              {unitOptions.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <select className="sc-input" value={toUnit} onChange={(e) => setToUnit(e.target.value)}>
              {unitOptions.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div className="rounded-xl bg-neutral-100 p-4 text-center dark:bg-neutral-900/30">
            <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-400">
              {Number.isFinite(converted) ? `${converted} ${toUnit}` : '—'}
            </p>
          </div>
        </div>
      )}

      {tab === 'cite' && (
        <div className="sc-card max-w-2xl space-y-4 p-5">
          <h2 className="text-base font-semibold">Citation Helper</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <select className="sc-input" value={citeStyle} onChange={(e) => setCiteStyle(e.target.value as 'APA' | 'MLA' | 'Chicago' | 'IEEE')}>
              <option value="APA">APA 7</option>
              <option value="MLA">MLA 9</option>
              <option value="Chicago">Chicago</option>
              <option value="IEEE">IEEE</option>
            </select>
            <input className="sc-input" placeholder="Year (e.g., 2024)" value={citeYear} onChange={(e) => setCiteYear(e.target.value)} />
            <input className="sc-input" placeholder="Author(s)" value={citeAuthor} onChange={(e) => setCiteAuthor(e.target.value)} />
            <input className="sc-input" placeholder="Title" value={citeTitle} onChange={(e) => setCiteTitle(e.target.value)} />
            <input className="sc-input" placeholder="Journal / Publisher" value={citeSource} onChange={(e) => setCiteSource(e.target.value)} />
            <input className="sc-input" placeholder="URL (optional)" value={citeUrl} onChange={(e) => setCiteUrl(e.target.value)} />
          </div>
          <div className="rounded-xl bg-neutral-50 p-4 text-sm dark:bg-neutral-800/70">
            <p>{citation}</p>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(citation);
                toast('Citation copied!', 'success');
              }}
              className="sc-btn-secondary mt-3 py-1 text-xs"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Citation
            </button>
          </div>
        </div>
      )}

      {tab === 'focus' && (
        <div className="sc-card flex flex-col items-center space-y-4 p-8 text-center">
          <h2 className="text-xl font-bold">Distraction-Free Focus Mode</h2>
          <p className="max-w-md text-sm text-neutral-500">
            Hide the sidebar and navigation for a clean full-screen timer while studying.
          </p>
          <p className="font-mono text-5xl font-bold">{formatDuration(focusSec)}</p>
          <button type="button" onClick={() => setFocusFullscreen(true)} className="sc-btn-primary px-6 py-2.5">
            <Maximize2 className="h-4 w-4" /> Enter Full-Screen Focus
          </button>
        </div>
      )}
    </div>
  );
}
