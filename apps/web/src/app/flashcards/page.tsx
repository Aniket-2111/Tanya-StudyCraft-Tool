'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Layers,
  Play,
  Plus,
  QrCode,
  RotateCw,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  createId,
  nowIso,
  sanitizeFileName,
  truncateText,
  type Flashcard,
  type FlashcardDeck,
  type Subject,
} from '@studycraft/shared';
import { flashcardDeckSchema } from '@studycraft/validation';
import { getDeckStats, reviewFlashcard } from '@studycraft/study-engine';
import { useStudyCraft } from '@/components/StudyCraftProvider';
import { QrModal } from '@/components/QrModal';
import { downloadJson, readFileAsText } from '@/lib/client-files';

export default function FlashcardsPage() {
  const { db, dataVersion, bumpDataVersion, toast, t } = useStudyCraft();
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newSubjectId, setNewSubjectId] = useState('');

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [hint, setHint] = useState('');

  const [studyMode, setStudyMode] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [qrDeck, setQrDeck] = useState<FlashcardDeck | null>(null);

  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    (async () => {
      const [d, s] = await Promise.all([db.getAll('flashcardDecks'), db.getAll('subjects')]);
      const sorted = d.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || b.updatedAt.localeCompare(a.updatedAt));
      setDecks(sorted);
      setSubjects(s);
      if (!selectedId && sorted.length > 0) setSelectedId(sorted[0].id);
    })();
  }, [db, dataVersion, selectedId]);

  const activeDeck = decks.find((d) => d.id === selectedId) ?? null;

  const createDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const deck: FlashcardDeck = {
      id: createId('deck'),
      title: newTitle.trim(),
      subjectId: newSubjectId || undefined,
      isFavorite: false,
      cards: [],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await db.put('flashcardDecks', deck);
    setNewTitle('');
    setSelectedId(deck.id);
    bumpDataVersion();
    toast('Flashcard deck created', 'success');
  };

  const addCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDeck || !question.trim() || !answer.trim()) return;
    const card: Flashcard = {
      id: createId('card'),
      question: question.trim(),
      answer: answer.trim(),
      hint: hint.trim() || undefined,
      confidence: 'new',
      reviewCount: 0,
      intervalDays: 0,
      createdAt: nowIso(),
    };
    const updated: FlashcardDeck = {
      ...activeDeck,
      cards: [...activeDeck.cards, card],
      updatedAt: nowIso(),
    };
    await db.put('flashcardDecks', updated);
    setQuestion('');
    setAnswer('');
    setHint('');
    bumpDataVersion();
    toast('Card added', 'success');
  };

  const deleteCard = async (cardId: string) => {
    if (!activeDeck) return;
    const updated: FlashcardDeck = {
      ...activeDeck,
      cards: activeDeck.cards.filter((c) => c.id !== cardId),
      updatedAt: nowIso(),
    };
    await db.put('flashcardDecks', updated);
    bumpDataVersion();
  };

  const toggleFavorite = async (deck: FlashcardDeck) => {
    await db.put('flashcardDecks', { ...deck, isFavorite: !deck.isFavorite, updatedAt: nowIso() });
    bumpDataVersion();
  };

  const deleteDeck = async (id: string) => {
    await db.delete('flashcardDecks', id);
    if (selectedId === id) setSelectedId(null);
    setStudyMode(false);
    bumpDataVersion();
    toast('Deck deleted', 'info');
  };

  const rateCard = async (rating: 'known' | 'difficult') => {
    if (!activeDeck || !activeDeck.cards[cardIndex]) return;
    const target = activeDeck.cards[cardIndex];
    const reviewed = reviewFlashcard(target, rating);
    const updated: FlashcardDeck = {
      ...activeDeck,
      cards: activeDeck.cards.map((c) => (c.id === target.id ? reviewed : c)),
      updatedAt: nowIso(),
    };
    await db.put('flashcardDecks', updated);
    setFlipped(false);
    if (cardIndex + 1 < activeDeck.cards.length) {
      setCardIndex((i) => i + 1);
    } else {
      setStudyMode(false);
      setCardIndex(0);
      toast('Revision round completed!', 'success');
    }
    bumpDataVersion();
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await readFileAsText(file));
      const validated = flashcardDeckSchema.safeParse(parsed);
      if (!validated.success) {
        toast('Invalid flashcard deck file.', 'error');
        return;
      }
      const imported: FlashcardDeck = { ...validated.data, id: createId('deck'), updatedAt: nowIso() };
      await db.put('flashcardDecks', imported);
      setSelectedId(imported.id);
      bumpDataVersion();
      toast('Deck imported locally', 'success');
    } catch {
      toast('Failed to import deck.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.nav.flashcards}</h1>
          <p className="text-sm text-neutral-500">
            Active recall decks with spaced revision tracking stored locally on your device.
          </p>
        </div>
        <div>
          <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
          <button type="button" onClick={() => importRef.current?.click()} className="sc-btn-secondary">
            <Upload className="h-4 w-4" />
            Import Deck
          </button>
        </div>
      </div>

      <form onSubmit={createDeck} className="sc-card grid gap-3 p-4 sm:grid-cols-12">
        <input
          className="sc-input sm:col-span-6"
          placeholder="New deck title (e.g., Chemistry Formulas)"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          required
        />
        <select
          className="sc-input sm:col-span-4"
          value={newSubjectId}
          onChange={(e) => setNewSubjectId(e.target.value)}
        >
          <option value="">No subject linked</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button type="submit" className="sc-btn-primary sm:col-span-2">
          <Plus className="h-4 w-4" />
          Create
        </button>
      </form>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-4">
          {decks.length === 0 ? (
            <div className="sc-card p-6 text-center text-sm text-neutral-500">
              <Layers className="mx-auto mb-2 h-8 w-8 text-neutral-400" />
              No decks yet. Create your first deck above.
            </div>
          ) : (
            decks.map((deck) => {
              const stats = getDeckStats(deck);
              return (
                <button
                  key={deck.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(deck.id);
                    setStudyMode(false);
                    setCardIndex(0);
                    setFlipped(false);
                  }}
                  className={`sc-card flex w-full flex-col gap-2 p-4 text-left transition ${
                    selectedId === deck.id ? 'border-neutral-700 ring-2 ring-neutral-900/20' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{deck.title}</span>
                    {deck.isFavorite && <Star className="h-4 w-4 shrink-0 fill-neutral-900 text-neutral-400" />}
                  </div>
                  <div className="flex justify-between text-xs text-neutral-500">
                    <span>{stats.total} cards · {stats.dueCount} due</span>
                    <span>{stats.masteryPercent}% mastered</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <div className="h-full bg-neutral-800 transition-all" style={{ width: `${stats.masteryPercent}%` }} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-8">
          {!activeDeck ? (
            <div className="sc-card p-8 text-center text-sm text-neutral-500">Select a deck to manage cards or start revision.</div>
          ) : studyMode && activeDeck.cards[cardIndex] ? (
            <div className="sc-card space-y-5 p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">
                  {activeDeck.title} · Card {cardIndex + 1} / {activeDeck.cards.length}
                </span>
                <button type="button" onClick={() => setStudyMode(false)} className="sc-btn-secondary py-1.5 text-xs">
                  Exit Revision
                </button>
              </div>

              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center transition hover:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-white"
              >
                <span className="sc-badge mb-3 bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400">
                  {flipped ? 'Answer' : 'Question'}
                </span>
                <p className="text-lg font-semibold leading-relaxed">
                  {flipped ? activeDeck.cards[cardIndex].answer : activeDeck.cards[cardIndex].question}
                </p>
                {!flipped && activeDeck.cards[cardIndex].hint && (
                  <p className="mt-3 text-xs text-neutral-500">Hint: {activeDeck.cards[cardIndex].hint}</p>
                )}
                <span className="mt-6 inline-flex items-center gap-1 text-xs text-neutral-400">
                  <RotateCw className="h-3.5 w-3.5" /> Tap card to flip
                </span>
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => rateCard('difficult')}
                  className="sc-btn-secondary border-neutral-300 bg-neutral-100 text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900/40 dark:text-neutral-200"
                >
                  Difficult (Review Tomorrow)
                </button>
                <button
                  type="button"
                  onClick={() => rateCard('known')}
                  className="sc-btn-primary bg-neutral-950 hover:bg-neutral-800"
                >
                  Known (Space Out)
                </button>
              </div>
            </div>
          ) : (
            <div className="sc-card space-y-5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold">{activeDeck.title}</h2>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={activeDeck.cards.length === 0}
                    onClick={() => {
                      setCardIndex(0);
                      setFlipped(false);
                      setStudyMode(true);
                    }}
                    className="sc-btn-primary py-1.5 text-xs"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Revise
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(activeDeck)}
                    className="sc-btn-secondary py-1.5 px-2.5 text-xs"
                  >
                    <Star className={`h-3.5 w-3.5 ${activeDeck.isFavorite ? 'fill-neutral-900 text-neutral-400' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadJson(activeDeck, `${sanitizeFileName(activeDeck.title)}.studycraft-deck.json`)}
                    className="sc-btn-secondary py-1.5 px-2.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrDeck(activeDeck)}
                    className="sc-btn-secondary py-1.5 px-2.5 text-xs"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDeck(activeDeck.id)}
                    className="sc-btn-secondary py-1.5 px-2.5 text-xs text-neutral-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <form onSubmit={addCard} className="grid gap-2.5 rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800/50">
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Add Flashcard</p>
                <input
                  className="sc-input"
                  placeholder="Front / Question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  required
                />
                <input
                  className="sc-input"
                  placeholder="Back / Answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  required
                />
                <div className="flex gap-2">
                  <input
                    className="sc-input"
                    placeholder="Optional hint"
                    value={hint}
                    onChange={(e) => setHint(e.target.value)}
                  />
                  <button type="submit" className="sc-btn-primary shrink-0">
                    Add Card
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {activeDeck.cards.length === 0 ? (
                  <p className="text-xs text-neutral-500">No cards in this deck yet.</p>
                ) : (
                  activeDeck.cards.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-neutral-200 p-3 text-sm dark:border-neutral-800"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{c.question}</p>
                        <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">{c.answer}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`sc-badge capitalize ${
                            c.confidence === 'known'
                              ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                              : c.confidence === 'difficult'
                              ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400'
                              : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                          }`}
                        >
                          {c.confidence}
                        </span>
                        <button type="button" onClick={() => deleteCard(c.id)} className="text-neutral-400 hover:text-neutral-700">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <QrModal
        open={Boolean(qrDeck)}
        title={qrDeck?.title ?? 'Deck'}
        subtitle="Compact flashcard summary QR code."
        payload={
          qrDeck
            ? truncateText(
                `${qrDeck.title}\n${qrDeck.cards.map((c) => `Q: ${c.question} | A: ${c.answer}`).join('\n')}`,
                1800
              )
            : ''
        }
        onClose={() => setQrDeck(null)}
      />
    </div>
  );
}
