import {
  BookOpen,
  BookmarkPlus,
  ExternalLink,
  Lightbulb,
  Sparkles,
  Star,
  Target,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getBookGuide } from '../data/bookGuides';
import { BOOK_CATEGORY_META, BookItem, BookStatus } from '../types';

interface BookDetailModalProps {
  book: BookItem | null;
  onClose: () => void;
  onUpdateBook: (id: string, patch: Partial<BookItem>) => void;
  onCreateOrOpenBookNote: (book: BookItem) => void;
  onCreateGoalFromBook?: (title: string, area: string, vision: string) => void;
  onSavePrincipleToDeck?: (book: BookItem, principleText: string, applyPrompt: string) => void;
}

const STATUS_LABELS: Record<BookStatus, string> = {
  'to-read': 'To Read',
  reading: 'Reading',
  finished: 'Finished',
};

function formatYear(year: number): string {
  if (year < 0) return `${Math.abs(year)} BCE`;
  return String(year);
}

export function BookDetailModal({
  book,
  onClose,
  onUpdateBook,
  onCreateOrOpenBookNote,
  onCreateGoalFromBook,
  onSavePrincipleToDeck,
}: BookDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'guide' | 'notes'>('guide');

  useEffect(() => {
    setActiveTab('guide');
  }, [book?.id]);

  useEffect(() => {
    if (!book) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [book, onClose]);

  if (!book) return null;

  const cat = BOOK_CATEGORY_META[book.category];
  const guide = getBookGuide(book);
  const openLibrarySearchUrl = `https://openlibrary.org/search?title=${encodeURIComponent(
    book.title
  )}&author=${encodeURIComponent(book.author)}`;
  const googleBooksUrl = `https://books.google.com/books?q=${encodeURIComponent(
    `${book.title} ${book.author}`
  )}`;

  const mappedGoalArea =
    book.category === 'war-strategy'
      ? 'Work & Career'
      : book.category === 'law-of-attraction'
      ? 'Health & Spiritual'
      : 'Learning';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={book.title}
    >
      <button
        type="button"
        aria-label="Close book reader"
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#121720] border border-slate-200 dark:border-[#263040] shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200/70 dark:border-[#222A36] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className={`font-medium ${cat.textClass}`}>{cat.label}</span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {formatYear(book.year)}
              </span>
              {guide.gutenbergId && (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                    Public domain
                  </span>
                </>
              )}
            </div>
            <h2 className="mt-1 font-display text-2xl font-semibold leading-snug text-slate-900 dark:text-slate-100">
              {book.title}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{book.author}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close book modal"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1A212C] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status, Rating & Tabs */}
        <div className="px-6 py-2.5 border-b border-slate-200/70 dark:border-[#222A36] bg-slate-50/70 dark:bg-[#0E131B] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/60 dark:bg-[#161C26] rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'guide'
                  ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Study Guide
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'notes'
                  ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              My Notes{book.personalNote.trim() ? ' •' : ''}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <select
              aria-label={`Reading status for ${book.title}`}
              value={book.status}
              onChange={(e) => onUpdateBook(book.id, { status: e.target.value as BookStatus })}
              className="rounded-md bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              {(Object.keys(STATUS_LABELS) as BookStatus[]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-0.5" role="group" aria-label={`Rating for ${book.title}`}>
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= book.rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onUpdateBook(book.id, { rating: book.rating === star ? 0 : star })}
                    aria-label={`Rate ${book.title} ${star} out of 5 stars`}
                    className="p-0.5 text-slate-300 dark:text-slate-600 hover:text-amber-400 transition-colors"
                  >
                    <Star className={`w-4 h-4 ${active ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {activeTab === 'guide' ? (
            <>
              {/* Core Thesis */}
              <section className="space-y-1">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Core idea
                </div>
                <p className="font-display text-lg leading-snug text-slate-800 dark:text-slate-100">
                  {guide.coreThesis}
                </p>
              </section>

              {/* Key Lessons */}
              <section className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  <span>Key principles to remember</span>
                </div>
                <ol className="space-y-1.5">
                  {guide.keyLessons.map((lesson, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-xl bg-slate-50 dark:bg-[#171E27] border border-slate-200/70 dark:border-[#222A36] px-3.5 py-2.5 text-sm leading-snug text-slate-700 dark:text-slate-200"
                    >
                      <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-300 pt-0.5 tabular-nums shrink-0">
                        0{idx + 1}
                      </span>
                      <span className="flex-1 min-w-0">{lesson}</span>
                      {onSavePrincipleToDeck && (
                        <button
                          type="button"
                          onClick={() => onSavePrincipleToDeck(book, lesson, guide.practicePrompt)}
                          title="Save principle to Mental Models & Quotes Deck"
                          aria-label={`Save principle ${idx + 1} to Wisdom Deck`}
                          className="p-1 rounded-md text-slate-400 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10 shrink-0"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              </section>

              {/* Reflection & Practice Prompt */}
              <section className="rounded-xl bg-amber-50/55 dark:bg-amber-500/[0.07] border border-amber-200/70 dark:border-amber-500/20 px-4 py-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Practice & reflection prompt</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {guide.practicePrompt}
                </p>
                {onCreateGoalFromBook && (
                  <button
                    type="button"
                    onClick={() => {
                      onCreateGoalFromBook(
                        `Apply ${book.title}`,
                        mappedGoalArea,
                        guide.practicePrompt
                      );
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-200 hover:underline pt-0.5"
                  >
                    <Target className="w-3.5 h-3.5" />
                    Turn into a Goal
                  </button>
                )}
              </section>

              {/* External Reading Links */}
              <section className="pt-2.5 border-t border-slate-200/70 dark:border-[#222A36] space-y-2">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Read or preview online
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {guide.externalFreeUrl && (
                    <a
                      href={guide.externalFreeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {guide.externalFreeLabel || 'Read free online'}
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  )}
                  <a
                    href={openLibrarySearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] hover:bg-slate-50 dark:hover:bg-[#1A212C] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                  >
                    Open Library
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                  <a
                    href={googleBooksUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] hover:bg-slate-50 dark:hover:bg-[#1A212C] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                  >
                    Google Books Preview
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                </div>
                {!guide.gutenbergId && !guide.externalFreeUrl && (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    The full copyrighted text isn’t hosted inside VisualBrain; use the in-app study guide above or preview editions via Open Library and Google Books.
                  </p>
                )}
              </section>
            </>
          ) : (
            <section className="space-y-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Your personal highlights, quotes, and takeaways save automatically.
              </div>
              <textarea
                rows={11}
                value={book.personalNote}
                onChange={(e) => onUpdateBook(book.id, { personalNote: e.target.value })}
                placeholder={`Write your key notes, quotes, or insights from ${book.title}…`}
                aria-label={`Personal notes for ${book.title}`}
                className="w-full resize-y rounded-xl bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-4 py-3 text-sm leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500/60"
              />
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200/70 dark:border-[#222A36] bg-slate-50/70 dark:bg-[#0E131B] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onCreateOrOpenBookNote(book);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10 whitespace-nowrap"
          >
            {book.linkedNoteId ? (
              <>
                <ExternalLink className="w-3.5 h-3.5" />
                Open linked note
              </>
            ) : (
              <>
                <BookOpen className="w-3.5 h-3.5" />
                Add to Knowledge Graph
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
