import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCw,
  Shuffle,
  X,
} from 'lucide-react';
import type { Flashcard, StudyDocument } from '../types/study';

interface FlashcardsPageProps {
  flashcards: Flashcard[];
  documents: StudyDocument[];
  initialDocId?: string;
  onToggleMastered: (cardId: string) => void;
  onCreateCard: (card: Flashcard) => void;
  onGenerateFromDoc: (docId: string) => number;
}

export const FlashcardsPage: React.FC<FlashcardsPageProps> = ({
  flashcards,
  documents,
  initialDocId,
  onToggleMastered,
  onCreateCard,
  onGenerateFromDoc,
}) => {
  const initialCourse = useMemo(() => {
    if (!initialDocId) return 'All';
    return documents.find((d) => d.id === initialDocId)?.courseCode ?? 'All';
  }, [initialDocId, documents]);

  const [courseFilter, setCourseFilter] = useState<string>(initialCourse);
  const [masteryFilter, setMasteryFilter] = useState<
    'all' | 'learning' | 'mastered'
  >('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState<string[] | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newDocId, setNewDocId] = useState(documents[0]?.id ?? '');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const courses = useMemo(
    () => ['All', ...Array.from(new Set(flashcards.map((c) => c.courseCode)))],
    [flashcards],
  );

  const deck = useMemo(() => {
    const filtered = flashcards.filter((c) => {
      if (courseFilter !== 'All' && c.courseCode !== courseFilter) return false;
      if (masteryFilter === 'learning' && c.mastered) return false;
      if (masteryFilter === 'mastered' && !c.mastered) return false;
      return true;
    });
    if (!shuffleSeed) return filtered;
    const order = new Map(shuffleSeed.map((id, idx) => [id, idx]));
    return [...filtered].sort(
      (a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999),
    );
  }, [flashcards, courseFilter, masteryFilter, shuffleSeed]);

  const safeIndex = deck.length > 0 ? Math.min(currentIndex, deck.length - 1) : 0;
  const currentCard = deck[safeIndex] ?? null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        showCreateModal ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.code === 'ArrowRight' && deck.length > 1) {
        setIsFlipped(false);
        setCurrentIndex((i) => (i + 1) % deck.length);
      } else if (e.code === 'ArrowLeft' && deck.length > 1) {
        setIsFlipped(false);
        setCurrentIndex((i) => (i - 1 + deck.length) % deck.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deck.length, showCreateModal]);

  const handleShuffle = () => {
    const ids = deck.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffleSeed(ids);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const doc = documents.find((d) => d.id === newDocId) ?? documents[0];
    if (!newFront.trim() || !newBack.trim() || !doc) return;
    onCreateCard({
      id: `fc-${Date.now()}`,
      documentId: doc.id,
      courseCode: doc.courseCode,
      front: newFront.trim(),
      back: newBack.trim(),
      mastered: false,
      reviewCount: 0,
    });
    setNewFront('');
    setNewBack('');
    setShowCreateModal(false);
    setFeedbackMessage(`Added card to ${doc.courseCode}.`);
  };

  const handleExtractCards = () => {
    const targetDoc =
      documents.find((d) =>
        courseFilter === 'All'
          ? d.content.trim().length > 0
          : d.courseCode === courseFilter && d.content.trim().length > 0,
      ) ?? null;
    if (!targetDoc) {
      setFeedbackMessage('Add lecture notes to a document first to extract cards.');
      return;
    }
    const addedCount = onGenerateFromDoc(targetDoc.id);
    setFeedbackMessage(
      addedCount > 0
        ? `Added ${addedCount} new flashcards from ${targetDoc.courseCode}.`
        : `All extracted key terms from ${targetDoc.courseCode} are already in your deck.`,
    );
  };

  const masteredTotal = flashcards.filter((c) => c.mastered).length;

  return (
    <div className="space-y-6 animate-view-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Flashcards
          </h1>
          <p className="text-sm text-[#8D9CBD] mt-1 tabular-nums">
            {masteredTotal} of {flashcards.length} cards mastered · Press Space to flip
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExtractCards}
            className="px-3.5 py-2 text-xs font-medium text-[#D6DEF2] border border-white/[0.12] hover:border-white/[0.24] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Extract from Notes
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Card</span>
          </button>
        </div>
      </div>

      {feedbackMessage && (
        <div className="flex items-center justify-between rounded-lg border border-[#4F7DF3]/30 bg-[#132244] px-4 py-2.5 text-xs text-[#C7D7FE]">
          <span>{feedbackMessage}</span>
          <button
            type="button"
            onClick={() => setFeedbackMessage('')}
            className="text-[#8FA8F8] hover:text-white cursor-pointer"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setCurrentIndex(0);
              setIsFlipped(false);
              setShuffleSeed(null);
            }}
            aria-label="Filter flashcards by course"
            className="rounded-lg border border-white/[0.1] bg-[#10192E] px-3 py-2 text-xs font-medium text-white focus:border-[#4F7DF3] focus:outline-none cursor-pointer"
          >
            {courses.map((code) => (
              <option key={code} value={code}>
                {code === 'All' ? 'All courses' : code}
              </option>
            ))}
          </select>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D1528] border border-white/[0.07]"
            role="tablist"
            aria-label="Filter by mastery status"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'learning', label: 'Still Learning' },
                { id: 'mastered', label: 'Mastered' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={masteryFilter === tab.id}
                onClick={() => {
                  setMasteryFilter(tab.id);
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  masteryFilter === tab.id
                    ? 'bg-[#1D2B4C] text-white'
                    : 'text-[#8D9CBD] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={deck.length < 2}
          onClick={handleShuffle}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9EB7FF] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Shuffle deck</span>
        </button>
      </div>

      {/* Flip Card Stage */}
      {!currentCard ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#10192E] p-12 text-center">
          <p className="text-sm font-medium text-white">No flashcards in this view</p>
          <p className="text-xs text-[#8D9CBD] mt-1">
            Switch filters or create a new card to keep reviewing.
          </p>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-5 pt-2">
          <div className="flex items-center justify-between text-xs text-[#8D9CBD]">
            <span className="tabular-nums">
              Card {safeIndex + 1} of {deck.length}
            </span>
            <span>
              {currentCard.courseCode} ·{' '}
              {currentCard.mastered ? 'Mastered' : 'Still Learning'}
            </span>
          </div>

          <div
            className="perspective-1200 cursor-pointer"
            onClick={() => setIsFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            aria-label={
              isFlipped
                ? 'Flashcard answer side. Click or press Space to show question.'
                : 'Flashcard question side. Click or press Space to show answer.'
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setIsFlipped((f) => !f);
              }
            }}
          >
            <div
              className={`relative h-[290px] sm:h-[320px] w-full transition-transform duration-500 transform-style-3d ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
              style={{
                transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* Front Side */}
              <div className="absolute inset-0 backface-hidden rounded-2xl border border-white/[0.1] bg-[#10192E] p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[#8FA8F8]">
                  <span>Question</span>
                  <span className="inline-flex items-center gap-1 text-[#7D8CAE]">
                    <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Tap to flip
                  </span>
                </div>
                <p className="font-display text-xl sm:text-2xl font-semibold text-white leading-snug text-center px-2">
                  {currentCard.front}
                </p>
                <p className="text-xs text-[#6F80A3] text-center">
                  {currentCard.courseCode} · Reviewed {currentCard.reviewCount}{' '}
                  {currentCard.reviewCount === 1 ? 'time' : 'times'}
                </p>
              </div>

              {/* Back Side */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border border-[#4F7DF3]/40 bg-[#14203C] p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[#A08BF8]">
                  <span>Answer</span>
                  <span className="inline-flex items-center gap-1 text-[#8D9CBD]">
                    <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Tap to flip back
                  </span>
                </div>
                <p className="text-base sm:text-lg leading-relaxed text-[#EAF0FC] text-center px-2">
                  {currentCard.back}
                </p>
                <p className="text-xs text-[#8494B5] text-center">
                  Use arrow keys to move between cards
                </p>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <button
              type="button"
              disabled={deck.length < 2}
              onClick={() => {
                setIsFlipped(false);
                setCurrentIndex((i) => (i - 1 + deck.length) % deck.length);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/[0.1] bg-[#10192E] hover:border-white/[0.24] text-xs font-medium text-[#D6DEF2] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleMastered(currentCard.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                currentCard.mastered
                  ? 'bg-[#18352E] text-[#6EE7B7] border border-[#34D399]/30'
                  : 'bg-[#4F7DF3] hover:bg-[#3D6BE6] text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {currentCard.mastered ? 'Mastered' : 'Mark as Mastered'}
              </span>
            </button>

            <button
              type="button"
              disabled={deck.length < 2}
              onClick={() => {
                setIsFlipped(false);
                setCurrentIndex((i) => (i + 1) % deck.length);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/[0.1] bg-[#10192E] hover:border-white/[0.24] text-xs font-medium text-[#D6DEF2] disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Create Flashcard Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-card-title"
        >
          <div className="w-full max-w-md rounded-xl border border-white/[0.1] bg-[#0F172A] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
              <h2
                id="create-card-title"
                className="font-display text-base font-semibold text-white"
              >
                Create Flashcard
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-[#8D9CBD] hover:text-white cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="card-doc"
                  className="block text-xs font-medium text-[#B2C0DF] mb-1.5"
                >
                  Course Document
                </label>
                <select
                  id="card-doc"
                  value={newDocId}
                  onChange={(e) => setNewDocId(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.12] bg-[#0B1222] px-3 py-2 text-xs text-white focus:border-[#4F7DF3] focus:outline-none"
                >
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.courseCode} — {doc.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="card-front"
                  className="block text-xs font-medium text-[#B2C0DF] mb-1.5"
                >
                  Front (Question / Term)
                </label>
                <textarea
                  id="card-front"
                  rows={2}
                  required
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="Enter a prompt or concept..."
                  className="w-full rounded-lg border border-white/[0.12] bg-[#0B1222] px-3 py-2 text-sm text-white placeholder-[#5F6F92] focus:border-[#4F7DF3] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="card-back"
                  className="block text-xs font-medium text-[#B2C0DF] mb-1.5"
                >
                  Back (Answer / Definition)
                </label>
                <textarea
                  id="card-back"
                  rows={3}
                  required
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="Enter the concise answer..."
                  className="w-full rounded-lg border border-white/[0.12] bg-[#0B1222] px-3 py-2 text-sm text-white placeholder-[#5F6F92] focus:border-[#4F7DF3] focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-2 text-xs text-[#9BA8C7] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#4F7DF3] hover:bg-[#3D6BE6] rounded-lg cursor-pointer"
                >
                  Add Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
