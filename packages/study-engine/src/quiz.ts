import type {
  DifficultyLevel,
  Quiz,
  QuizAnswerRecord,
  QuizAttempt,
  QuizQuestion,
} from '@studycraft/shared';
import { createId, nowIso, stripMarkdown } from '@studycraft/shared';

export function scoreQuizAttempt(
  quiz: Quiz,
  givenAnswers: Record<string, string>,
  durationSeconds: number
): QuizAttempt {
  let score = 0;
  const weakTopicMap = new Map<string, number>();

  const records: QuizAnswerRecord[] = quiz.questions.map((q) => {
    const rawGiven = (givenAnswers[q.id] ?? '').trim();
    const expected = q.correctAnswer.trim();
    const isCorrect =
      q.type === 'short-answer'
        ? rawGiven.toLowerCase() === expected.toLowerCase() ||
          (expected.length >= 4 && rawGiven.toLowerCase().includes(expected.toLowerCase()))
        : rawGiven.toLowerCase() === expected.toLowerCase();

    if (isCorrect) {
      score += 1;
    } else if (q.topic) {
      weakTopicMap.set(q.topic, (weakTopicMap.get(q.topic) ?? 0) + 1);
    }

    return {
      questionId: q.id,
      givenAnswer: rawGiven,
      isCorrect,
      topic: q.topic,
    };
  });

  const totalQuestions = Math.max(1, quiz.questions.length);
  const percentage = Math.round((score / totalQuestions) * 100);
  const weakTopics = Array.from(weakTopicMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([topic]) => topic);

  return {
    id: createId('attempt'),
    quizId: quiz.id,
    quizTitle: quiz.title,
    subjectId: quiz.subjectId,
    score,
    totalQuestions: quiz.questions.length,
    percentage,
    durationSeconds: Math.max(0, Math.round(durationSeconds)),
    answers: records,
    weakTopics,
    completedAt: nowIso(),
  };
}

export function getRevisionRecommendations(attempts: QuizAttempt[]): Array<{
  topic: string;
  missCount: number;
  recommendation: string;
}> {
  const counts = new Map<string, number>();
  for (const attempt of attempts) {
    for (const ans of attempt.answers) {
      if (!ans.isCorrect && ans.topic) {
        counts.set(ans.topic, (counts.get(ans.topic) ?? 0) + 1);
      }
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([topic, missCount]) => ({
      topic,
      missCount,
      recommendation:
        missCount >= 3
          ? `High priority: revise notes and create flashcards for "${topic}".`
          : `Review key definitions and re-attempt practice questions on "${topic}".`,
    }));
}

/**
 * Generates simple local (offline, non-AI) practice questions directly from
 * student notes text using "Term: Definition" lines or key factual sentences.
 */
export function generateLocalQuestionsFromText(
  rawText: string,
  options: { maxQuestions?: number; difficulty?: DifficultyLevel; defaultTopic?: string } = {}
): QuizQuestion[] {
  const maxQuestions = options.maxQuestions ?? 6;
  const difficulty = options.difficulty ?? 'medium';
  const defaultTopic = options.defaultTopic ?? 'Notes Review';

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => stripMarkdown(l))
    .filter((l) => l.length >= 12);

  const termPairs: Array<{ term: string; def: string }> = [];
  for (const line of lines) {
    const match = line.match(/^([^:–-]{2,60})[:–-]\s*(.{10,240})$/);
    if (match) {
      const term = match[1].trim();
      const def = match[2].trim();
      if (term.split(/\s+/).length <= 7 && def.length >= 10) {
        termPairs.push({ term, def });
      }
    }
  }

  const questions: QuizQuestion[] = [];

  // Build MCQs from Term: Definition pairs when possible
  for (let i = 0; i < termPairs.length && questions.length < maxQuestions; i++) {
    const pair = termPairs[i];
    if (termPairs.length >= 2) {
      const distractors = termPairs
        .filter((_, idx) => idx !== i)
        .map((p) => p.term)
        .slice(0, 3);
      while (distractors.length < 3) {
        distractors.push(`Option ${distractors.length + 2}`);
      }
      const choices = [...distractors, pair.term].sort((a, b) => a.localeCompare(b));
      questions.push({
        id: createId('q'),
        type: 'mcq',
        prompt: `Which term best matches: "${pair.def}"?`,
        options: choices,
        correctAnswer: pair.term,
        explanation: `${pair.term}: ${pair.def}`,
        topic: defaultTopic,
        difficulty,
      });
    } else {
      questions.push({
        id: createId('q'),
        type: 'short-answer',
        prompt: `Define or explain: "${pair.term}"`,
        correctAnswer: pair.def,
        explanation: `${pair.term}: ${pair.def}`,
        topic: defaultTopic,
        difficulty,
      });
    }
  }

  // Fallback: fill-in-the-blank short-answer from sentences
  if (questions.length < maxQuestions) {
    const sentences = stripMarkdown(rawText)
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 30 && s.length <= 220);

    for (const sentence of sentences) {
      if (questions.length >= maxQuestions) break;
      const words = sentence
        .split(/\s+/)
        .map((w) => w.replace(/[^a-zA-Z0-9\u0900-\u097F-]/g, ''))
        .filter((w) => w.length >= 6);
      if (words.length === 0) continue;
      const targetWord = words[Math.min(Math.floor(words.length / 2), words.length - 1)];
      if (!targetWord) continue;
      const masked = sentence.replace(targetWord, '________');
      if (masked === sentence) continue;

      questions.push({
        id: createId('q'),
        type: 'short-answer',
        prompt: `Fill in the blank: ${masked}`,
        correctAnswer: targetWord,
        explanation: `Full sentence: ${sentence}`,
        topic: defaultTopic,
        difficulty,
      });
    }
  }

  return questions.slice(0, maxQuestions);
}
