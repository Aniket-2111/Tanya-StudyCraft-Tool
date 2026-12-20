import type { GradeScaleEntry } from '@studycraft/shared';
import { INDIAN_10_SCALE, US_4_SCALE } from '@studycraft/shared';

export interface TextMetrics {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTimeMinutes: number;
}

export function analyzeTextMetrics(text: string, wordsPerMinute = 200): TextMetrics {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      words: 0,
      characters: 0,
      charactersNoSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      readingTimeMinutes: 0,
    };
  }
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
  const paragraphs = trimmed.split(/\r?\n\s*\r?\n/).filter((p) => p.trim().length > 0).length;
  const readingTimeMinutes = Math.max(1, Math.ceil(words / Math.max(60, wordsPerMinute)));
  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    readingTimeMinutes,
  };
}

export function calculatePercentage(obtained: number, total: number): number {
  if (!Number.isFinite(obtained) || !Number.isFinite(total) || total <= 0) return 0;
  return Number(((obtained / total) * 100).toFixed(2));
}

export interface CourseGradeInput {
  name: string;
  credits: number;
  percentOrPoints: number;
  inputMode?: 'percent' | 'points';
}

export function calculateGPA(
  courses: CourseGradeInput[],
  scaleId: 'indian-10' | 'us-4' | 'percentage' | 'custom',
  customScale?: GradeScaleEntry[]
): { gpa: number; totalCredits: number; scaleMax: number; averagePercent: number } {
  const valid = courses.filter((c) => Number.isFinite(c.credits) && c.credits > 0);
  if (valid.length === 0) {
    return { gpa: 0, totalCredits: 0, scaleMax: scaleId === 'us-4' ? 4 : scaleId === 'indian-10' ? 10 : 100, averagePercent: 0 };
  }

  const scale =
    scaleId === 'indian-10'
      ? INDIAN_10_SCALE
      : scaleId === 'us-4'
      ? US_4_SCALE
      : scaleId === 'custom' && customScale?.length
      ? [...customScale].sort((a, b) => b.minPercent - a.minPercent)
      : null;

  const scaleMax = scale ? Math.max(...scale.map((s) => s.points)) : 100;

  let totalCredits = 0;
  let weightedPoints = 0;
  let weightedPercent = 0;

  for (const c of valid) {
    totalCredits += c.credits;
    if (c.inputMode === 'points' || !scale) {
      weightedPoints += c.percentOrPoints * c.credits;
      weightedPercent += (scale ? (c.percentOrPoints / scaleMax) * 100 : c.percentOrPoints) * c.credits;
    } else {
      const matched = scale.find((s) => c.percentOrPoints >= s.minPercent) ?? scale[scale.length - 1];
      weightedPoints += matched.points * c.credits;
      weightedPercent += c.percentOrPoints * c.credits;
    }
  }

  return {
    gpa: Number((weightedPoints / totalCredits).toFixed(2)),
    totalCredits: Number(totalCredits.toFixed(2)),
    scaleMax,
    averagePercent: Number((weightedPercent / totalCredits).toFixed(2)),
  };
}

export type UnitCategory = 'length' | 'mass' | 'temperature' | 'data' | 'time' | 'speed';

const LINEAR_UNITS: Record<Exclude<UnitCategory, 'temperature'>, Record<string, number>> = {
  length: {
    mm: 0.001,
    cm: 0.01,
    m: 1,
    km: 1000,
    in: 0.0254,
    ft: 0.3048,
    mi: 1609.344,
  },
  mass: {
    mg: 0.000001,
    g: 0.001,
    kg: 1,
    lb: 0.45359237,
    oz: 0.028349523125,
  },
  data: {
    B: 1,
    KB: 1024,
    MB: 1024 ** 2,
    GB: 1024 ** 3,
    TB: 1024 ** 4,
  },
  time: {
    s: 1,
    min: 60,
    hr: 3600,
    day: 86400,
  },
  speed: {
    'm/s': 1,
    'km/h': 1 / 3.6,
    mph: 0.44704,
  },
};

export function getUnitOptions(category: UnitCategory): string[] {
  if (category === 'temperature') return ['C', 'F', 'K'];
  return Object.keys(LINEAR_UNITS[category]);
}

export function convertUnit(
  category: UnitCategory,
  value: number,
  fromUnit: string,
  toUnit: string
): number {
  if (!Number.isFinite(value)) return NaN;
  if (fromUnit === toUnit) return value;

  if (category === 'temperature') {
    let celsius = value;
    if (fromUnit === 'F') celsius = ((value - 32) * 5) / 9;
    else if (fromUnit === 'K') celsius = value - 273.15;

    let out = celsius;
    if (toUnit === 'F') out = (celsius * 9) / 5 + 32;
    else if (toUnit === 'K') out = celsius + 273.15;
    return Number(out.toFixed(4));
  }

  const table = LINEAR_UNITS[category];
  const fromFactor = table[fromUnit];
  const toFactor = table[toUnit];
  if (!fromFactor || !toFactor) throw new Error('Unsupported unit conversion.');
  return Number(((value * fromFactor) / toFactor).toPrecision(10));
}

export interface CitationInput {
  author: string;
  title: string;
  year: string;
  source?: string;
  publisher?: string;
  url?: string;
}

export function formatCitation(
  input: CitationInput,
  style: 'APA' | 'MLA' | 'Chicago' | 'IEEE'
): string {
  const author = input.author.trim() || 'Unknown Author';
  const title = input.title.trim() || 'Untitled Source';
  const year = input.year.trim() || 'n.d.';
  const source = input.source?.trim();
  const publisher = input.publisher?.trim();
  const url = input.url?.trim();

  switch (style) {
    case 'APA':
      return `${author} (${year}). ${title}.${source ? ` ${source}.` : ''}${publisher ? ` ${publisher}.` : ''}${url ? ` ${url}` : ''}`;
    case 'MLA':
      return `${author}. "${title}."${source ? ` ${source},` : ''}${publisher ? ` ${publisher},` : ''} ${year}.${url ? ` ${url}.` : ''}`;
    case 'Chicago':
      return `${author}. ${year}. "${title}."${source ? ` ${source}.` : ''}${publisher ? ` ${publisher}.` : ''}${url ? ` ${url}.` : ''}`;
    case 'IEEE':
      return `${author}, "${title},"${source ? ` ${source},` : ''}${publisher ? ` ${publisher},` : ''} ${year}.${url ? ` [Online]. Available: ${url}` : ''}`;
  }
}
