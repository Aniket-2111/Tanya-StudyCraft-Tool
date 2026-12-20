export type LanguageCode = 'en' | 'hi' | 'mr';

export type ThemeMode = 'light' | 'dark' | 'system';

export type GradingSystemId = 'indian-10' | 'us-4' | 'percentage' | 'custom';

export interface GradeScaleEntry {
  label: string;
  minPercent: number;
  points: number;
}

export interface SubjectTopic {
  id: string;
  title: string;
  completed: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code?: string;
  color: string;
  icon: string;
  goalHoursPerWeek: number;
  topics: SubjectTopic[];
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string; // Rich markdown content
  subjectId?: string;
  folder: string;
  tags: string[];
  isFavorite: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PdfHighlight {
  id: string;
  page: number;
  color: string;
  quote: string;
  note?: string;
  createdAt: string;
}

export interface PdfPageNote {
  id: string;
  page: number;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface PdfDocumentMeta {
  id: string;
  title: string;
  fileName: string;
  fileSize: number;
  pageCount: number;
  subjectId?: string;
  tags: string[];
  bookmarks: number[];
  highlights: PdfHighlight[];
  pageNotes: PdfPageNote[];
  lastReadPage: number;
  hasEmbeddedText?: boolean;
  localUri?: string; // Used on Android native file storage
  createdAt: string;
  updatedAt: string;
}

export type QuestionType = 'mcq' | 'true-false' | 'short-answer';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  topic?: string;
  difficulty: DifficultyLevel;
}

export interface Quiz {
  id: string;
  title: string;
  description?: string;
  subjectId?: string;
  difficulty: DifficultyLevel;
  timeLimitMinutes?: number;
  questions: QuizQuestion[];
  sourceNoteId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuizAnswerRecord {
  questionId: string;
  givenAnswer: string;
  isCorrect: boolean;
  topic?: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  subjectId?: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  durationSeconds: number;
  answers: QuizAnswerRecord[];
  weakTopics: string[];
  completedAt: string;
}

export type CardConfidence = 'new' | 'difficult' | 'known';

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
  hint?: string;
  confidence: CardConfidence;
  reviewCount: number;
  intervalDays: number;
  nextReviewAt?: string;
  lastReviewedAt?: string;
  createdAt: string;
}

export interface FlashcardDeck {
  id: string;
  title: string;
  description?: string;
  subjectId?: string;
  isFavorite: boolean;
  cards: Flashcard[];
  createdAt: string;
  updatedAt: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';

export interface StudyTask {
  id: string;
  title: string;
  description?: string;
  subjectId?: string;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  priority: TaskPriority;
  isAssignment: boolean;
  completed: boolean;
  reminderEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TimetableSlot {
  id: string;
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  subjectId?: string;
  title: string;
  location?: string;
}

export interface ExamDate {
  id: string;
  title: string;
  subjectId?: string;
  date: string; // YYYY-MM-DD
  time?: string;
  syllabusNotes?: string;
  createdAt: string;
}

export interface StudySessionGoal {
  id: string;
  text: string;
  done: boolean;
}

export interface StudySession {
  id: string;
  title: string;
  subjectId?: string;
  durationMinutes: number;
  pomodoroFocusMinutes: number;
  pomodoroBreakMinutes: number;
  completedMinutes: number;
  goals: StudySessionGoal[];
  reflection?: string;
  mode: 'individual' | 'local-group';
  inviteNote?: string;
  status: 'active' | 'completed';
  startedAt: string;
  completedAt?: string;
}

export interface UserPreferences {
  displayName: string;
  institution?: string;
  course?: string;
  defaultSubject?: string;
  profileSetupDone?: boolean;
  language: LanguageCode;
  theme: ThemeMode;
  dailyTargetMinutes: number;
  pomodoroFocusMinutes: number;
  pomodoroBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  gradingSystem: GradingSystemId;
  customGradeScale: GradeScaleEntry[];
  notificationsEnabled: boolean;
  aiConsentRemembered: boolean;
  updatedAt: string;
}

export type StoreName =
  | 'subjects'
  | 'notes'
  | 'pdfMeta'
  | 'quizzes'
  | 'quizAttempts'
  | 'flashcardDecks'
  | 'tasks'
  | 'timetable'
  | 'exams'
  | 'studySessions'
  | 'preferences';

export interface BackupBundle {
  format: 'studycraft-backup';
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  includesPdfBlobs: boolean;
  data: {
    subjects: Subject[];
    notes: Note[];
    pdfMeta: PdfDocumentMeta[];
    quizzes: Quiz[];
    quizAttempts: QuizAttempt[];
    flashcardDecks: FlashcardDeck[];
    tasks: StudyTask[];
    timetable: TimetableSlot[];
    exams: ExamDate[];
    studySessions: StudySession[];
    preferences: UserPreferences | null;
  };
  pdfBlobsBase64?: Record<string, { mimeType: string; data: string }>;
}

export type SharePackItemType =
  | 'notes'
  | 'quizzes'
  | 'flashcardDecks'
  | 'schedule'
  | 'studySession';

export interface StudyResourcePack {
  format: 'studycraft-resource-pack';
  schemaVersion: number;
  packId: string;
  title: string;
  description?: string;
  authorLabel?: string;
  createdAt: string;
  notes?: Note[];
  quizzes?: Quiz[];
  flashcardDecks?: FlashcardDeck[];
  timetable?: TimetableSlot[];
  tasks?: StudyTask[];
  exams?: ExamDate[];
  studySessions?: StudySession[];
}

export type AITaskMode =
  | 'ask'
  | 'explain-simple'
  | 'explain-detailed'
  | 'step-by-step'
  | 'examples'
  | 'summary-short'
  | 'summary-long'
  | 'revision-notes'
  | 'chapter-explanation'
  | 'translate'
  | 'practice-questions'
  | 'mcq'
  | 'exam-prep';

export interface AIRequestPayload {
  mode: AITaskMode;
  prompt: string;
  contextText?: string;
  targetLanguage: LanguageCode;
  subject?: string;
  consentGiven: true;
}

export interface AIResponsePayload {
  ok: boolean;
  configured: boolean;
  provider?: string;
  model?: string;
  content?: string;
  error?: string;
  message?: string;
}

export interface StorageUsageSummary {
  totalBytesEstimate: number;
  quotaBytesEstimate: number | null;
  counts: Record<StoreName, number>;
  pdfBlobCount: number;
  pdfBlobBytes: number;
}
