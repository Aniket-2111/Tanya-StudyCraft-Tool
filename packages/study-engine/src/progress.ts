import type { QuizAttempt, StudySession, StudyTask } from '@studycraft/shared';
import { todayDateString } from '@studycraft/shared';

function toLocalDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return todayDateString(d);
}

export function computeStudyStreakDays(
  sessions: StudySession[],
  attempts: QuizAttempt[],
  referenceDate = new Date()
): number {
  const activeDays = new Set<string>();
  for (const s of sessions) {
    if (s.completedMinutes > 0 || s.status === 'completed') {
      const day = toLocalDay(s.completedAt ?? s.startedAt);
      if (day) activeDays.add(day);
    }
  }
  for (const a of attempts) {
    const day = toLocalDay(a.completedAt);
    if (day) activeDays.add(day);
  }

  let streak = 0;
  const cursor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  // Allow today OR yesterday as start of an active streak
  if (!activeDays.has(todayDateString(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDays.has(todayDateString(cursor))) {
      return 0;
    }
  }

  while (activeDays.has(todayDateString(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function computeWeeklyProgress(
  sessions: StudySession[],
  referenceDate = new Date()
): Array<{ date: string; label: string; minutes: number }> {
  const minutesByDay = new Map<string, number>();
  for (const s of sessions) {
    const day = toLocalDay(s.completedAt ?? s.startedAt);
    if (!day) continue;
    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + (s.completedMinutes || 0));
  }

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const result: Array<{ date: string; label: string; minutes: number }> = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - offset
    );
    const key = todayDateString(d);
    result.push({
      date: key,
      label: dayLabels[d.getDay()],
      minutes: Math.round(minutesByDay.get(key) ?? 0),
    });
  }

  return result;
}

export function computeTodayMinutes(
  sessions: StudySession[],
  referenceDate = new Date()
): number {
  const today = todayDateString(referenceDate);
  let total = 0;
  for (const s of sessions) {
    if (toLocalDay(s.completedAt ?? s.startedAt) === today) {
      total += s.completedMinutes || 0;
    }
  }
  return Math.round(total);
}

export function getTodaysTasks(
  tasks: StudyTask[],
  referenceDate = new Date()
): StudyTask[] {
  const today = todayDateString(referenceDate);
  return tasks
    .filter((t) => !t.dueDate || t.dueDate <= today)
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const pWeight = { high: 0, medium: 1, low: 2 };
      return pWeight[a.priority] - pWeight[b.priority];
    });
}
