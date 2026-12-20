import {
  BookText,
  Check,
  FilePlus2,
  Pencil,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { MentalModelCard, MentalModelKind } from '../types';
import {
  MENTAL_MODEL_KIND_META,
  filterMentalModels,
  getWisdomTagsWithCounts,
  pickDailyDrawCard,
} from '../utils/visionAndWisdomLogic';

interface MentalModelsViewProps {
  cards: MentalModelCard[];
  onAddCard: (input: {
    kind: MentalModelKind;
    title: string;
    body: string;
    applyPrompt?: string;
    sourceLabel?: string;
    tags?: string[];
    favorite?: boolean;
  }) => void;
  onUpdateCard: (id: string, patch: Partial<MentalModelCard>) => void;
  onDeleteCard: (id: string) => void;
  onMarkReviewed: (id: string) => void;
  onSendToJournal: (card: MentalModelCard) => void;
  onPromoteToNote: (card: MentalModelCard) => void;
}

const KIND_OPTIONS: MentalModelKind[] = ['mental-model', 'principle', 'quote', 'verse'];

export function MentalModelsView({
  cards,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
  onMarkReviewed,
  onSendToJournal,
  onPromoteToNote,
}: MentalModelsViewProps) {
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<MentalModelKind | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [tagFilter, setTagFilter] = useState<string | 'all'>('all');
  const [dailyDrawId, setDailyDrawId] = useState<string | null>(() => {
    const picked = pickDailyDrawCard(cards, null, new Date().getDate());
    return picked?.id ?? null;
  });

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<MentalModelCard | null>(null);
  const [draftKind, setDraftKind] = useState<MentalModelKind>('mental-model');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftApply, setDraftApply] = useState('');
  const [draftSource, setDraftSource] = useState('');
  const [draftTags, setDraftTags] = useState('');

  useEffect(() => {
    if (dailyDrawId && cards.some((c) => c.id === dailyDrawId)) return;
    const picked = pickDailyDrawCard(cards, null, new Date().getDate());
    setDailyDrawId(picked?.id ?? null);
  }, [cards, dailyDrawId]);

  const dailyDrawCard = useMemo(
    () => (dailyDrawId ? cards.find((c) => c.id === dailyDrawId) ?? null : null),
    [cards, dailyDrawId]
  );

  const tags = useMemo(() => getWisdomTagsWithCounts(cards), [cards]);
  const favoriteCount = useMemo(() => cards.filter((c) => c.favorite).length, [cards]);

  const filteredCards = useMemo(
    () => filterMentalModels(cards, { query, kind: kindFilter, favoritesOnly, tag: tagFilter }),
    [cards, query, kindFilter, favoritesOnly, tagFilter]
  );

  const openCreateModal = () => {
    setEditingCard(null);
    setDraftKind('mental-model');
    setDraftTitle('');
    setDraftBody('');
    setDraftApply('');
    setDraftSource('');
    setDraftTags('');
    setModalOpen(true);
  };

  const openEditModal = (card: MentalModelCard) => {
    setEditingCard(card);
    setDraftKind(card.kind);
    setDraftTitle(card.title);
    setDraftBody(card.body);
    setDraftApply(card.applyPrompt);
    setDraftSource(card.sourceLabel);
    setDraftTags(card.tags.join(', '));
    setModalOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    const body = draftBody.trim();
    if (!title || !body) return;
    const parsedTags = draftTags
      .split(/[,\s]+/)
      .map((t) => t.replace(/^#+/, '').trim().toLowerCase())
      .filter(Boolean);

    if (editingCard) {
      onUpdateCard(editingCard.id, {
        kind: draftKind,
        title,
        body,
        applyPrompt: draftApply.trim(),
        sourceLabel: draftSource.trim(),
        tags: Array.from(new Set(parsedTags)),
        isSample: false,
      });
    } else {
      onAddCard({
        kind: draftKind,
        title,
        body,
        applyPrompt: draftApply.trim(),
        sourceLabel: draftSource.trim(),
        tags: parsedTags,
      });
    }
    setModalOpen(false);
  };

  const handleDrawAnother = () => {
    const next = pickDailyDrawCard(cards, dailyDrawId);
    if (next) setDailyDrawId(next.id);
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto space-y-5 pb-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-[#222A36]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Mental Models &amp; Quotes
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {cards.length} {cards.length === 1 ? 'entry' : 'entries'} · {favoriteCount} starred · Save directly from Reading Shelf &amp; Gita Verse
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New entry
          </button>
        </header>

        {/* Daily Draw Spotlight */}
        {dailyDrawCard && (
          <section
            aria-label="Daily wisdom draw"
            className="rounded-2xl bg-amber-50/55 dark:bg-amber-500/[0.07] border border-amber-200/80 dark:border-amber-500/25 p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Daily Draw</span>
                <span className="text-amber-400 dark:text-amber-600" aria-hidden="true">·</span>
                <span>{MENTAL_MODEL_KIND_META[dailyDrawCard.kind].label}</span>
              </div>
              <div className="text-xs font-mono tabular-nums text-amber-800/75 dark:text-amber-300/75">
                Applied {dailyDrawCard.reviewCount} {dailyDrawCard.reviewCount === 1 ? 'time' : 'times'}
              </div>
            </div>

            <div className="space-y-2 max-w-3xl">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {dailyDrawCard.title}
              </h2>
              <p className="font-display text-base sm:text-lg leading-relaxed text-slate-800 dark:text-slate-100">
                “{dailyDrawCard.body}”
              </p>
              {dailyDrawCard.sourceLabel && (
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  — {dailyDrawCard.sourceLabel}
                </div>
              )}
              {dailyDrawCard.applyPrompt && (
                <p className="pt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  <strong className="font-semibold text-slate-900 dark:text-slate-100">
                    When to apply:
                  </strong>{' '}
                  {dailyDrawCard.applyPrompt}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleDrawAnother}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#131820] border border-amber-200 dark:border-amber-500/30 hover:bg-amber-50 dark:hover:bg-[#1A212C] text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Draw another
              </button>
              <button
                type="button"
                onClick={() => onMarkReviewed(dailyDrawCard.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#131820] border border-amber-200 dark:border-amber-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-xs font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Mark applied
              </button>
              <button
                type="button"
                onClick={() => onSendToJournal(dailyDrawCard)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#131820] border border-amber-200 dark:border-amber-500/30 hover:bg-teal-50 dark:hover:bg-teal-500/10 text-xs font-medium text-teal-700 dark:text-teal-300 whitespace-nowrap"
              >
                <BookText className="w-3.5 h-3.5" />
                Send to Today’s Journal
              </button>
              <button
                type="button"
                onClick={() => onUpdateCard(dailyDrawCard.id, { favorite: !dailyDrawCard.favorite })}
                aria-label={dailyDrawCard.favorite ? 'Remove Daily Draw from favorites' : 'Star Daily Draw'}
                className="p-1.5 rounded-lg bg-white dark:bg-[#131820] border border-amber-200 dark:border-amber-500/30 text-slate-400 hover:text-amber-500"
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    dailyDrawCard.favorite ? 'fill-amber-400 text-amber-400' : ''
                  }`}
                />
              </button>
            </div>
          </section>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-[#161C26] rounded-lg overflow-x-auto max-w-full flex-nowrap">
              <button
                type="button"
                onClick={() => setKindFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  kindFilter === 'all'
                    ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                All ({cards.length})
              </button>
              {KIND_OPTIONS.map((k) => {
                const count = cards.filter((c) => c.kind === k).length;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKindFilter(k)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      kindFilter === k
                        ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {MENTAL_MODEL_KIND_META[k].plural} ({count})
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setFavoritesOnly((prev) => !prev)}
              aria-pressed={favoritesOnly}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                favoritesOnly
                  ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/35 text-amber-800 dark:text-amber-200'
                  : 'bg-white dark:bg-[#121720] border-slate-200 dark:border-[#263040] text-slate-600 dark:text-slate-300'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-amber-400 text-amber-400' : ''}`} />
              Starred ({favoriteCount})
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, principle, source, or tag…"
                aria-label="Search mental models and quotes"
                className="w-full rounded-lg bg-white dark:bg-[#121720] border border-slate-200 dark:border-[#263040] pl-8 pr-7 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            {tags.length > 0 && (
              <select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                aria-label="Filter by tag"
                className="rounded-lg bg-white dark:bg-[#121720] border border-slate-200 dark:border-[#263040] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 sm:w-44 shrink-0"
              >
                <option value="all">All tags</option>
                {tags.map(({ tag, count }) => (
                  <option key={tag} value={tag}>
                    #{tag} ({count})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Deck Grid */}
        {filteredCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-[#2A3342] py-12 px-6 text-center space-y-2.5">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {cards.length === 0
                ? 'Save a principle from Reading Shelf, a Bhagavad Gita verse, or add your own mental model.'
                : 'No entries match your current filters.'}
            </p>
            {cards.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add first mental model
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCards.map((card) => {
              const kindMeta = MENTAL_MODEL_KIND_META[card.kind];
              return (
                <article
                  key={card.id}
                  className="rounded-2xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs flex items-center gap-2">
                      <span className={`font-medium ${kindMeta.textClass}`}>{kindMeta.label}</span>
                      {card.reviewCount > 0 && (
                        <>
                          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-400">
                            {card.reviewCount}x applied
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateCard(card.id, { favorite: !card.favorite })}
                        aria-label={card.favorite ? `Unstar ${card.title}` : `Star ${card.title}`}
                        className="p-1.5 rounded-lg text-slate-300 dark:text-slate-600 hover:text-amber-500"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            card.favorite ? 'fill-amber-400 text-amber-400' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(card)}
                        aria-label={`Edit ${card.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCard(card.id)}
                        aria-label={`Delete ${card.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      “{card.body}”
                    </p>
                    {card.applyPrompt && (
                      <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 pt-1">
                        <strong className="font-medium text-slate-700 dark:text-slate-300">
                          Apply:
                        </strong>{' '}
                        {card.applyPrompt}
                      </p>
                    )}
                  </div>

                  {(card.sourceLabel || card.tags.length > 0) && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-2 gap-y-0.5">
                      {card.sourceLabel && <span>{card.sourceLabel}</span>}
                      {card.sourceLabel && card.tags.length > 0 && (
                        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                      )}
                      {card.tags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTagFilter(tagFilter === t ? 'all' : t)}
                          className="hover:text-teal-700 dark:hover:text-teal-300"
                        >
                          #{t}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-slate-100 dark:border-[#1E2632] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSendToJournal(card)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap"
                    >
                      <BookText className="w-3.5 h-3.5" />
                      Add to Journal
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onMarkReviewed(card.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Applied
                      </button>
                      <button
                        type="button"
                        onClick={() => onPromoteToNote(card)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        To Note
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingCard ? 'Edit entry' : 'New mental model or quote'}
        >
          <button
            type="button"
            aria-label="Close modal"
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setModalOpen(false)}
          />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#121720] border border-slate-200 dark:border-[#263040] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                {editingCard ? 'Edit entry' : 'Add to Wisdom Deck'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cancel entry"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Type</span>
                  <select
                    value={draftKind}
                    onChange={(e) => setDraftKind(e.target.value as MentalModelKind)}
                    className="w-full rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {KIND_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {MENTAL_MODEL_KIND_META[k].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Title</span>
                  <input
                    type="text"
                    required
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="e.g. Circle of Competence"
                    className="w-full rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Quote, verse, or core principle
                </span>
                <textarea
                  rows={3}
                  required
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  placeholder="Write the essence clearly so your future self can act on it in seconds…"
                  className="w-full resize-y rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm leading-relaxed text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  When to apply (optional)
                </span>
                <textarea
                  rows={2}
                  value={draftApply}
                  onChange={(e) => setDraftApply(e.target.value)}
                  placeholder="A concrete decision trigger or morning prompt…"
                  className="w-full resize-y rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-slate-100"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Source</span>
                  <input
                    type="text"
                    value={draftSource}
                    onChange={(e) => setDraftSource(e.target.value)}
                    placeholder="Book, Gita verse, or author"
                    className="w-full rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Tags</span>
                  <input
                    type="text"
                    value={draftTags}
                    onChange={(e) => setDraftTags(e.target.value)}
                    placeholder="strategy, focus, stoicism"
                    className="w-full rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1E2632]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
              >
                {editingCard ? 'Save changes' : 'Add to Deck'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
