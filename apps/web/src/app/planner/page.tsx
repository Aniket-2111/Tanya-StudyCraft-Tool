'use client';

import React, { useEffect, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Circle,
  Download,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  DAY_NAMES_SHORT,
  createId,
  daysUntil,
  nowIso,
  todayDateString,
  type ExamDate,
  type StudyTask,
  type Subject,
  type TaskPriority,
  type TimetableSlot,
} from '@studycraft/shared';
import { useStudyCraft } from '@/components/StudyCraftProvider';
import { downloadJson } from '@/lib/client-files';

export default function PlannerPage() {
  const { db, preferences, dataVersion, bumpDataVersion, toast, t } = useStudyCraft();
  const [tab, setTab] = useState<'tasks' | 'timetable' | 'exams'>('tasks');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [exams, setExams] = useState<ExamDate[]>([]);

  // Task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState(todayDateString());
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskIsAssignment, setTaskIsAssignment] = useState(false);
  const [taskSubject, setTaskSubject] = useState('');

  // Timetable form
  const [slotDay, setSlotDay] = useState<number>(new Date().getDay());
  const [slotStart, setSlotStart] = useState('09:00');
  const [slotEnd, setSlotEnd] = useState('10:00');
  const [slotTitle, setSlotTitle] = useState('');
  const [slotSubject, setSlotSubject] = useState('');

  // Exam form
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(todayDateString());
  const [examNotes, setExamNotes] = useState('');

  useEffect(() => {
    (async () => {
      const [s, tk, sl, ex] = await Promise.all([
        db.getAll('subjects'),
        db.getAll('tasks'),
        db.getAll('timetable'),
        db.getAll('exams'),
      ]);
      setSubjects(s);
      setTasks(tk.sort((a, b) => Number(a.completed) - Number(b.completed) || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999')));
      setSlots(sl.sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)));
      setExams(ex.sort((a, b) => a.date.localeCompare(b.date)));
    })();
  }, [db, dataVersion]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await db.put('tasks', {
      id: createId('task'),
      title: taskTitle.trim(),
      dueDate: taskDue || undefined,
      priority: taskPriority,
      isAssignment: taskIsAssignment,
      subjectId: taskSubject || undefined,
      completed: false,
      reminderEnabled: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    setTaskTitle('');
    bumpDataVersion();
    toast('Task added', 'success');
  };

  const toggleTask = async (task: StudyTask) => {
    await db.put('tasks', { ...task, completed: !task.completed, updatedAt: nowIso() });
    bumpDataVersion();
  };

  const deleteTask = async (id: string) => {
    await db.delete('tasks', id);
    bumpDataVersion();
  };

  const addSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotTitle.trim()) return;
    await db.put('timetable', {
      id: createId('slot'),
      dayOfWeek: slotDay,
      startTime: slotStart,
      endTime: slotEnd,
      title: slotTitle.trim(),
      subjectId: slotSubject || undefined,
    });
    setSlotTitle('');
    bumpDataVersion();
    toast('Timetable slot added', 'success');
  };

  const deleteSlot = async (id: string) => {
    await db.delete('timetable', id);
    bumpDataVersion();
  };

  const addExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || !examDate) return;
    await db.put('exams', {
      id: createId('exam'),
      title: examTitle.trim(),
      date: examDate,
      syllabusNotes: examNotes.trim() || undefined,
      createdAt: nowIso(),
    });
    setExamTitle('');
    setExamNotes('');
    bumpDataVersion();
    toast('Exam date saved', 'success');
  };

  const deleteExam = async (id: string) => {
    await db.delete('exams', id);
    bumpDataVersion();
  };

  const enableBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      toast('Browser notifications are not supported here.', 'error');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      new Notification('STUDYCRAFT Reminders Enabled', {
        body: 'You can now receive local study notifications in this browser.',
      });
      toast('Notifications enabled', 'success');
    } else {
      toast('Notification permission was not granted.', 'info');
    }
  };

  const dayNames = DAY_NAMES_SHORT[preferences.language];
  const completedTasks = tasks.filter((x) => x.completed).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.nav.planner}</h1>
          <p className="text-sm text-neutral-500">
            Tasks, assignments, weekly timetable, and exam countdowns stored locally.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={enableBrowserNotifications} className="sc-btn-secondary">
            <Bell className="h-4 w-4" />
            Enable Reminders
          </button>
          <button
            type="button"
            onClick={() =>
              downloadJson({ format: 'studycraft-schedule', timetable: slots, tasks, exams }, 'studycraft-schedule.json')
            }
            className="sc-btn-secondary"
          >
            <Download className="h-4 w-4" />
            Export Schedule
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'tasks', label: `Tasks (${completedTasks}/${tasks.length})` },
          { id: 'timetable', label: `Weekly Timetable (${slots.length})` },
          { id: 'exams', label: `Exams (${exams.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as 'tasks' | 'timetable' | 'exams')}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              tab === item.id
                ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                : 'border border-neutral-200 bg-white text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'tasks' && (
        <div className="space-y-4">
          <form onSubmit={addTask} className="sc-card grid gap-3 p-4 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs text-neutral-500">Task or Assignment</label>
              <input className="sc-input" placeholder="Solve Chapter 3 exercises" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-500">Due Date</label>
              <input type="date" className="sc-input" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-500">Priority</label>
              <select className="sc-input" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-500">Subject</label>
              <select className="sc-input" value={taskSubject} onChange={(e) => setTaskSubject(e.target.value)}>
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 flex flex-col gap-1">
              <label className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                <input type="checkbox" checked={taskIsAssignment} onChange={(e) => setTaskIsAssignment(e.target.checked)} />
                Assignment
              </label>
              <button type="submit" className="sc-btn-primary w-full">
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
          </form>

          <div className="sc-card divide-y divide-neutral-100 p-2 dark:divide-neutral-800">
            {tasks.length === 0 ? (
              <p className="p-6 text-center text-sm text-neutral-500">No tasks yet. Plan your study goals above.</p>
            ) : (
              tasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <button type="button" onClick={() => toggleTask(task)} className="flex flex-1 items-center gap-3 text-left">
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-neutral-700" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-neutral-400" />
                    )}
                    <div>
                      <p className={`text-sm font-medium ${task.completed ? 'line-through text-neutral-400' : ''}`}>
                        {task.title}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {task.dueDate ? `Due ${task.dueDate}` : 'No due date'}
                        {task.isAssignment ? ' · Assignment' : ''}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className={`sc-badge capitalize ${
                      task.priority === 'high'
                        ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                        : task.priority === 'medium'
                        ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                        : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}>
                      {task.priority}
                    </span>
                    <button type="button" onClick={() => deleteTask(task.id)} className="text-neutral-400 hover:text-neutral-700">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'timetable' && (
        <div className="space-y-4">
          <form onSubmit={addSlot} className="sc-card grid gap-3 p-4 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-500">Day</label>
              <select className="sc-input" value={slotDay} onChange={(e) => setSlotDay(Number(e.target.value))}>
                {dayNames.map((d, i) => (
                  <option key={d} value={i}>{d}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-500">Start</label>
              <input type="time" className="sc-input" value={slotStart} onChange={(e) => setSlotStart(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-500">End</label>
              <input type="time" className="sc-input" value={slotEnd} onChange={(e) => setSlotEnd(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-500">Subject</label>
              <select className="sc-input" value={slotSubject} onChange={(e) => setSlotSubject(e.target.value)}>
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-500">Session Title</label>
              <input className="sc-input" placeholder="Calculus revision" value={slotTitle} onChange={(e) => setSlotTitle(e.target.value)} required />
            </div>
            <button type="submit" className="sc-btn-primary sm:col-span-2">Add Slot</button>
          </form>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {dayNames.map((dayName, dayIdx) => {
              const daySlots = slots.filter((s) => s.dayOfWeek === dayIdx);
              return (
                <div key={dayName} className="sc-card p-3">
                  <h3 className="mb-2 border-b border-neutral-100 pb-1.5 text-xs font-bold uppercase tracking-wide text-neutral-900 dark:border-neutral-800 dark:text-neutral-400">
                    {dayName}
                  </h3>
                  <div className="space-y-2">
                    {daySlots.length === 0 ? (
                      <p className="text-[11px] text-neutral-400">Free day</p>
                    ) : (
                      daySlots.map((sl) => (
                        <div key={sl.id} className="rounded-lg bg-neutral-50 p-2 text-xs dark:bg-neutral-800/70">
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-semibold">{sl.title}</span>
                            <button type="button" onClick={() => deleteSlot(sl.id)} className="text-neutral-400 hover:text-neutral-700">
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          <p className="mt-0.5 text-[10px] text-neutral-500">
                            {sl.startTime} – {sl.endTime}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'exams' && (
        <div className="space-y-4">
          <form onSubmit={addExam} className="sc-card grid gap-3 p-4 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs text-neutral-500">Exam Name</label>
              <input className="sc-input" placeholder="Final Physics Exam" value={examTitle} onChange={(e) => setExamTitle(e.target.value)} required />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-500">Date</label>
              <input type="date" className="sc-input" value={examDate} onChange={(e) => setExamDate(e.target.value)} required />
            </div>
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs text-neutral-500">Syllabus Notes</label>
              <input className="sc-input" placeholder="Chapters 1–6, derivations" value={examNotes} onChange={(e) => setExamNotes(e.target.value)} />
            </div>
            <button type="submit" className="sc-btn-primary sm:col-span-2">Add Exam</button>
          </form>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {exams.length === 0 ? (
              <div className="sc-card col-span-full p-8 text-center text-sm text-neutral-500">
                <CalendarDays className="mx-auto mb-2 h-8 w-8 text-neutral-400" />
                No exam dates added yet.
              </div>
            ) : (
              exams.map((ex) => {
                const days = daysUntil(ex.date);
                return (
                  <div key={ex.id} className="sc-card p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold">{ex.title}</h3>
                        <p className="text-xs text-neutral-500">{ex.date}</p>
                      </div>
                      <span className={`sc-badge ${
                        days < 0
                          ? 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800'
                          : days <= 7
                          ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                          : 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                      }`}>
                        {days < 0 ? 'Passed' : days === 0 ? 'Today!' : `${days} days left`}
                      </span>
                    </div>
                    {ex.syllabusNotes && <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">{ex.syllabusNotes}</p>}
                    <div className="mt-3 flex justify-end">
                      <button type="button" onClick={() => deleteExam(ex.id)} className="text-xs text-neutral-700 hover:underline">
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
