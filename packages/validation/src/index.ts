import { z } from 'zod';
import {
  BACKUP_FORMAT,
  MAX_AI_CONTEXT_CHARS,
  MAX_AI_PROMPT_CHARS,
  MAX_PDF_UPLOAD_BYTES,
  RESOURCE_PACK_FORMAT,
} from '@studycraft/shared';

export const languageSchema = z.enum(['en', 'hi', 'mr']);
export const themeSchema = z.enum(['light', 'dark', 'system']);
export const difficultySchema = z.enum(['easy', 'medium', 'hard']);
export const prioritySchema = z.enum(['low', 'medium', 'high']);

export const subjectTopicSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  completed: z.boolean(),
});

export const subjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(120),
  code: z.string().max(40).optional(),
  color: z.string().min(1).max(30),
  icon: z.string().min(1).max(50),
  goalHoursPerWeek: z.number().min(0).max(168),
  topics: z.array(subjectTopicSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const noteSchema = z.object({
  id: z.string().min(1),
  title: z.string().max(250),
  content: z.string().max(500_000),
  subjectId: z.string().optional(),
  folder: z.string().max(100).default('General'),
  tags: z.array(z.string().max(50)).default([]),
  isFavorite: z.boolean().default(false),
  isArchived: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const pdfHighlightSchema = z.object({
  id: z.string().min(1),
  page: z.number().int().min(1),
  color: z.string().min(1).max(30),
  quote: z.string().max(5000),
  note: z.string().max(5000).optional(),
  createdAt: z.string(),
});

export const pdfPageNoteSchema = z.object({
  id: z.string().min(1),
  page: z.number().int().min(1),
  text: z.string().max(10000),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const pdfMetaSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(250),
  fileName: z.string().min(1).max(250),
  fileSize: z.number().min(0),
  pageCount: z.number().int().min(0),
  subjectId: z.string().optional(),
  tags: z.array(z.string().max(50)).default([]),
  bookmarks: z.array(z.number().int().min(1)).default([]),
  highlights: z.array(pdfHighlightSchema).default([]),
  pageNotes: z.array(pdfPageNoteSchema).default([]),
  lastReadPage: z.number().int().min(1).default(1),
  hasEmbeddedText: z.boolean().optional(),
  localUri: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const quizQuestionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['mcq', 'true-false', 'short-answer']),
  prompt: z.string().min(1).max(2000),
  options: z.array(z.string().max(500)).optional(),
  correctAnswer: z.string().min(1).max(1000),
  explanation: z.string().max(2000).optional(),
  topic: z.string().max(120).optional(),
  difficulty: difficultySchema.default('medium'),
});

export const quizSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  subjectId: z.string().optional(),
  difficulty: difficultySchema.default('medium'),
  timeLimitMinutes: z.number().min(1).max(360).optional(),
  questions: z.array(quizQuestionSchema).min(1),
  sourceNoteId: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const quizAttemptSchema = z.object({
  id: z.string().min(1),
  quizId: z.string().min(1),
  quizTitle: z.string().min(1),
  subjectId: z.string().optional(),
  score: z.number().min(0),
  totalQuestions: z.number().int().min(1),
  percentage: z.number().min(0).max(100),
  durationSeconds: z.number().min(0),
  answers: z.array(
    z.object({
      questionId: z.string(),
      givenAnswer: z.string(),
      isCorrect: z.boolean(),
      topic: z.string().optional(),
    })
  ),
  weakTopics: z.array(z.string()).default([]),
  completedAt: z.string(),
});

export const flashcardSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1).max(2000),
  answer: z.string().min(1).max(5000),
  hint: z.string().max(500).optional(),
  confidence: z.enum(['new', 'difficult', 'known']).default('new'),
  reviewCount: z.number().int().min(0).default(0),
  intervalDays: z.number().min(0).default(0),
  nextReviewAt: z.string().optional(),
  lastReviewedAt: z.string().optional(),
  createdAt: z.string(),
});

export const flashcardDeckSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  subjectId: z.string().optional(),
  isFavorite: z.boolean().default(false),
  cards: z.array(flashcardSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const taskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(250),
  description: z.string().max(2000).optional(),
  subjectId: z.string().optional(),
  dueDate: z.string().optional(),
  dueTime: z.string().optional(),
  priority: prioritySchema.default('medium'),
  isAssignment: z.boolean().default(false),
  completed: z.boolean().default(false),
  reminderEnabled: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const timetableSlotSchema = z.object({
  id: z.string().min(1),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  subjectId: z.string().optional(),
  title: z.string().min(1).max(150),
  location: z.string().max(120).optional(),
});

export const examDateSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  subjectId: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().optional(),
  syllabusNotes: z.string().max(4000).optional(),
  createdAt: z.string(),
});

