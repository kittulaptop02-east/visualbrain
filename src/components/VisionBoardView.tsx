import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Pause,
  Pencil,
  Play,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  TYPOGRAPHIC_THEME_STYLES,
  VISION_ARTWORKS,
  VISION_ARTWORK_LIST,
} from '../data/visionArtworks';
import {
  GoalItem,
  VisionArtworkKey,
  VisionCard,
  VisionCategory,
} from '../types';
import { computeGoalProgress } from '../utils/goalsLogic';
import { compressImageFileToDataUrl } from '../utils/imageCompress';
import { VISION_CATEGORIES } from '../utils/visionAndWisdomLogic';

interface VisionBoardViewProps {
  cards: VisionCard[];
  goals: GoalItem[];
  onAddCard: (input: Omit<VisionCard, 'id' | 'order' | 'createdAt'>) => void;
  onUpdateCard: (id: string, patch: Partial<VisionCard>) => void;
  onDeleteCard: (id: string) => void;
  onOpenGoal: (goalId: string) => void;
}

type TypoThemeKey = keyof typeof TYPOGRAPHIC_THEME_STYLES;
const TYPO_THEMES = Object.keys(TYPOGRAPHIC_THEME_STYLES) as TypoThemeKey[];

export function VisionBoardView({
  cards,
  goals,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
  onOpenGoal,
}: VisionBoardViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<VisionCategory | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<VisionCard | null>(null);
  const [slideshowIndex, setSlideshowIndex] = useState<number | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  // Modal form state
  const [draftTitle, setDraftTitle] = useState('');
  const [draftAffirmation, setDraftAffirmation] = useState('');
  const [draftCategory, setDraftCategory] = useState<VisionCategory>('Mindset');
  const [draftVisualKind, setDraftVisualKind] = useState<'artwork' | 'upload' | 'typographic'>('artwork');
  const [draftArtworkKey, setDraftArtworkKey] = useState<VisionArtworkKey>('sunrise-ridge');
  const [draftUploadDataUrl, setDraftUploadDataUrl] = useState<string>('');
  const [draftTypoTheme, setDraftTypoTheme] = useState<TypoThemeKey>('teal');
  const [draftLinkedGoalId, setDraftLinkedGoalId] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredCards = useMemo(() => {
    const base = [...cards].sort((a, b) => a.order - b.order);
    if (categoryFilter === 'all') return base;
    return base.filter((c) => c.category === categoryFilter);
  }, [cards, categoryFilter]);

  const linkedGoalCount = useMemo(
    () => cards.filter((c) => c.linkedGoalId && goals.some((g) => g.id === c.linkedGoalId)).length,
    [cards, goals]
  );

  // Auto-advance & keyboard navigation in Visualize Slideshow
  useEffect(() => {
    if (slideshowIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setSlideshowIndex(null);
      } else if (e.key === 'ArrowRight') {
        setSlideshowIndex((i) =>
          i === null ? null : (i + 1) % filteredCards.length
        );
      } else if (e.key === 'ArrowLeft') {
        setSlideshowIndex((i) =>
          i === null ? null : (i - 1 + filteredCards.length) % filteredCards.length
        );
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsAutoPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [slideshowIndex, filteredCards.length]);

  useEffect(() => {
    if (slideshowIndex === null || !isAutoPlaying || filteredCards.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideshowIndex((i) =>
        i === null ? null : (i + 1) % filteredCards.length
      );
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slideshowIndex, isAutoPlaying, filteredCards.length]);

  const openCreateModal = () => {
    setEditingCard(null);
    setDraftTitle('');
    setDraftAffirmation('');
    setDraftCategory(categoryFilter === 'all' ? 'Mindset' : categoryFilter);
    setDraftVisualKind('artwork');
    setDraftArtworkKey('sunrise-ridge');
    setDraftUploadDataUrl('');
    setDraftTypoTheme('teal');
    setDraftLinkedGoalId('');
    setUploadError(null);
    setModalOpen(true);
  };

  const openEditModal = (card: VisionCard) => {
    setEditingCard(card);
    setDraftTitle(card.title);
    setDraftAffirmation(card.affirmation);
    setDraftCategory(card.category);
    setDraftVisualKind(card.visualKind);
    setDraftArtworkKey(card.artworkKey ?? 'sunrise-ridge');
    setDraftUploadDataUrl(card.customImageDataUrl ?? '');
    setDraftTypoTheme(card.typoTheme ?? 'teal');
    setDraftLinkedGoalId(card.linkedGoalId ?? '');
    setUploadError(null);
    setModalOpen(true);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setDraftUploadDataUrl(compressed);
      setDraftVisualKind('upload');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveCard = (e: FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    const affirmation = draftAffirmation.trim();
    if (!title || !affirmation) return;
    if (draftVisualKind === 'upload' && !draftUploadDataUrl) {
      setUploadError('Choose a local photo or switch to Curated Art or Typographic.');
      return;
    }

    const payload: Omit<VisionCard, 'id' | 'order' | 'createdAt'> = {
      title,
      affirmation,
      category: draftCategory,
      visualKind: draftVisualKind,
      artworkKey: draftVisualKind === 'artwork' ? draftArtworkKey : undefined,
      customImageDataUrl: draftVisualKind === 'upload' ? draftUploadDataUrl : undefined,
      typoTheme: draftVisualKind === 'typographic' ? draftTypoTheme : undefined,
      linkedGoalId: draftLinkedGoalId || undefined,
    };

    if (editingCard) {
      onUpdateCard(editingCard.id, { ...payload, isSample: false });
    } else {
      onAddCard(payload);
    }
    setModalOpen(false);
  };

  const activeSlideCard =
    slideshowIndex !== null && filteredCards[slideshowIndex]
      ? filteredCards[slideshowIndex]
      : null;

  const renderCardSurface = (card: VisionCard, isSlide = false) => {
    if (card.visualKind === 'typographic') {
      const theme = TYPOGRAPHIC_THEME_STYLES[card.typoTheme ?? 'teal'];
      return (
        <div
          className={`relative w-full ${
            isSlide ? 'min-h-[380px] sm:min-h-[440px] rounded-2xl p-8 sm:p-14' : 'aspect-[4/3] p-5'
          } flex flex-col justify-between ${theme.bgClass}`}
        >
          <div className={`text-xs font-medium tracking-wide ${theme.subClass}`}>
            {card.category}
          </div>
          <p
            className={`font-display ${
              isSlide ? 'text-2xl sm:text-4xl leading-snug text-center' : 'text-lg leading-snug'
            } font-medium ${theme.textClass}`}
          >
            “{card.affirmation}”
          </p>
          <div className={`text-xs font-medium ${isSlide ? 'text-center' : ''} ${theme.subClass}`}>
            {card.title}
          </div>
        </div>
      );
    }

    const src =
      card.visualKind === 'upload' && card.customImageDataUrl
        ? card.customImageDataUrl
        : VISION_ARTWORKS[card.artworkKey ?? 'sunrise-ridge'].src;
    const overlay =
      card.visualKind === 'artwork'
        ? VISION_ARTWORKS[card.artworkKey ?? 'sunrise-ridge'].overlayClass
        : 'from-slate-950/70 via-slate-950/20 to-transparent';

    return (
      <div
        className={`relative w-full overflow-hidden bg-slate-800 ${
          isSlide ? 'h-[360px] sm:h-[460px] rounded-2xl' : 'aspect-[4/3]'
        }`}
      >
        <img
          src={src}
          alt={card.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className={`absolute inset-0 bg-gradient-to-t ${overlay}`} aria-hidden="true" />
        <div
          className={`absolute inset-x-0 bottom-0 ${
            isSlide ? 'p-6 sm:p-10 text-center space-y-2' : 'p-4'
          }`}
        >
          {isSlide ? (
            <>
              <div className="text-xs font-medium text-white/80 tracking-wide">
                {card.category} · {card.title}
              </div>
              <p className="font-display text-2xl sm:text-3xl leading-snug text-white max-w-2xl mx-auto">
                “{card.affirmation}”
              </p>
            </>
          ) : (
            <h2 className="font-display text-lg font-semibold text-white leading-snug drop-shadow-sm">
              {card.title}
            </h2>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto space-y-5 pb-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-[#222A36]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Vision Board
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {cards.length} {cards.length === 1 ? 'card' : 'cards'} · {linkedGoalCount} linked to active Goals · 100% offline
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {filteredCards.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIsAutoPlaying(true);
                  setSlideshowIndex(0);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#121720] hover:bg-slate-50 dark:hover:bg-[#1A212C] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Visualize slideshow
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New card
            </button>
          </div>
        </header>

        {/* Category Filter Tabs */}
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
            All ({cards.length})
          </button>
          {VISION_CATEGORIES.map((cat) => {
            const count = cards.filter((c) => c.category === cat).length;
            return (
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
                {cat} {count > 0 ? `(${count})` : ''}
              </button>
            );
          })}
        </div>

        {/* Gallery Grid */}
        {filteredCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-[#2A3342] py-14 px-6 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {cards.length === 0
                ? 'Create visual cards paired with present-tense affirmations to stay anchored to your goals.'
                : `No vision cards in ${categoryFilter} yet.`}
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Create your first affirmation card
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCards.map((card, idx) => {
              const linkedGoal = card.linkedGoalId
                ? goals.find((g) => g.id === card.linkedGoalId)
                : undefined;
              const goalPct = linkedGoal ? computeGoalProgress(linkedGoal) : 0;

              return (
                <article
                  key={card.id}
                  className="group rounded-2xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setSlideshowIndex(idx);
                    }}
                    aria-label={`Open ${card.title} in visualization mode`}
                    className="block w-full text-left focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {renderCardSurface(card, false)}
                  </button>

                  <div className="p-4 flex flex-col gap-3 flex-1">
                    {card.visualKind !== 'typographic' && (
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 flex-1">
                        “{card.affirmation}”
                      </p>
                    )}

                    {/* Linked Goal progress */}
                    {linkedGoal ? (
                      <button
                        type="button"
                        onClick={() => onOpenGoal(linkedGoal.id)}
                        className="w-full text-left space-y-1.5 pt-2 border-t border-slate-100 dark:border-[#1E2632] hover:opacity-85 transition-opacity"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-teal-700 dark:text-teal-300 truncate">
                            <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{linkedGoal.title}</span>
                          </span>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                            {goalPct}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-[#1E2632] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              linkedGoal.status === 'achieved'
                                ? 'bg-emerald-500'
                                : 'bg-teal-600 dark:bg-teal-400'
                            }`}
                            style={{ width: `${goalPct}%` }}
                          />
                        </div>
                      </button>
                    ) : (
                      <div className="flex-1" />
                    )}

                    {/* Footer metadata & actions */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-[#1E2632]">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {card.category}
                      </span>
                      <div className="flex items-center gap-1">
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
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Vision Card Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingCard ? 'Edit vision card' : 'New vision card'}
        >
          <button
            type="button"
            aria-label="Close modal"
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setModalOpen(false)}
          />
          <form
            onSubmit={handleSaveCard}
            className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#121720] border border-slate-200 dark:border-[#263040] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                {editingCard ? 'Edit vision card' : 'New vision card'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cancel vision card"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Title</span>
                <input
                  type="text"
                  required
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="e.g. Peaceful Morning Ritual"
                  className="w-full rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Present-tense affirmation
                </span>
                <textarea
                  rows={3}
                  required
                  value={draftAffirmation}
                  onChange={(e) => setDraftAffirmation(e.target.value)}
                  placeholder="I wake up grounded, focused, and proud of the calm discipline I practice daily."
                  className="w-full resize-y rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm leading-relaxed text-slate-900 dark:text-slate-100"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Category</span>
                  <select
                    value={draftCategory}
                    onChange={(e) => setDraftCategory(e.target.value as VisionCategory)}
                    className="w-full rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {VISION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Link to Goal (live progress)
                  </span>
                  <select
                    value={draftLinkedGoalId}
                    onChange={(e) => setDraftLinkedGoalId(e.target.value)}
                    className="w-full rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="">None</option>
                    {goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Visual style selector */}
              <div className="space-y-2 pt-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block">
                  Card backdrop
                </span>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#1A212C] rounded-lg w-fit">
                  {(
                    [
                      { id: 'artwork', label: 'Curated art' },
                      { id: 'upload', label: 'Upload photo' },
                      { id: 'typographic', label: 'Typographic' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setDraftVisualKind(mode.id);
                        setUploadError(null);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        draftVisualKind === mode.id
                          ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                {draftVisualKind === 'artwork' && (
                  <div className="grid grid-cols-5 gap-2 pt-1">
                    {VISION_ARTWORK_LIST.map((art) => (
                      <button
                        key={art.key}
                        type="button"
                        onClick={() => setDraftArtworkKey(art.key)}
                        title={art.label}
                        aria-label={`Select artwork ${art.label}`}
                        className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all ${
                          draftArtworkKey === art.key
                            ? 'border-teal-600 dark:border-teal-400 scale-[1.03]'
                            : 'border-transparent opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img src={art.src} alt={art.label} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                {draftVisualKind === 'upload' && (
                  <div className="space-y-2 pt-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-slate-50 dark:bg-[#171E27] hover:bg-slate-100 dark:hover:bg-[#1D2532] text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      <ImagePlus className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      {draftUploadDataUrl ? 'Replace photo' : 'Choose image from device'}
                    </button>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Resized and compressed locally for instant offline storage.
                    </p>
                    {draftUploadDataUrl && (
                      <img
                        src={draftUploadDataUrl}
                        alt="Uploaded vision preview"
                        className="w-full max-h-40 object-cover rounded-lg border border-slate-200 dark:border-[#263040]"
                      />
                    )}
                  </div>
                )}

                {draftVisualKind === 'typographic' && (
                  <div className="grid grid-cols-5 gap-2 pt-1">
                    {TYPO_THEMES.map((key) => {
                      const st = TYPOGRAPHIC_THEME_STYLES[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setDraftTypoTheme(key)}
                          title={st.label}
                          aria-label={`Select theme ${st.label}`}
                          className={`h-11 rounded-lg ${st.bgClass} border-2 transition-all ${
                            draftTypoTheme === key
                              ? 'border-slate-900 dark:border-white scale-[1.04]'
                              : 'border-transparent opacity-85 hover:opacity-100'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}

                {uploadError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{uploadError}</p>
                )}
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
                {editingCard ? 'Save changes' : 'Create card'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Fullscreen Visualize Slideshow */}
      {activeSlideCard && slideshowIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 sm:p-8 bg-slate-950/92 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Vision Board Slideshow"
        >
          <div className="w-full max-w-4xl flex items-center justify-between text-xs text-slate-300 mb-4">
            <span className="font-mono tabular-nums">
              {slideshowIndex + 1} / {filteredCards.length}
            </span>
            <div className="flex items-center gap-2">
              {filteredCards.length > 1 && (
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium"
                >
                  {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isAutoPlaying ? 'Pause' : 'Auto-play'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSlideshowIndex(null)}
                aria-label="Exit slideshow"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="w-full max-w-4xl">{renderCardSurface(activeSlideCard, true)}</div>

          <div className="w-full max-w-4xl mt-5 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() =>
                setSlideshowIndex(
                  (slideshowIndex - 1 + filteredCards.length) % filteredCards.length
                )
              }
              aria-label="Previous vision card"
              className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 overflow-x-auto max-w-xs">
              {filteredCards.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Jump to slide ${idx + 1}: ${c.title}`}
                  onClick={() => setSlideshowIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideshowIndex ? 'w-6 bg-amber-300' : 'w-1.5 bg-white/35 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSlideshowIndex((slideshowIndex + 1) % filteredCards.length)}
              aria-label="Next vision card"
              className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Take a slow breath and read each affirmation out loud. Use arrow keys to move or Esc to exit.
          </p>
        </div>
      )}
    </div>
  );
}
