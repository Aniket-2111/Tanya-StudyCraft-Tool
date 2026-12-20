import { describe, expect, it } from 'vitest';
import {
  analyzeTextMetrics,
  calculateGPA,
  calculatePercentage,
  computeStudyStreakDays,
  computeWeeklyProgress,
  convertUnit,
  evaluateScientificExpression,
  formatCitation,
  generateLocalQuestionsFromText,
  getDeckStats,
  getRevisionRecommendations,
  reviewFlashcard,
  scoreQuizAttempt,
} from '@studycraft/study-engine';
import type { FlashcardDeck, Quiz, StudySession } from '@studycraft/shared';

describe('study-engine', () => {
  it('scores quizzes and identifies weak topics', () => {
    const quiz: Quiz = {
      id: 'q1',
      title: 'Cell Biology',
      difficulty: 'medium',
      questions: [
        { id: '1', type: 'mcq', prompt: 'Powerhouse?', options: ['Mitochondria', 'Ribosome'], correctAnswer: 'Mitochondria', topic: 'Organelles', difficulty: 'easy' },
        { id: '2', type: 'true-false', prompt: 'DNA is in cytoplasm only.', options: ['True', 'False'], correctAnswer: 'False', topic: 'Nucleus', difficulty: 'easy' },
        { id: '3', type: 'short-answer', prompt: 'Name green pigment.', correctAnswer: 'Chlorophyll', topic: 'Photosynthesis', difficulty: 'medium' },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const attempt = scoreQuizAttempt(quiz, { '1': 'Mitochondria', '2': 'True', '3': 'It is chlorophyll pigment' }, 45);
    expect(attempt.score).toBe(2);
    expect(attempt.percentage).toBe(67);
    expect(attempt.weakTopics).toEqual(['Nucleus']);

    const recs = getRevisionRecommendations([attempt]);
    expect(recs[0].topic).toBe('Nucleus');
  });

  it('generates local practice questions from structured notes without AI', () => {
    const text = `
Mitochondria: Organelle that produces ATP energy for the cell.
Ribosome: Molecular machine responsible for protein synthesis.
Chloroplast: Plant organelle where photosynthesis takes place.
    `;
    const qs = generateLocalQuestionsFromText(text, { maxQuestions: 4, defaultTopic: 'Bio' });
    expect(qs.length).toBeGreaterThanOrEqual(3);
    expect(qs[0].type).toBe('mcq');
    expect(qs[0].options?.includes(qs[0].correctAnswer)).toBe(true);
  });

  it('schedules flashcards and tracks mastery', () => {
    const now = new Date('2026-12-20T10:00:00.000Z');
    const deck: FlashcardDeck = {
      id: 'd1',
      title: 'Vocab',
      isFavorite: true,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      cards: [
        { id: 'c1', question: 'Q1', answer: 'A1', confidence: 'new', reviewCount: 0, intervalDays: 0, createdAt: now.toISOString() },
        { id: 'c2', question: 'Q2', answer: 'A2', confidence: 'new', reviewCount: 0, intervalDays: 0, createdAt: now.toISOString() },
      ],
    };

    deck.cards[0] = reviewFlashcard(deck.cards[0], 'known', now);
    deck.cards[1] = reviewFlashcard(deck.cards[1], 'difficult', now);
    expect(deck.cards[0].intervalDays).toBe(1);
    expect(deck.cards[1].confidence).toBe('difficult');

    const stats = getDeckStats(deck, now);
    expect(stats.known).toBe(1);
    expect(stats.difficult).toBe(1);
    expect(stats.masteryPercent).toBe(50);
  });

  it('computes real study streaks and weekly progress', () => {
    const ref = new Date('2026-12-20T12:00:00');
    const sessions: StudySession[] = [
      { id: 's1', title: 'Math', durationMinutes: 30, pomodoroFocusMinutes: 25, pomodoroBreakMinutes: 5, completedMinutes: 30, goals: [], mode: 'individual', status: 'completed', startedAt: '2026-12-20T09:00:00', completedAt: '2026-12-20T09:30:00' },
      { id: 's2', title: 'Physics', durationMinutes: 45, pomodoroFocusMinutes: 25, pomodoroBreakMinutes: 5, completedMinutes: 45, goals: [], mode: 'individual', status: 'completed', startedAt: '2026-12-19T15:00:00', completedAt: '2026-12-19T15:45:00' },
      { id: 's3', title: 'Old', durationMinutes: 20, pomodoroFocusMinutes: 25, pomodoroBreakMinutes: 5, completedMinutes: 20, goals: [], mode: 'individual', status: 'completed', startedAt: '2026-12-10T10:00:00', completedAt: '2026-12-10T10:20:00' },
    ];
    expect(computeStudyStreakDays(sessions, [], ref)).toBe(2);
    const weekly = computeWeeklyProgress(sessions, ref);
    expect(weekly.length).toBe(7);
    expect(weekly[6].minutes).toBe(30);
    expect(weekly[5].minutes).toBe(45);
  });

  it('evaluates scientific expressions safely without eval', () => {
    expect(evaluateScientificExpression('2 + 3 * 4')).toBe(14);
    expect(evaluateScientificExpression('(2 + 3) ^ 2')).toBe(25);
    expect(evaluateScientificExpression('sin(30)', 'deg')).toBeCloseTo(0.5, 6);
    expect(evaluateScientificExpression('sqrt(144) + 5!')).toBe(132);
    expect(evaluateScientificExpression('log(1000)')).toBe(3);
    expect(() => evaluateScientificExpression('1 / 0')).toThrow(/zero/i);
    expect(() => evaluateScientificExpression('alert(1)')).toThrow();
  });

  it('computes text metrics, percentage, GPA, units, and citations', () => {
    const metrics = analyzeTextMetrics('Hello world. This is StudyCraft!\n\nSecond paragraph here.');
    expect(metrics.words).toBe(8);
    expect(metrics.paragraphs).toBe(2);
    expect(calculatePercentage(450, 500)).toBe(90);

    const gpa = calculateGPA(
      [
        { name: 'Math', credits: 4, percentOrPoints: 92 },
        { name: 'Physics', credits: 3, percentOrPoints: 76 },
      ],
      'indian-10'
    );
    expect(gpa.scaleMax).toBe(10);
    expect(gpa.gpa).toBeCloseTo((4 * 10 + 3 * 8) / 7, 2);

    expect(convertUnit('length', 2, 'km', 'm')).toBe(2000);
    expect(convertUnit('temperature', 100, 'C', 'F')).toBe(212);
    expect(formatCitation({ author: 'Cormen et al.', title: 'CLRS', year: '2022', publisher: 'MIT Press' }, 'APA')).toContain('(2022)');
  });
});