export const studySessionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  subjectId: z.string().optional(),
  durationMinutes: z.number().int().min(1).max(720),
  pomodoroFocusMinutes: z.number().int().min(5).max(180),
  pomodoroBreakMinutes: z.number().int().min(1).max(60),
  completedMinutes: z.number().min(0),
  goals: z.array(z.object({ id: z.string(), text: z.string(), done: z.boolean() })).default([]),
  reflection: z.string().max(4000).optional(),
  mode: z.enum(['individual', 'local-group']).default('individual'),
  inviteNote: z.string().max(1000).optional(),
  status: z.enum(['active', 'completed']).default('active'),
  startedAt: z.string(),
  completedAt: z.string().optional(),
});

export const gradeScaleEntrySchema = z.object({
  label: z.string().min(1).max(10),
  minPercent: z.number().min(0).max(100),
  points: z.number().min(0).max(20),
});

export const preferencesSchema = z.object({
  displayName: z.string().min(1).max(80),
  institution: z.string().max(120).optional(),
  course: z.string().max(120).optional(),
  defaultSubject: z.string().max(120).optional(),
  profileSetupDone: z.boolean().optional(),
  language: languageSchema,
  theme: themeSchema,
  dailyTargetMinutes: z.number().int().min(15).max(960),
  pomodoroFocusMinutes: z.number().int().min(5).max(120),
  pomodoroBreakMinutes: z.number().int().min(1).max(60),
  pomodoroLongBreakMinutes: z.number().int().min(5).max(90),
  gradingSystem: z.enum(['indian-10', 'us-4', 'percentage', 'custom']),
  customGradeScale: z.array(gradeScaleEntrySchema).min(1),
  notificationsEnabled: z.boolean(),
  aiConsentRemembered: z.boolean(),
  updatedAt: z.string(),
});

export const backupBundleSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string(),
  appVersion: z.string(),
  includesPdfBlobs: z.boolean(),
  data: z.object({
    subjects: z.array(subjectSchema).default([]),
    notes: z.array(noteSchema).default([]),
    pdfMeta: z.array(pdfMetaSchema).default([]),
    quizzes: z.array(quizSchema).default([]),
    quizAttempts: z.array(quizAttemptSchema).default([]),
    flashcardDecks: z.array(flashcardDeckSchema).default([]),
    tasks: z.array(taskSchema).default([]),
    timetable: z.array(timetableSlotSchema).default([]),
    exams: z.array(examDateSchema).default([]),
    studySessions: z.array(studySessionSchema).default([]),
    preferences: preferencesSchema.nullable().default(null),
  }),
  pdfBlobsBase64: z
    .record(z.object({ mimeType: z.string(), data: z.string() }))
    .optional(),
});

export const resourcePackSchema = z.object({
  format: z.literal(RESOURCE_PACK_FORMAT),
  schemaVersion: z.number().int().min(1),
  packId: z.string().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  authorLabel: z.string().max(100).optional(),
  createdAt: z.string(),
  notes: z.array(noteSchema).optional(),
  quizzes: z.array(quizSchema).optional(),
  flashcardDecks: z.array(flashcardDeckSchema).optional(),
  timetable: z.array(timetableSlotSchema).optional(),
  tasks: z.array(taskSchema).optional(),
  exams: z.array(examDateSchema).optional(),
  studySessions: z.array(studySessionSchema).optional(),
});

export const aiRequestSchema = z.object({
  mode: z.enum([
    'ask',
    'explain-simple',
    'explain-detailed',
    'step-by-step',
    'examples',
    'summary-short',
    'summary-long',
    'revision-notes',
    'chapter-explanation',
    'translate',
    'practice-questions',
    'mcq',
    'exam-prep',
  ]),
  prompt: z.string().trim().min(1, 'Please enter a question or topic.').max(MAX_AI_PROMPT_CHARS),
  contextText: z.string().max(MAX_AI_CONTEXT_CHARS).optional(),
  targetLanguage: languageSchema.default('en'),
  subject: z.string().max(120).optional(),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: 'Explicit consent is required before sending content to an AI provider.' }),
  }),
});

export function validatePdfFile(file: { name: string; size: number; type?: string }): {
  valid: boolean;
  error?: string;
} {
  const lowerName = file.name.toLowerCase();
  const hasPdfExt = lowerName.endsWith('.pdf');
  const hasPdfMime = !file.type || file.type === 'application/pdf';

  if (!hasPdfExt && !hasPdfMime) {
    return { valid: false, error: 'Only PDF files (.pdf) are supported.' };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'The selected PDF file appears to be empty.' };
  }
  if (file.size > MAX_PDF_UPLOAD_BYTES) {
    return { valid: false, error: 'PDF file exceeds the 50 MB local safety limit.' };
  }
  return { valid: true };
}

export function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 5) return false;
  // "%PDF-"
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}
