import type { CardConfidence, Flashcard, FlashcardDeck } from '@studycraft/shared';

export function reviewFlashcard(
  card: Flashcard,
  rating: Exclude<CardConfidence, 'new'>,
  now = new Date()
): Flashcard {
  const prevInterval = card.intervalDays || 0;
  let nextIntervalDays: number;

  if (rating === 'difficult') {
    nextIntervalDays = 1;
  } else {
    // Simple spaced repetition schedule: 1 -> 3 -> 7 -> 14 -> 30 days
    if (prevInterval < 1) nextIntervalDays = 1;
    else if (prevInterval < 3) nextIntervalDays = 3;
    else if (prevInterval < 7) nextIntervalDays = 7;
    else if (prevInterval < 14) nextIntervalDays = 14;
    else nextIntervalDays = Math.min(60, Math.round(prevInterval * 2));
  }

  const nextDate = new Date(now.getTime() + nextIntervalDays * 24 * 60 * 60 * 1000);

  return {
    ...card,
    confidence: rating,
    reviewCount: (card.reviewCount ?? 0) + 1,
    intervalDays: nextIntervalDays,
    lastReviewedAt: now.toISOString(),
    nextReviewAt: nextDate.toISOString(),
  };
}

export function getDeckStats(deck: FlashcardDeck, now = new Date()): {
  total: number;
  known: number;
  difficult: number;
  newCount: number;
  dueCount: number;
  masteryPercent: number;
} {
  const total = deck.cards.length;
  let known = 0;
  let difficult = 0;
  let newCount = 0;
  let dueCount = 0;
  const nowMs = now.getTime();

  for (const card of deck.cards) {
    if (card.confidence === 'known') known += 1;
    else if (card.confidence === 'difficult') difficult += 1;
    else newCount += 1;

    if (!card.nextReviewAt || new Date(card.nextReviewAt).getTime() <= nowMs) {
      dueCount += 1;
    }
  }

  const masteryPercent = total === 0 ? 0 : Math.round((known / total) * 100);
  return { total, known, difficult, newCount, dueCount, masteryPercent };
}
