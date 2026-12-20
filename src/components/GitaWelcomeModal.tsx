import {
  BookmarkPlus,
  Brain,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Shuffle,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { GitaVerse } from '../types';
import {
  GITA_CHAPTER_COUNTS,
  GITA_CHAPTER_NAMES,
  GITA_TOTAL_VERSES,
  chapterVerseToIndex,
  indexToChapterVerse,
} from '../utils/gitaService';

interface GitaWelcomeModalProps {
  isOpen: boolean;
  verse: GitaVerse | null;
  isLoading: boolean;
  seenCount: number;
  currentIndex: number;
  onClose: () => void;
  onGoToIndex: (globalIndex: number) => void;
  onAnotherVerse: () => void;
  onSaveAsNote: (verse: GitaVerse) => void;
  onSaveToDeck?: (verse: GitaVerse) => void;
  isDark: boolean;
}

export function GitaWelcomeModal({
  isOpen,
  verse,
  isLoading,
  seenCount,
  currentIndex,
  onClose,
  onGoToIndex,
  onAnotherVerse,
  onSaveAsNote,
  onSaveToDeck,
  isDark,
}: GitaWelcomeModalProps) {
  const cv = indexToChapterVerse(currentIndex);
  const [selectedChapter, setSelectedChapter] = useState(cv.chapter);
  const [selectedVerse, setSelectedVerse] = useState(cv.verse);

  useEffect(() => {
    setSelectedChapter(cv.chapter);
    setSelectedVerse(cv.verse);
  }, [cv.chapter, cv.verse]);

  if (!isOpen) return null;

  const chapterName = GITA_CHAPTER_NAMES[cv.chapter - 1] ?? '';
  const maxVerseInChapter = GITA_CHAPTER_COUNTS[selectedChapter - 1] ?? 1;

  const handleJump = (ch: number, sl: number) => {
    const safeSl = Math.min(sl, GITA_CHAPTER_COUNTS[ch - 1] ?? 1);
    setSelectedChapter(ch);
    setSelectedVerse(safeSl);
    onGoToIndex(chapterVerseToIndex(ch, safeSl));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bhagavad Gita Verse"
    >
      <button
        type="button"
        aria-label="Close Gita verse card"
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[3px]"
        onClick={onClose}
      />

      <div
        className={`relative z-10 w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          isDark
            ? 'bg-[#121720] border-[#263040] text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Top bar */}
        <div className="px-6 py-4 border-b border-slate-200/70 dark:border-[#222A36] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-amber-700 dark:text-amber-300">
              Bhagavad Gita · Chapter {cv.chapter}, Verse {cv.verse}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {chapterName} · <span className="font-mono tabular-nums">{seenCount} of {GITA_TOTAL_VERSES}</span> verses seen
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss Gita welcome card"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1A212C] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Verse Body */}
        <div className="px-6 sm:px-8 py-7 overflow-y-auto space-y-6">
          {isLoading && !verse ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin text-teal-600 dark:text-teal-400" />
              <span className="text-xs">Loading verse {cv.chapter}.{cv.verse}…</span>
            </div>
          ) : verse ? (
            <>
              {/* Sanskrit Devanagari */}
              <div className="text-center space-y-2.5">
                <p
                  lang="sa"
                  className="font-devanagari text-xl sm:text-2xl leading-relaxed font-medium text-amber-900 dark:text-amber-200 whitespace-pre-line"
                >
                  {verse.sanskrit}
                </p>
                {verse.transliteration && (
                  <p className="text-xs sm:text-sm italic text-slate-500 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                    {verse.transliteration}
                  </p>
                )}
              </div>

              <div className="border-t border-slate-200/70 dark:border-[#222A36]" />

              {/* English Translation */}
              <div className="space-y-2 text-center max-w-xl mx-auto">
                <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  English translation
                </div>
                <p className="font-display text-base sm:text-lg leading-relaxed text-slate-800 dark:text-slate-100">
                  “{verse.english.replace(/^\d+\.\d+\s+/, '')}”
                </p>
                {verse.isFallback && (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 pt-1">
                    Showing cached starter verse while offline. Reconnect anytime to fetch all 700 verses.
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-center text-slate-500">
              Could not load this verse right now. Try another verse or continue to your workspace.
            </p>
          )}
        </div>

        {/* Navigation & Chapter/Verse Jump Controls */}
        <div className="px-6 py-3.5 border-t border-slate-200/70 dark:border-[#222A36] bg-slate-50/70 dark:bg-[#0E131B] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Prev / Another / Next */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onGoToIndex(currentIndex > 1 ? currentIndex - 1 : GITA_TOTAL_VERSES)}
                aria-label="Previous verse"
                className="p-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onAnotherVerse}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1A212C] whitespace-nowrap disabled:opacity-60"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Another verse
              </button>
              <button
                type="button"
                onClick={() => onGoToIndex(currentIndex < GITA_TOTAL_VERSES ? currentIndex + 1 : 1)}
                aria-label="Next verse"
                className="p-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Direct chapter & verse selector */}
            <div className="flex items-center gap-1.5 text-xs">
              <label htmlFor="gita-chapter-select" className="sr-only">
                Chapter
              </label>
              <select
                id="gita-chapter-select"
                value={selectedChapter}
                onChange={(e) => handleJump(Number(e.target.value), 1)}
                className="rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] px-2 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-200"
              >
                {GITA_CHAPTER_COUNTS.map((_, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    Ch {idx + 1}
                  </option>
                ))}
              </select>
              <label htmlFor="gita-verse-select" className="sr-only">
                Verse
              </label>
              <select
                id="gita-verse-select"
                value={selectedVerse}
                onChange={(e) => handleJump(selectedChapter, Number(e.target.value))}
                className="rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] px-2 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-200"
              >
                {Array.from({ length: maxVerseInChapter }, (_, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    Verse {idx + 1}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            {verse ? (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSaveAsNote(verse)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10 whitespace-nowrap"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Save to Notes
                </button>
                {onSaveToDeck && (
                  <button
                    type="button"
                    onClick={() => onSaveToDeck(verse)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10 whitespace-nowrap"
                  >
                    <Brain className="w-3.5 h-3.5" />
                    Save to Deck
                  </button>
                )}
              </div>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Continue to Workspace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
