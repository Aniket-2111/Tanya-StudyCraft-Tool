import type { GradeScaleEntry, LanguageCode, UserPreferences } from './types';

export const APP_NAME = 'STUDYCRAFT';
export const APP_VERSION = '1.0.0';
export const STORAGE_SCHEMA_VERSION = 1;
export const BACKUP_FORMAT = 'studycraft-backup';
export const RESOURCE_PACK_FORMAT = 'studycraft-resource-pack';

export const SUPPORTED_LANGUAGES: Array<{
  code: LanguageCode;
  name: string;
  nativeName: string;
}> = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
];

export const SUBJECT_COLORS = [
  '#4F46E5', // Indigo
  '#0EA5E9', // Sky
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#8B5CF6', // Violet
  '#EF4444', // Red
  '#14B8A6', // Teal
  '#F97316', // Orange
  '#6366F1', // Soft Indigo
];

export const SUBJECT_ICONS = [
  'BookOpen',
  'Calculator',
  'FlaskConical',
  'Atom',
  'Globe',
  'Code2',
  'Landmark',
  'Languages',
  'Music',
  'Palette',
  'Brain',
  'Microscope',
];

export const INDIAN_10_SCALE: GradeScaleEntry[] = [
  { label: 'O', minPercent: 90, points: 10 },
  { label: 'A+', minPercent: 80, points: 9 },
  { label: 'A', minPercent: 70, points: 8 },
  { label: 'B+', minPercent: 60, points: 7 },
  { label: 'B', minPercent: 55, points: 6 },
  { label: 'C', minPercent: 50, points: 5 },
  { label: 'P', minPercent: 40, points: 4 },
  { label: 'F', minPercent: 0, points: 0 },
];

export const US_4_SCALE: GradeScaleEntry[] = [
  { label: 'A', minPercent: 93, points: 4.0 },
  { label: 'A-', minPercent: 90, points: 3.7 },
  { label: 'B+', minPercent: 87, points: 3.3 },
  { label: 'B', minPercent: 83, points: 3.0 },
  { label: 'B-', minPercent: 80, points: 2.7 },
  { label: 'C+', minPercent: 77, points: 2.3 },
  { label: 'C', minPercent: 73, points: 2.0 },
  { label: 'C-', minPercent: 70, points: 1.7 },
  { label: 'D', minPercent: 60, points: 1.0 },
  { label: 'F', minPercent: 0, points: 0.0 },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  displayName: 'Student',
  language: 'en',
  theme: 'system',
  dailyTargetMinutes: 120,
  pomodoroFocusMinutes: 25,
  pomodoroBreakMinutes: 5,
  pomodoroLongBreakMinutes: 15,
  gradingSystem: 'indian-10',
  customGradeScale: INDIAN_10_SCALE,
  notificationsEnabled: false,
  aiConsentRemembered: false,
  updatedAt: new Date(0).toISOString(),
};

export const MOTIVATIONAL_MESSAGES: Record<LanguageCode, string[]> = {
  en: [
    'Small consistent study blocks beat marathon cramming every time.',
    'Understanding one tough concept today makes ten future chapters easier.',
    'Progress is built on quiet, focused minutes — start your next timer.',
    'Teach a concept in your own words to discover what you truly know.',
    'Rest and revision are part of learning, not breaks from it.',
    'Every mistake in a practice quiz is a gift before the real exam.',
    'Focus on clarity over speed; speed follows mastery.',
  ],
  hi: [
    'लगातार की गई छोटी पढ़ाई, एक दिन की रटाई से हमेशा बेहतर होती है।',
    'आज एक कठिन विषय समझ लिया, तो आगे के दस अध्याय आसान हो जाएंगे।',
    'सफलता शांत और एकाग्र मिनटों से बनती है — अपना टाइमर शुरू करें।',
    'किसी विषय को अपने शब्दों में समझाएं, यही असली समझ की पहचान है।',
    'रिवीज़न और आराम भी पढ़ाई का हिस्सा हैं, समय की बर्बादी नहीं।',
    'अभ्यास क्विज़ की हर गलती, मुख्य परीक्षा से पहले का सबसे बड़ा सबक है।',
    'गति से ज़्यादा स्पष्टता पर ध्यान दें; समझ के साथ गति अपने आप आती है।',
  ],
  mr: [
    'सतत केलेला छोटा अभ्यास एका दिवसाच्या घोकंपट्टीपेक्षा नेहमीच चांगला असतो.',
    'आज एक कठीण संकल्पना समजून घेतली तर पुढचे दहा धडे सोपे होतील.',
    'यश हे शांत आणि एकाग्र मिनिटांमधून घडते — तुमचा टायमर सुरू करा.',
    'एखादी संकल्पना स्वतःच्या शब्दांत समजावून सांगा, म्हणजे खरे ज्ञान पक्के होते.',
    'उजळणी आणि विश्रांती हे देखील अभ्यासाचेच भाग आहेत.',
    'सराव प्रश्नपत्रिकेतील प्रत्येक चूक ही परीक्षेपूर्वी मिळालेली मौल्यवान शिकवण आहे.',
    'वेगापेक्षा स्पष्टतेवर लक्ष द्या; विषय पक्का झाला की वेग आपोआप येतो.',
  ],
};

export const MAX_PDF_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_NOTE_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_AI_CONTEXT_CHARS = 12000;
export const MAX_AI_PROMPT_CHARS = 4000;

export const DAY_NAMES_SHORT: Record<LanguageCode, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  mr: ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
};
