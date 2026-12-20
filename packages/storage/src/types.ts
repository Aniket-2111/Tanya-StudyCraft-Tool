import type {
  BackupBundle,
  ExamDate,
  FlashcardDeck,
  Note,
  PdfDocumentMeta,
  Quiz,
  QuizAttempt,
  StorageUsageSummary,
  StoreName,
  StudySession,
  StudyTask,
  Subject,
  TimetableSlot,
  UserPreferences,
} from '@studycraft/shared';

export interface StoreEntityMap {
  subjects: Subject;
  notes: Note;
  pdfMeta: PdfDocumentMeta;
  quizzes: Quiz;
  quizAttempts: QuizAttempt;
  flashcardDecks: FlashcardDeck;
  tasks: StudyTask;
  timetable: TimetableSlot;
  exams: ExamDate;
  studySessions: StudySession;
  preferences: UserPreferences & { id: string };
}

export const ALL_COLLECTION_STORES: Array<Exclude<StoreName, 'preferences'>> = [
  'subjects',
  'notes',
  'pdfMeta',
  'quizzes',
  'quizAttempts',
  'flashcardDecks',
  'tasks',
  'timetable',
  'exams',
  'studySessions',
];

export const ALL_STORES: StoreName[] = [...ALL_COLLECTION_STORES, 'preferences'];

export interface StorageAdapter {
  getAll<K extends StoreName>(store: K): Promise<Array<StoreEntityMap[K]>>;
  getById<K extends StoreName>(store: K, id: string): Promise<StoreEntityMap[K] | null>;
  put<K extends StoreName>(store: K, item: StoreEntityMap[K]): Promise<void>;
  delete(store: StoreName, id: string): Promise<void>;
  clearStore(store: StoreName): Promise<void>;
  clearAll(): Promise<void>;
  getBlob(id: string): Promise<{ bytes: Uint8Array; mimeType: string } | null>;
  putBlob(id: string, bytes: Uint8Array, mimeType: string): Promise<void>;
  deleteBlob(id: string): Promise<void>;
  listBlobIds(): Promise<string[]>;
  getUsageSummary(): Promise<StorageUsageSummary>;
}

export interface BackupService {
  exportBackup(options?: { includePdfBlobs?: boolean }): Promise<BackupBundle>;
  importBackup(
    rawJson: string,
    mode?: 'merge' | 'replace'
  ): Promise<{ importedCounts: Partial<Record<StoreName, number>>; pdfBlobsRestored: number }>;
}
