import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import {
  APP_VERSION,
  BACKUP_FORMAT,
  DEFAULT_PREFERENCES,
  STORAGE_SCHEMA_VERSION,
  nowIso,
  type BackupBundle,
  type ExamDate,
  type FlashcardDeck,
  type Note,
  type PdfDocumentMeta,
  type Quiz,
  type QuizAttempt,
  type StudySession,
  type StudyTask,
  type Subject,
  type TimetableSlot,
  type UserPreferences,
} from '@studycraft/shared';
import { backupBundleSchema } from '@studycraft/validation';

const KEY_PREFIX = 'studycraft_v1:';
const PDF_DIR = `${FileSystem.documentDirectory ?? ''}studycraft_pdfs/`;

export type MobileStoreKey =
  | 'subjects'
  | 'notes'
  | 'pdfMeta'
  | 'quizzes'
  | 'quizAttempts'
  | 'flashcardDecks'
  | 'tasks'
  | 'timetable'
  | 'exams'
  | 'studySessions';

export async function readList<T>(key: MobileStoreKey): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(`${KEY_PREFIX}${key}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export async function writeList<T>(key: MobileStoreKey, items: T[]): Promise<void> {
  await AsyncStorage.setItem(`${KEY_PREFIX}${key}`, JSON.stringify(items));
}

export async function readPreferences(): Promise<UserPreferences> {
  try {
    const raw = await AsyncStorage.getItem(`${KEY_PREFIX}preferences`);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<UserPreferences>) };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function writePreferences(prefs: UserPreferences): Promise<void> {
  await AsyncStorage.setItem(
    `${KEY_PREFIX}preferences`,
    JSON.stringify({ ...prefs, updatedAt: nowIso() })
  );
}

export async function ensurePdfDirectory(): Promise<void> {
  if (!FileSystem.documentDirectory) return;
  const info = await FileSystem.getInfoAsync(PDF_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PDF_DIR, { intermediates: true });
  }
}

export async function copyPdfToLocalStorage(sourceUri: string, id: string, fileName: string): Promise<string> {
  await ensurePdfDirectory();
  const safe = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const dest = `${PDF_DIR}${id}_${safe}`;
  await FileSystem.copyAsync({ from: sourceUri, to: dest });
  return dest;
}

export async function deleteLocalPdfFile(localUri?: string): Promise<void> {
  if (!localUri) return;
  try {
    const info = await FileSystem.getInfoAsync(localUri);
    if (info.exists) await FileSystem.deleteAsync(localUri, { idempotent: true });
  } catch {
    // Ignore missing file
  }
}

export async function exportMobileBackupToFile(): Promise<string> {
  const [
    subjects,
    notes,
    pdfMeta,
    quizzes,
    quizAttempts,
    flashcardDecks,
    tasks,
    timetable,
    exams,
    studySessions,
    preferences,
  ] = await Promise.all([
    readList<Subject>('subjects'),
    readList<Note>('notes'),
    readList<PdfDocumentMeta>('pdfMeta'),
    readList<Quiz>('quizzes'),
    readList<QuizAttempt>('quizAttempts'),
    readList<FlashcardDeck>('flashcardDecks'),
    readList<StudyTask>('tasks'),
    readList<TimetableSlot>('timetable'),
    readList<ExamDate>('exams'),
    readList<StudySession>('studySessions'),
    readPreferences(),
  ]);

  const bundle: BackupBundle = {
    format: BACKUP_FORMAT,
    schemaVersion: STORAGE_SCHEMA_VERSION,
    exportedAt: nowIso(),
    appVersion: APP_VERSION,
    includesPdfBlobs: false,
    data: {
      subjects,
      notes,
      pdfMeta,
      quizzes,
      quizAttempts,
      flashcardDecks,
      tasks,
      timetable,
      exams,
      studySessions,
      preferences,
    },
  };

  const outUri = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}studycraft-backup.json`;
  await FileSystem.writeAsStringAsync(outUri, JSON.stringify(bundle, null, 2), {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return outUri;
}

export async function importMobileBackupFromJson(rawJson: string): Promise<number> {
  const parsed = JSON.parse(rawJson);
  const validated = backupBundleSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error('Invalid StudyCraft backup file format.');
  }
  const d = validated.data.data;
  await Promise.all([
    writeList('subjects', d.subjects),
    writeList('notes', d.notes),
    writeList('pdfMeta', d.pdfMeta),
    writeList('quizzes', d.quizzes),
    writeList('quizAttempts', d.quizAttempts),
    writeList('flashcardDecks', d.flashcardDecks),
    writeList('tasks', d.tasks),
    writeList('timetable', d.timetable),
    writeList('exams', d.exams),
    writeList('studySessions', d.studySessions),
    d.preferences ? writePreferences(d.preferences) : Promise.resolve(),
  ]);
  return d.notes.length + d.quizzes.length + d.flashcardDecks.length + d.tasks.length + d.exams.length;
}

export async function clearAllMobileData(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const mine = keys.filter((k) => k.startsWith(KEY_PREFIX));
  if (mine.length > 0) await AsyncStorage.multiRemove(mine);
  try {
    const info = await FileSystem.getInfoAsync(PDF_DIR);
    if (info.exists) await FileSystem.deleteAsync(PDF_DIR, { idempotent: true });
  } catch {
    // Ignore
  }
}
