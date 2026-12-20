import { BookOpen, ExternalLink, Plus, Search, Star, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { BOOK_GUIDES } from '../data/bookGuides';
import {
  BOOK_CATEGORY_META,
  BookCategory,
  BookItem,
  BookStatus,
} from '../types';
import { BookDetailModal } from './BookDetailModal';

interface LibraryViewProps {
  books: BookItem[];
  onUpdateBook: (id: string, patch: Partial<BookItem>) => void;
  onAddBook: (book: Omit<BookItem, 'id'>) => void;
  onCreateOrOpenBookNote: (book: BookItem) => void;
  onCreateGoalFromBook?: (title: string, area: string, vision: string) => void;
  onSavePrincipleToDeck?: (book: BookItem, principleText: string, applyPrompt: string) => void;
}

const CATEGORIES: BookCategory[] = ['self-improvement', 'law-of-attraction', 'war-strategy'];

const STATUS_LABELS: Record<BookStatus, string> = {
  'to-read': 'To Read',
  reading: 'Reading',
  finished: 'Finished',
};

function formatYear(year: number): string {
  if (year < 0) return `${Math.abs(year)} BCE`;
  return String(year);
}

export function LibraryView({
  books,
  onUpdateBook,
  onAddBook,
  onCreateOrOpenBookNote,
  onCreateGoalFromBook,
  onSavePrincipleToDeck,
}: LibraryViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<BookCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<BookStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const selectedBook = useMemo(
    () => (selectedBookId ? books.find((b) => b.id === selectedBookId) ?? null : null),
    [books, selectedBookId]
  );

  // Add-book draft fields
  const [draftTitle, setDraftTitle] = useState('');
  const [draftAuthor, setDraftAuthor] = useState('');
  const [draftCategory, setDraftCategory] = useState<BookCategory>('self-improvement');
  const [draftSummary, setDraftSummary] = useState('');

  const counts = useMemo(() => {
    const byCat: Record<BookCategory, number> = {
      'self-improvement': 0,
      'law-of-attraction': 0,
      'war-strategy': 0,
    };
    let finished = 0;
    let reading = 0;
    for (const b of books) {
      byCat[b.category]++;
      if (b.status === 'finished') finished++;
      if (b.status === 'reading') reading++;
    }
    return { byCat, finished, reading };
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (
        q &&
        !b.title.toLowerCase().includes(q) &&
        !b.author.toLowerCase().includes(q) &&
        !b.summary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [books, categoryFilter, statusFilter, query]);

  const handleSubmitNewBook = (e: FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    const author = draftAuthor.trim();
    if (!title || !author) return;
    onAddBook({
      title,
      author,
      year: new Date().getFullYear(),
      category: draftCategory,
      summary: draftSummary.trim() || 'Added to your personal reading shelf.',
      status: 'to-read',
      rating: 0,
      personalNote: '',
      isCustom: true,
    });
    setDraftTitle('');
    setDraftAuthor('');
    setDraftSummary('');
    setShowAddForm(false);
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto px-5 sm:px-8 py-6">
      <div className="max-w-5xl w-full mx-auto space-y-5">
        {/* Heading */}
        <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-[#222A36]">
          <div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Reading Shelf
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {books.length} books across Self-Improvement, Law of Attraction, and War Strategy · {counts.reading} reading · {counts.finished} finished
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add book
          </button>
        </div>

        {/* Add Book Form */}
        {showAddForm && (
          <form
            onSubmit={handleSubmitNewBook}
            className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Book title"
                aria-label="New book title"
                className="rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                required
                value={draftAuthor}
                onChange={(e) => setDraftAuthor(e.target.value)}
                placeholder="Author"
                aria-label="New book author"
                className="rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <select
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value as BookCategory)}
                aria-label="New book category"
                className="rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {BOOK_CATEGORY_META[c].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={draftSummary}
                onChange={(e) => setDraftSummary(e.target.value)}
                placeholder="Short summary or why you want to read it (optional)"
                aria-label="New book summary"
                className="flex-1 rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 whitespace-nowrap"
                >
                  Save book
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-2 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Filters Row */}
        <div className="flex flex-col gap-3">
          {/* Category segmented control */}
          <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-[#161C26] rounded-lg w-fit max-w-full overflow-x-auto flex-nowrap">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === 'all'
                  ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All ({books.length})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {BOOK_CATEGORY_META[cat].label} ({counts.byCat[cat]})
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, author, or summary…"
                aria-label="Search books"
                className="w-full rounded-lg bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#232A36] pl-8 pr-7 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear book search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as BookStatus | 'all')}
              aria-label="Filter by reading status"
              className="rounded-lg bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#232A36] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 sm:w-40 shrink-0"
            >
              <option value="all">All statuses</option>
              <option value="to-read">To Read</option>
              <option value="reading">Reading</option>
              <option value="finished">Finished</option>
            </select>
          </div>
        </div>

        {/* Books Grid */}
        {filteredBooks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#2A3342] py-12 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-300">No books match those filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredBooks.map((book) => {
              const cat = BOOK_CATEGORY_META[book.category];
              const hasFreeText = Boolean(BOOK_GUIDES[book.id]?.gutenbergId);
              return (
                <article
                  key={book.id}
                  onClick={() => setSelectedBookId(book.id)}
                  className="group rounded-xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] hover:border-teal-500/50 dark:hover:border-teal-400/40 hover:shadow-sm p-4 flex flex-col gap-2.5 cursor-pointer transition-all"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={`font-medium ${cat.textClass}`}>{cat.label}</span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {hasFreeText ? 'Free text · ' : ''}
                      {formatYear(book.year)}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors leading-snug">
                      {book.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{book.author}</p>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 flex-1">
                    {book.summary}
                  </p>

                  {/* Reading status & 5-star rating */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="pt-2 border-t border-slate-100 dark:border-[#1E2632] flex items-center justify-between gap-2"
                  >
                    <select
                      aria-label={`Reading status for ${book.title}`}
                      value={book.status}
                      onChange={(e) =>
                        onUpdateBook(book.id, { status: e.target.value as BookStatus })
                      }
                      className="rounded-md bg-slate-100/80 dark:bg-[#1A212C] border border-slate-200/70 dark:border-[#263040] px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200"
                    >
                      {(Object.keys(STATUS_LABELS) as BookStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>

                    {/* 1–5 star rating */}
                    <div
                      className="flex items-center gap-0.5"
                      role="group"
                      aria-label={`Rating for ${book.title}`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = star <= book.rating;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() =>
                              onUpdateBook(book.id, {
                                rating: book.rating === star ? 0 : star,
                              })
                            }
                            aria-label={`Rate ${book.title} ${star} out of 5 stars`}
                            className="p-0.5 text-slate-300 dark:text-slate-600 hover:text-amber-400 transition-colors"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                active
                                  ? 'fill-amber-400 text-amber-400'
                                  : ''
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Open book & Add to Graph actions */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBookId(book.id);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Open book
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCreateOrOpenBookNote(book);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                    >
                      {book.linkedNoteId ? (
                        <>
                          <ExternalLink className="w-3 h-3" />
                          Open note
                        </>
                      ) : (
                        <>Add to Graph</>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Book Reader & Study Guide Modal */}
      <BookDetailModal
        book={selectedBook}
        onClose={() => setSelectedBookId(null)}
        onUpdateBook={onUpdateBook}
        onCreateOrOpenBookNote={onCreateOrOpenBookNote}
        onCreateGoalFromBook={onCreateGoalFromBook}
        onSavePrincipleToDeck={onSavePrincipleToDeck}
      />
    </div>
  );
}
