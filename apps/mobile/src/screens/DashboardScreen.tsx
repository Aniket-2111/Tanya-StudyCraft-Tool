import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  daysUntil,
  getDailyMotivation,
  getGreetingKey,
  type ExamDate,
  type Note,
  type PdfDocumentMeta,
  type QuizAttempt,
  type StudySession,
  type StudyTask,
  type TranslationDictionary,
  type UserPreferences,
} from '@studycraft/shared';
import { computeStudyStreakDays, computeTodayMinutes } from '@studycraft/study-engine';
import { getThemePalette } from '@studycraft/ui';
import { readList } from '../storage';

interface Props {
  prefs: UserPreferences;
  t: TranslationDictionary;
  dark: boolean;
  refreshKey: number;
  onNavigateTab: (tab: 'dashboard' | 'notes' | 'hub' | 'tools' | 'more') => void;
}

export function DashboardScreen({ prefs, t, dark, refreshKey, onNavigateTab }: Props) {
  const palette = getThemePalette(dark ? 'dark' : 'light');
  const [notes, setNotes] = useState<Note[]>([]);
  const [pdfs, setPdfs] = useState<PdfDocumentMeta[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [exams, setExams] = useState<ExamDate[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);

  useEffect(() => {
    (async () => {
      const [n, p, tk, ex, ss, at] = await Promise.all([
        readList<Note>('notes'),
        readList<PdfDocumentMeta>('pdfMeta'),
        readList<StudyTask>('tasks'),
        readList<ExamDate>('exams'),
        readList<StudySession>('studySessions'),
        readList<QuizAttempt>('quizAttempts'),
      ]);
      setNotes(n);
      setPdfs(p);
      setTasks(tk);
      setExams(ex.sort((a, b) => a.date.localeCompare(b.date)));
      setSessions(ss);
      setAttempts(at);
    })();
  }, [refreshKey]);

  const streak = computeStudyStreakDays(sessions, attempts);
  const todayMin = computeTodayMinutes(sessions);
  const pendingTasks = tasks.filter((x) => !x.completed);
  const nextExam = exams.find((e) => daysUntil(e.date) >= 0);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[styles.eyebrow, { color: '#525252' }]}>
        {t.privacyBadge}
      </Text>
      <Text style={[styles.heading, { color: palette.text }]}>
        {t.dashboard[getGreetingKey()]}, {prefs.displayName}
      </Text>
      <Text style={[styles.sub, { color: palette.textMuted }]}>
        {getDailyMotivation(prefs.language)}
      </Text>

      <View style={styles.grid}>
        <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.statLabel, { color: palette.textSubtle }]}>{t.dashboard.streakDays}</Text>
          <Text style={[styles.statValue, { color: palette.text }]}>{streak}d</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.statLabel, { color: palette.textSubtle }]}>Today</Text>
          <Text style={[styles.statValue, { color: palette.text }]}>
            {todayMin}m / {prefs.dailyTargetMinutes}m
          </Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.statLabel, { color: palette.textSubtle }]}>Notes & PDFs</Text>
          <Text style={[styles.statValue, { color: palette.text }]}>
            {notes.length} · {pdfs.length}
          </Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.statLabel, { color: palette.textSubtle }]}>Pending Tasks</Text>
          <Text style={[styles.statValue, { color: palette.text }]}>{pendingTasks.length}</Text>
        </View>
      </View>

      {nextExam && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>Next Exam: {nextExam.title}</Text>
          <Text style={{ color: '#111111', fontWeight: '700', marginTop: 4 }}>
            {nextExam.date} ({daysUntil(nextExam.date)} days left)
          </Text>
        </View>
      )}

      <Text style={[styles.sectionTitle, { color: palette.text }]}>Quick Actions</Text>
      <View style={styles.actions}>
        <Pressable style={styles.primaryBtn} onPress={() => onNavigateTab('notes')}>
          <Text style={styles.primaryBtnText}>{t.nav.notes}</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={() => onNavigateTab('hub')}>
          <Text style={styles.secondaryBtnText}>PDFs, Cards & Tasks</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={() => onNavigateTab('tools')}>
          <Text style={styles.secondaryBtnText}>{t.dashboard.startTimer}</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={() => onNavigateTab('more')}>
          <Text style={styles.secondaryBtnText}>{t.nav.tutor} / Backup</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32, gap: 12 },
  eyebrow: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  heading: { fontSize: 24, fontWeight: '800' },
  sub: { fontSize: 13, lineHeight: 19 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  statCard: { width: '48%', borderRadius: 16, borderWidth: 1, padding: 14 },
  statLabel: { fontSize: 11, fontWeight: '600' },
  statValue: { fontSize: 20, fontWeight: '800', marginTop: 4 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  primaryBtn: { backgroundColor: '#111111', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  secondaryBtn: { backgroundColor: '#F5F5F5', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  secondaryBtnText: { color: '#111111', fontWeight: '700', fontSize: 13 },
});
