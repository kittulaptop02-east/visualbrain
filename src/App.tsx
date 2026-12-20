import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CanvasView } from './components/CanvasView';
import { ConsistencyView } from './components/ConsistencyView';
import { DailyJournalView } from './components/DailyJournalView';
import { DailyTasksView } from './components/DailyTasksView';
import { DataModal } from './components/DataModal';
import { GitaWelcomeModal } from './components/GitaWelcomeModal';
import { GoalsView } from './components/GoalsView';
import { GraphView } from './components/GraphView';
import { InsightsView } from './components/InsightsView';
import { LibraryView } from './components/LibraryView';
import { MentalModelsView } from './components/MentalModelsView';
import { NoteEditor } from './components/NoteEditor';
import { NotesListView } from './components/NotesListView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { QuickCaptureBar } from './components/QuickCaptureBar';
import { RightPanel } from './components/RightPanel';
import { SearchPalette } from './components/SearchPalette';
import { Sidebar } from './components/Sidebar';
import { TodayView } from './components/TodayView';
import { VisionBoardView } from './components/VisionBoardView';
import { getBookGuide } from './data/bookGuides';
import { DEFAULT_BOOKS_CATALOG } from './data/booksCatalog';
import { SAMPLE_BRAIN_STATE } from './data/sampleData';
import { SAMPLE_DAILY_TASKS } from './data/sampleDailyTasks';
import {
  SAMPLE_CUSTOM_HABITS,
  SAMPLE_HABIT_LOGS,
  SAMPLE_MENTAL_MODELS,
  SAMPLE_VISION_CARDS,
} from './data/sampleExpansionData';
import { SAMPLE_GOALS } from './data/sampleGoals';
import {
  BOOK_CATEGORY_META,
  BookItem,
  BrainState,
  CanvasCluster,
  DailyTask,
  GitaVerse,
  GoalItem,
  HabitAccent,
  MentalModelCard,
  MentalModelKind,
  Note,
  NoteType,
  ParaFolder,
  TaskPriority,
  TaskTimeBlock,
  ViewMode,
  VisionCard,
} from './types';
import {
  appendWikiLink,
  createDailyJournalNote,
  exportSingleNoteMarkdown,
  findJournalEntryByDate,
  generateNoteId,
  getAllTagsWithCounts,
  getJournalDateKey,
  getOrphanNotes,
  parseJournalSections,
  serializeJournalSections,
  validateImportData,
} from './utils/brainLogic';
import {
  createCustomHabit,
  toggleHabitLogEntry,
} from './utils/consistencyLogic';
import {
  createDailyTask,
  generateMissingRoutineTasks,
  getRolloverCandidates,
} from './utils/dailyTasksLogic';
import { createGoal } from './utils/goalsLogic';
import {
  GITA_CHAPTER_NAMES,
  GitaProgressState,
  fetchGitaVerse,
  getCachedOrFallbackVerse,
  indexToChapterVerse,
  loadGitaProgress,
  pickNextUnseenIndex,
  saveGitaProgress,
} from './utils/gitaService';
import {
  createMentalModelCard,
  createVisionCard,
  findDuplicateWisdomCard,
  formatWisdomForJournal,
} from './utils/visionAndWisdomLogic';
import { viewSupportsNoteDetails } from './utils/todayHubLogic';

const STORAGE_KEY = 'visualbrain_state_v1';
const THEME_KEY = 'visualbrain_theme';

function loadInitialState(): BrainState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const valid = validateImportData(parsed);
      if (valid.ok) return valid.state;
    }
  } catch {
    // Fall back to sample state if local storage is unavailable or corrupted
  }
  return SAMPLE_BRAIN_STATE;
}

function getInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage access errors
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export default function App() {
  const [brain, setBrain] = useState<BrainState>(loadInitialState);
  const [viewMode, setViewMode] = useState<ViewMode>('today');
  const [previousView, setPreviousView] = useState<ViewMode>('today');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(() => loadInitialState().notes[0]?.id ?? null);
  const [activeFolder, setActiveFolder] = useState<ParaFolder | 'all'>('all');
  const [activeTag, setActiveTag] = useState<string | 'all'>('all');

  const [isDark, setIsDark] = useState<boolean>(getInitialDarkMode);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(false);
  const [pendingDeleteNote, setPendingDeleteNote] = useState<Note | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Cross-view jump targets (from Consistency Heatmap / Vision Board)
  const [jumpGoalId, setJumpGoalId] = useState<string | null>(null);
  const [jumpTasksDateKey, setJumpTasksDateKey] = useState<string | null>(null);
  const [jumpJournalDateKey, setJumpJournalDateKey] = useState<string | null>(null);

  // Bhagavad Gita every-open verse state
  const [gitaProgress, setGitaProgress] = useState<GitaProgressState>(loadGitaProgress);
  const [isGitaOpen, setIsGitaOpen] = useState<boolean>(true);
  const [gitaVerse, setGitaVerse] = useState<GitaVerse | null>(null);
  const [isGitaLoading, setIsGitaLoading] = useState<boolean>(false);

  const quickCaptureRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const gitaRequestIdRef = useRef<number>(0);
  const gitaCacheRef = useRef<Record<string, GitaVerse>>(gitaProgress.cache);
  gitaCacheRef.current = gitaProgress.cache;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Persist brain state to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(brain));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [brain]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage access errors
    }
  }, [isDark]);

  // Follow system theme changes if user hasn't manually overridden
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem(THEME_KEY)) {
          setIsDark(e.matches);
        }
      } catch {
        setIsDark(e.matches);
      }
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  // Persist Gita progress & offline verse cache
  useEffect(() => {
    saveGitaProgress(gitaProgress);
  }, [gitaProgress]);

  const loadGitaByIndex = useCallback((globalIndex: number) => {
    const requestId = ++gitaRequestIdRef.current;
    const { chapter, verse } = indexToChapterVerse(globalIndex);
    const key = `${chapter}:${verse}`;
    const immediate = getCachedOrFallbackVerse(chapter, verse, gitaCacheRef.current);

    setGitaVerse(immediate);
    setGitaProgress((prev) => ({
      ...prev,
      currentIndex: globalIndex,
      seenIndices: prev.seenIndices.includes(globalIndex)
        ? prev.seenIndices
        : [...prev.seenIndices, globalIndex],
    }));

    // Skip network request if we already have a real (non-fallback) cached verse
    if (immediate && !immediate.isFallback) {
      setIsGitaLoading(false);
      return;
    }

    setIsGitaLoading(true);
    void fetchGitaVerse(chapter, verse, gitaCacheRef.current).then((fetched) => {
      if (gitaRequestIdRef.current !== requestId) return;
      setGitaVerse(fetched);
      setIsGitaLoading(false);
      if (!fetched.isFallback) {
        setGitaProgress((prev) => ({
          ...prev,
          cache: { ...prev.cache, [key]: fetched },
        }));
      }
    });
  }, []);

  // Advance to a new unseen verse every time the app opens
  useEffect(() => {
    const initial = loadGitaProgress();
    const nextIndex = pickNextUnseenIndex(initial.seenIndices);
    loadGitaByIndex(nextIndex);
  }, [loadGitaByIndex]);

  const handleAnotherGitaVerse = useCallback(() => {
    const nextIndex = pickNextUnseenIndex(gitaProgress.seenIndices);
    loadGitaByIndex(nextIndex);
  }, [gitaProgress.seenIndices, loadGitaByIndex]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        quickCaptureRef.current?.focus();
        return;
      }

      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsDataModalOpen(false);
        setIsMobileMenuOpen(false);
        setIsRightPanelOpen(false);
        setIsGitaOpen(false);
        setPendingDeleteNote(null);
        return;
      }

      if (!isEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const key = e.key.toLowerCase();
        if (key === 'g') {
          e.preventDefault();
          setViewMode('graph');
        } else if (key === 'c') {
          e.preventDefault();
          setViewMode('canvas');
        } else if (key === 'd') {
          e.preventDefault();
          setViewMode('tasks');
        } else if (key === 'j') {
          e.preventDefault();
          setViewMode('journal');
        } else if (key === 'h') {
          e.preventDefault();
          setViewMode('consistency');
        } else if (key === 'v') {
          e.preventDefault();
          setViewMode('vision');
        } else if (key === 'm') {
          e.preventDefault();
          setViewMode('models');
        } else if (key === 'l') {
          e.preventDefault();
          setViewMode('library');
        } else if (key === 't') {
          e.preventDefault();
          setViewMode('today');
        } else if (key === 'i') {
          e.preventDefault();
          setViewMode('insights');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const activeNote = useMemo(
    () => brain.notes.find((n) => n.id === activeNoteId) ?? null,
    [brain.notes, activeNoteId]
  );

  const folderCounts = useMemo(() => {
    const counts: Record<ParaFolder, number> = {
      inbox: 0,
      projects: 0,
      areas: 0,
      resources: 0,
      archive: 0,
    };
    for (const note of brain.notes) counts[note.folder] = (counts[note.folder] ?? 0) + 1;
    return counts;
  }, [brain.notes]);

  const books = useMemo(() => brain.books ?? DEFAULT_BOOKS_CATALOG, [brain.books]);
  const goals = useMemo(() => brain.goals ?? SAMPLE_GOALS, [brain.goals]);
  const dailyTasks = useMemo(() => brain.dailyTasks ?? SAMPLE_DAILY_TASKS, [brain.dailyTasks]);
  const customHabits = useMemo(() => brain.customHabits ?? SAMPLE_CUSTOM_HABITS, [brain.customHabits]);
  const habitLogs = useMemo(() => brain.habitLogs ?? SAMPLE_HABIT_LOGS, [brain.habitLogs]);
  const visionCards = useMemo(() => brain.visionCards ?? SAMPLE_VISION_CARDS, [brain.visionCards]);
  const mentalModels = useMemo(() => brain.mentalModels ?? SAMPLE_MENTAL_MODELS, [brain.mentalModels]);
  const pendingTaskCount = useMemo(() => {
    const todayKey = getJournalDateKey();
    return dailyTasks.filter((t) => t.dateKey === todayKey && !t.completed).length;
  }, [dailyTasks]);
  const tagsWithCounts = useMemo(() => getAllTagsWithCounts(brain.notes), [brain.notes]);
  const orphanCount = useMemo(() => getOrphanNotes(brain.notes).length, [brain.notes]);
  const hasSampleNotes = useMemo(() => brain.notes.some((n) => n.isSample), [brain.notes]);

  const navigateTo = useCallback(
    (next: ViewMode) => {
      if (next === 'editor' && viewMode !== 'editor') {
        setPreviousView(viewMode);
      }
      setViewMode(next);
    },
    [viewMode]
  );

  const openNoteInEditor = useCallback(
    (id: string) => {
      setActiveNoteId(id);
      if (viewMode !== 'editor') setPreviousView(viewMode);
      setViewMode('editor');
    },
    [viewMode]
  );

  const handleCapture = useCallback(
    ({ title, body, tags, type }: { title: string; body: string; tags: string[]; type: NoteType }) => {
      const now = new Date().toISOString();
      const newNote: Note = {
        id: generateNoteId(),
        title,
        body,
        type,
        folder: 'inbox',
        tags,
        createdAt: now,
        updatedAt: now,
        canvasX: 160 + (brain.notes.length % 4) * 240,
        canvasY: 160 + (Math.floor(brain.notes.length / 4) % 4) * 160,
      };
      setBrain((prev) => ({
        ...prev,
        notes: [newNote, ...prev.notes],
      }));
      setActiveNoteId(newNote.id);
      showToast(`Captured “${title}” to Inbox`);
    },
    [brain.notes.length, showToast]
  );

  const handleUpdateNote = useCallback((id: string, patch: Partial<Note>) => {
    const now = new Date().toISOString();
    setBrain((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n)),
    }));
  }, []);

  const handleEnsureJournalNote = useCallback((_dateKey: string, note: Note) => {
    setBrain((prev) => {
      if (prev.notes.some((n) => n.id === note.id)) return prev;
      return {
        ...prev,
        notes: [note, ...prev.notes],
      };
    });
    setActiveNoteId(note.id);
  }, []);

  const handleLinkNotes = useCallback(
    (sourceId: string, targetTitle: string) => {
      const now = new Date().toISOString();
      setBrain((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === sourceId ? { ...n, body: appendWikiLink(n.body, targetTitle), updatedAt: now } : n
        ),
      }));
      showToast(`Linked to “${targetTitle}”`);
    },
    [showToast]
  );

  const handleCreateAndLink = useCallback(
    (sourceId: string, newTitle: string) => {
      const now = new Date().toISOString();
      const created: Note = {
        id: generateNoteId(),
        title: newTitle,
        body: '',
        type: 'idea',
        folder: 'inbox',
        tags: [],
        createdAt: now,
        updatedAt: now,
        canvasX: 220,
        canvasY: 220,
      };
      setBrain((prev) => ({
        ...prev,
        notes: [
          created,
          ...prev.notes.map((n) =>
            n.id === sourceId ? { ...n, body: appendWikiLink(n.body, newTitle), updatedAt: now } : n
          ),
        ],
      }));
      setActiveNoteId(created.id);
      setViewMode('editor');
      showToast(`Created and linked “${newTitle}”`);
    },
    [showToast]
  );

  const handleCreateNoteWithTitle = useCallback(
    (title: string) => {
      const now = new Date().toISOString();
      const created: Note = {
        id: generateNoteId(),
        title,
        body: '',
        type: 'idea',
        folder: 'inbox',
        tags: [],
        createdAt: now,
        updatedAt: now,
        canvasX: 200,
        canvasY: 200,
      };
      setBrain((prev) => ({ ...prev, notes: [created, ...prev.notes] }));
      openNoteInEditor(created.id);
      showToast(`Created “${title}”`);
    },
    [openNoteInEditor, showToast]
  );

  const handleConfirmDeleteNote = useCallback(() => {
    if (!pendingDeleteNote) return;
    const targetId = pendingDeleteNote.id;
    const targetTitle = pendingDeleteNote.title;
    setBrain((prev) => {
      const remainingNotes = prev.notes.filter((n) => n.id !== targetId);
      const remainingArrows = prev.arrows.filter(
        (a) => a.fromNoteId !== targetId && a.toNoteId !== targetId
      );
      const updatedBooks = prev.books?.map((b) =>
        b.linkedNoteId === targetId ? { ...b, linkedNoteId: undefined } : b
      );
      if (activeNoteId === targetId) {
        setActiveNoteId(remainingNotes[0]?.id ?? null);
        if (viewMode === 'editor') setViewMode('list');
      }
      return {
        ...prev,
        notes: remainingNotes,
        arrows: remainingArrows,
        ...(updatedBooks ? { books: updatedBooks } : {}),
      };
    });
    setPendingDeleteNote(null);
    showToast(`Deleted “${targetTitle}”`);
  }, [pendingDeleteNote, activeNoteId, viewMode, showToast]);

  const handleSaveGitaNote = useCallback(
    (verse: GitaVerse) => {
      const chapterName = GITA_CHAPTER_NAMES[verse.chapter - 1] ?? 'Bhagavad Gita';
      const title = `Bhagavad Gita ${verse.chapter}.${verse.verse} — ${chapterName}`;
      const existing = brain.notes.find((n) => n.title.toLowerCase() === title.toLowerCase());
      if (existing) {
        setIsGitaOpen(false);
        openNoteInEditor(existing.id);
        showToast(`Opened existing note for BG ${verse.chapter}.${verse.verse}`);
        return;
      }

      const now = new Date().toISOString();
      const bodyParts = [
        `## Sanskrit`,
        verse.sanskrit,
        verse.transliteration ? `\n*${verse.transliteration}*` : '',
        `\n## English Translation`,
        `> ${verse.english}`,
        verse.commentary ? `\n## Commentary\n${verse.commentary}` : '',
        `\n## Personal Reflection\n`,
      ].filter(Boolean);

      const newNote: Note = {
        id: generateNoteId(),
        title,
        body: bodyParts.join('\n'),
        type: 'source',
        folder: 'resources',
        tags: ['bhagavad-gita', 'spirituality', 'philosophy'],
        createdAt: now,
        updatedAt: now,
        canvasX: 180 + (brain.notes.length % 4) * 240,
        canvasY: 180 + (Math.floor(brain.notes.length / 4) % 4) * 160,
      };
      setBrain((prev) => ({
        ...prev,
        notes: [newNote, ...prev.notes],
      }));
      setIsGitaOpen(false);
      openNoteInEditor(newNote.id);
      showToast(`Saved BG ${verse.chapter}.${verse.verse} to Resources`);
    },
    [brain.notes, openNoteInEditor, showToast]
  );

  const handleUpdateBook = useCallback((id: string, patch: Partial<BookItem>) => {
    setBrain((prev) => {
      const current = prev.books ?? DEFAULT_BOOKS_CATALOG;
      return {
        ...prev,
        books: current.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      };
    });
  }, []);

  const handleAddBook = useCallback(
    (book: Omit<BookItem, 'id'>) => {
      const created: BookItem = {
        ...book,
        id: `bk-custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setBrain((prev) => {
        const current = prev.books ?? DEFAULT_BOOKS_CATALOG;
        return {
          ...prev,
          books: [created, ...current],
        };
      });
      showToast(`Added “${created.title}” to Reading Shelf`);
    },
    [showToast]
  );

  const handleCreateOrOpenBookNote = useCallback(
    (book: BookItem) => {
      if (book.linkedNoteId) {
        const existing = brain.notes.find((n) => n.id === book.linkedNoteId);
        if (existing) {
          openNoteInEditor(existing.id);
          return;
        }
      }
      const existingByTitle = brain.notes.find(
        (n) => n.title.toLowerCase() === book.title.toLowerCase()
      );
      if (existingByTitle) {
        setBrain((prev) => ({
          ...prev,
          books: (prev.books ?? DEFAULT_BOOKS_CATALOG).map((b) =>
            b.id === book.id ? { ...b, linkedNoteId: existingByTitle.id } : b
          ),
        }));
        openNoteInEditor(existingByTitle.id);
        return;
      }

      const now = new Date().toISOString();
      const catMeta = BOOK_CATEGORY_META[book.category];
      const guide = getBookGuide(book);
      const yearText = book.year < 0 ? `${Math.abs(book.year)} BCE` : String(book.year);
      const bodyLines = [
        `**Author:** ${book.author} (${yearText})`,
        `**Category:** ${catMeta.label}`,
        '',
        '## Core Idea',
        guide.coreThesis,
        '',
        '## Key Principles',
        ...guide.keyLessons.map((l) => `- ${l}`),
        '',
        '## Practice Prompt',
        guide.practicePrompt,
        '',
        '## Personal Notes',
        book.personalNote || '',
      ];
      const newNote: Note = {
        id: generateNoteId(),
        title: book.title,
        body: bodyLines.join('\n'),
        type: 'source',
        folder: 'resources',
        tags: ['reading', catMeta.tag],
        createdAt: now,
        updatedAt: now,
        canvasX: 200 + (brain.notes.length % 4) * 240,
        canvasY: 200 + (Math.floor(brain.notes.length / 4) % 4) * 160,
      };
      setBrain((prev) => ({
        ...prev,
        notes: [newNote, ...prev.notes],
        books: (prev.books ?? DEFAULT_BOOKS_CATALOG).map((b) =>
          b.id === book.id ? { ...b, linkedNoteId: newNote.id } : b
        ),
      }));
      openNoteInEditor(newNote.id);
      showToast(`Added “${book.title}” to your graph`);
    },
    [brain.notes, openNoteInEditor, showToast]
  );

  const handleAddGoal = useCallback(
    (title: string, area: string, targetDate?: string, vision?: string): string => {
      const created = createGoal({ title, area, targetDate, vision });
      setBrain((prev) => ({
        ...prev,
        goals: [created, ...(prev.goals ?? SAMPLE_GOALS)],
      }));
      showToast(`Created goal “${created.title}”`);
      return created.id;
    },
    [showToast]
  );

  const handleCreateGoalFromBook = useCallback(
    (title: string, area: string, vision: string) => {
      handleAddGoal(title, area, undefined, vision);
      setViewMode('goals');
    },
    [handleAddGoal]
  );

  const handleUpdateGoal = useCallback((id: string, patch: Partial<GoalItem>) => {
    const now = new Date().toISOString();
    setBrain((prev) => ({
      ...prev,
      goals: (prev.goals ?? SAMPLE_GOALS).map((g) =>
        g.id === id ? { ...g, ...patch, updatedAt: now, isSample: false } : g
      ),
    }));
  }, []);

  const handleDeleteGoal = useCallback(
    (id: string) => {
      setBrain((prev) => ({
        ...prev,
        goals: (prev.goals ?? SAMPLE_GOALS).filter((g) => g.id !== id),
        ...(prev.customHabits
          ? {
              customHabits: prev.customHabits.map((h) =>
                h.linkedGoalId === id ? { ...h, linkedGoalId: undefined } : h
              ),
            }
          : {}),
        ...(prev.visionCards
          ? {
              visionCards: prev.visionCards.map((v) =>
                v.linkedGoalId === id ? { ...v, linkedGoalId: undefined } : v
              ),
            }
          : {}),
      }));
      showToast('Goal deleted');
    },
    [showToast]
  );

  // Cross-view jump actions
  const handleOpenGoal = useCallback((goalId: string) => {
    setJumpGoalId(goalId);
    setViewMode('goals');
  }, []);

  const handleOpenTasksForDate = useCallback((dateKey: string) => {
    setJumpTasksDateKey(dateKey);
    setViewMode('tasks');
  }, []);

  const handleOpenJournalForDate = useCallback((dateKey: string) => {
    setJumpJournalDateKey(dateKey);
    setViewMode('journal');
  }, []);

  // Custom Habits & Consistency handlers
  const handleAddHabit = useCallback(
    (input: {
      title: string;
      category: string;
      targetPerWeek: number;
      accent: HabitAccent;
      linkedGoalId?: string;
    }) => {
      const created = createCustomHabit(input);
      setBrain((prev) => ({
        ...prev,
        customHabits: [...(prev.customHabits ?? SAMPLE_CUSTOM_HABITS), created],
      }));
      showToast(`Added habit “${created.title}”`);
    },
    [showToast]
  );

  const handleToggleHabit = useCallback((habitId: string, dateKey: string) => {
    setBrain((prev) => ({
      ...prev,
      habitLogs: toggleHabitLogEntry(prev.habitLogs ?? SAMPLE_HABIT_LOGS, habitId, dateKey),
    }));
  }, []);

  const handleDeleteHabit = useCallback(
    (habitId: string) => {
      setBrain((prev) => ({
        ...prev,
        customHabits: (prev.customHabits ?? SAMPLE_CUSTOM_HABITS).filter((h) => h.id !== habitId),
      }));
      showToast('Habit removed');
    },
    [showToast]
  );

  // Vision Board handlers
  const handleAddVisionCard = useCallback(
    (input: Omit<VisionCard, 'id' | 'order' | 'createdAt'>) => {
      setBrain((prev) => {
        const current = prev.visionCards ?? SAMPLE_VISION_CARDS;
        const created = createVisionCard({ ...input, order: current.length });
        return {
          ...prev,
          visionCards: [...current, created],
        };
      });
      showToast(`Added “${input.title}” to Vision Board`);
    },
    [showToast]
  );

  const handleUpdateVisionCard = useCallback((id: string, patch: Partial<VisionCard>) => {
    setBrain((prev) => ({
      ...prev,
      visionCards: (prev.visionCards ?? SAMPLE_VISION_CARDS).map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));
  }, []);

  const handleDeleteVisionCard = useCallback(
    (id: string) => {
      setBrain((prev) => ({
        ...prev,
        visionCards: (prev.visionCards ?? SAMPLE_VISION_CARDS).filter((c) => c.id !== id),
      }));
      showToast('Vision card removed');
    },
    [showToast]
  );

  // Mental Models & Quotes Deck handlers
  const handleAddMentalModel = useCallback(
    (input: {
      kind: MentalModelKind;
      title: string;
      body: string;
      applyPrompt?: string;
      sourceLabel?: string;
      sourceType?: 'book' | 'gita' | 'note' | 'custom';
      tags?: string[];
      favorite?: boolean;
    }) => {
      const created = createMentalModelCard(input);
      setBrain((prev) => ({
        ...prev,
        mentalModels: [created, ...(prev.mentalModels ?? SAMPLE_MENTAL_MODELS)],
      }));
      showToast(`Saved “${created.title}” to Wisdom Deck`);
    },
    [showToast]
  );

  const handleUpdateMentalModel = useCallback((id: string, patch: Partial<MentalModelCard>) => {
    setBrain((prev) => ({
      ...prev,
      mentalModels: (prev.mentalModels ?? SAMPLE_MENTAL_MODELS).map((m) =>
        m.id === id ? { ...m, ...patch } : m
      ),
    }));
  }, []);

  const handleDeleteMentalModel = useCallback(
    (id: string) => {
      setBrain((prev) => ({
        ...prev,
        mentalModels: (prev.mentalModels ?? SAMPLE_MENTAL_MODELS).filter((m) => m.id !== id),
      }));
      showToast('Removed from Wisdom Deck');
    },
    [showToast]
  );

  const handleMarkMentalModelReviewed = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      setBrain((prev) => ({
        ...prev,
        mentalModels: (prev.mentalModels ?? SAMPLE_MENTAL_MODELS).map((m) =>
          m.id === id ? { ...m, reviewCount: m.reviewCount + 1, lastReviewedAt: now } : m
        ),
      }));
      showToast('Marked as applied today');
    },
    [showToast]
  );

  const handleSaveBookPrincipleToDeck = useCallback(
    (book: BookItem, principleText: string, applyPrompt: string) => {
      const sourceLabel = `${book.title} — ${book.author}`;
      const existing = findDuplicateWisdomCard(mentalModels, principleText, sourceLabel);
      if (existing) {
        showToast('Already saved in your Wisdom Deck');
        return;
      }
      const shortTitle =
        principleText.length > 52 ? `${principleText.slice(0, 49).trim()}…` : principleText;
      handleAddMentalModel({
        kind: 'principle',
        title: shortTitle,
        body: principleText,
        applyPrompt,
        sourceLabel,
        sourceType: 'book',
        tags: [BOOK_CATEGORY_META[book.category].tag, 'reading'],
      });
    },
    [mentalModels, handleAddMentalModel, showToast]
  );

  const handleSaveGitaToDeck = useCallback(
    (verse: GitaVerse) => {
      const cleanEnglish = verse.english.replace(/^\d+\.\d+\s+/, '').trim();
      const sourceLabel = `Bhagavad Gita ${verse.chapter}.${verse.verse}`;
      const existing = findDuplicateWisdomCard(mentalModels, cleanEnglish, sourceLabel);
      if (existing) {
        showToast(`BG ${verse.chapter}.${verse.verse} is already in your Wisdom Deck`);
        return;
      }
      const chapterName = GITA_CHAPTER_NAMES[verse.chapter - 1] ?? 'Wisdom';
      handleAddMentalModel({
        kind: 'verse',
        title: `BG ${verse.chapter}.${verse.verse} — ${chapterName}`,
        body: cleanEnglish,
        applyPrompt: 'Pause for 30 seconds before responding today and align with steady intention.',
        sourceLabel,
        sourceType: 'gita',
        tags: ['bhagavad-gita', 'philosophy'],
        favorite: true,
      });
    },
    [mentalModels, handleAddMentalModel, showToast]
  );

  const handleSendWisdomToJournal = useCallback(
    (card: MentalModelCard) => {
      const todayKey = getJournalDateKey();
      const existing = findJournalEntryByDate(brain.notes, todayKey);
      const baseNote = existing ?? createDailyJournalNote(todayKey);
      const sections = parseJournalSections(baseNote.body);
      const block = formatWisdomForJournal(card);
      const nextReflections = sections.reflections.trim()
        ? sections.reflections.includes(card.body)
          ? sections.reflections
          : `${sections.reflections.trim()}\n\n${block}`
        : block;
      const updatedNote: Note = {
        ...baseNote,
        body: serializeJournalSections({ ...sections, reflections: nextReflections }),
        updatedAt: new Date().toISOString(),
      };
      setBrain((prev) => ({
        ...prev,
        notes: existing
          ? prev.notes.map((n) => (n.id === existing.id ? updatedNote : n))
          : [updatedNote, ...prev.notes],
      }));
      setJumpJournalDateKey(todayKey);
      setActiveNoteId(updatedNote.id);
      setViewMode('journal');
      showToast('Added quote to Today’s Journal');
    },
    [brain.notes, showToast]
  );

  const handlePromoteWisdomToNote = useCallback(
    (card: MentalModelCard) => {
      const now = new Date().toISOString();
      const existing = brain.notes.find((n) => n.title.toLowerCase() === card.title.toLowerCase());
      if (existing) {
        openNoteInEditor(existing.id);
        return;
      }
      const lines = [
        `> ${card.body}`,
        card.sourceLabel ? `\n**Source:** ${card.sourceLabel}` : '',
        card.applyPrompt ? `\n## When to Apply\n${card.applyPrompt}` : '',
        '\n## Personal Notes\n',
      ].filter(Boolean);
      const created: Note = {
        id: generateNoteId(),
        title: card.title,
        body: lines.join('\n'),
        type: card.kind === 'mental-model' ? 'idea' : 'source',
        folder: 'resources',
        tags: Array.from(new Set([...card.tags, 'wisdom-deck'])),
        createdAt: now,
        updatedAt: now,
        canvasX: 180 + (brain.notes.length % 4) * 240,
        canvasY: 180 + (Math.floor(brain.notes.length / 4) % 4) * 160,
      };
      setBrain((prev) => ({ ...prev, notes: [created, ...prev.notes] }));
      openNoteInEditor(created.id);
      showToast(`Created note “${card.title}”`);
    },
    [brain.notes, openNoteInEditor, showToast]
  );

  const handleAddDailyTask = useCallback(
    (input: {
      title: string;
      dateKey: string;
      priority: TaskPriority;
      timeBlock: TaskTimeBlock;
      area: string;
      estimateMinutes?: number;
      pinned?: boolean;
      repeatDaily?: boolean;
      notes?: string;
    }) => {
      const created = createDailyTask(input);
      setBrain((prev) => ({
        ...prev,
        dailyTasks: [created, ...(prev.dailyTasks ?? SAMPLE_DAILY_TASKS)],
      }));
      showToast(`Added task “${created.title}”`);
    },
    [showToast]
  );

  const handleUpdateDailyTask = useCallback((id: string, patch: Partial<DailyTask>) => {
    setBrain((prev) => ({
      ...prev,
      dailyTasks: (prev.dailyTasks ?? SAMPLE_DAILY_TASKS).map((t) =>
        t.id === id ? { ...t, ...patch, isSample: false } : t
      ),
    }));
  }, []);

  const handleDeleteDailyTask = useCallback(
    (id: string) => {
      setBrain((prev) => ({
        ...prev,
        dailyTasks: (prev.dailyTasks ?? SAMPLE_DAILY_TASKS).filter((t) => t.id !== id),
      }));
      showToast('Task removed');
    },
    [showToast]
  );

  const handleClearCompletedForDate = useCallback(
    (dateKey: string) => {
      setBrain((prev) => ({
        ...prev,
        dailyTasks: (prev.dailyTasks ?? SAMPLE_DAILY_TASKS).filter(
          (t) => !(t.dateKey === dateKey && t.completed)
        ),
      }));
      showToast('Cleared completed tasks');
    },
    [showToast]
  );

  const handleRolloverFromYesterday = useCallback(
    (targetDateKey: string) => {
      let movedCount = 0;
      setBrain((prev) => {
        const current = prev.dailyTasks ?? SAMPLE_DAILY_TASKS;
        const candidates = getRolloverCandidates(current, targetDateKey);
        if (candidates.length === 0) return prev;
        movedCount = candidates.length;
        const movedIds = new Set(candidates.map((c) => c.id));
        return {
          ...prev,
          dailyTasks: current.map((t) =>
            movedIds.has(t.id) ? { ...t, dateKey: targetDateKey, isSample: false } : t
          ),
        };
      });
      if (movedCount > 0) {
        showToast(`Moved ${movedCount} unfinished ${movedCount === 1 ? 'task' : 'tasks'} to today`);
      }
    },
    [showToast]
  );

  const handleEnsureRoutinesForDate = useCallback((targetDateKey: string) => {
    setBrain((prev) => {
      const current = prev.dailyTasks ?? SAMPLE_DAILY_TASKS;
      const generated = generateMissingRoutineTasks(current, targetDateKey);
      if (generated.length === 0) return prev;
      return {
        ...prev,
        dailyTasks: [...generated, ...current],
      };
    });
  }, []);

  const handleSendTasksToJournal = useCallback(
    (dateKey: string, dayTasks: DailyTask[]) => {
      const existing = findJournalEntryByDate(brain.notes, dateKey);
      const baseNote = existing ?? createDailyJournalNote(dateKey);
      const sections = parseJournalSections(baseNote.body);

      const existingTexts = new Set(
        sections.tasks.map((t) => t.text.trim().toLowerCase()).filter(Boolean)
      );
      const nextTasks = sections.tasks.filter((t) => t.text.trim().length > 0);
      let added = 0;
      for (const dt of dayTasks) {
        const key = dt.title.trim().toLowerCase();
        if (!key || existingTexts.has(key)) continue;
        existingTexts.add(key);
        nextTasks.push({ text: dt.title, done: dt.completed });
        added += 1;
      }

      const updatedNote: Note = {
        ...baseNote,
        body: serializeJournalSections({ ...sections, tasks: nextTasks }),
        updatedAt: new Date().toISOString(),
      };

      setBrain((prev) => ({
        ...prev,
        notes: existing
          ? prev.notes.map((n) => (n.id === existing.id ? updatedNote : n))
          : [updatedNote, ...prev.notes],
      }));
      setActiveNoteId(updatedNote.id);
      setViewMode('journal');
      showToast(
        added > 0
          ? `Synced ${added} ${added === 1 ? 'task' : 'tasks'} to Daily Journal`
          : 'Tasks already listed in Daily Journal'
      );
    },
    [brain.notes, showToast]
  );

  const handleExportSingleMarkdown = useCallback((note: Note) => {
    const slug = note.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'note';
    const blob = new Blob([exportSingleNoteMarkdown(note)], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const handleMoveCanvasNote = useCallback((id: string, x: number, y: number) => {
    setBrain((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, canvasX: x, canvasY: y } : n)),
    }));
  }, []);

  const handleAddCluster = useCallback((cluster: CanvasCluster) => {
    setBrain((prev) => ({ ...prev, clusters: [...prev.clusters, cluster] }));
  }, []);

  const handleUpdateCluster = useCallback((id: string, patch: Partial<CanvasCluster>) => {
    setBrain((prev) => ({
      ...prev,
      clusters: prev.clusters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const handleDeleteCluster = useCallback((id: string) => {
    setBrain((prev) => ({ ...prev, clusters: prev.clusters.filter((c) => c.id !== id) }));
  }, []);

  const handleAddArrow = useCallback((fromNoteId: string, toNoteId: string, label?: string) => {
    setBrain((prev) => {
      if (prev.arrows.some((a) => a.fromNoteId === fromNoteId && a.toNoteId === toNoteId)) {
        return prev;
      }
      return {
        ...prev,
        arrows: [
          ...prev.arrows,
          { id: `a-${Date.now()}`, fromNoteId, toNoteId, label },
        ],
      };
    });
  }, []);

  const handleDeleteArrow = useCallback((id: string) => {
    setBrain((prev) => ({ ...prev, arrows: prev.arrows.filter((a) => a.id !== id) }));
  }, []);

  const handleImportState = useCallback(
    (incoming: BrainState, mode: 'replace' | 'merge') => {
      if (mode === 'replace') {
        setBrain(incoming);
        setActiveNoteId(incoming.notes[0]?.id ?? null);
        return;
      }
      setBrain((prev) => {
        const existingIds = new Set(prev.notes.map((n) => n.id));
        const newNotes = incoming.notes.filter((n) => !existingIds.has(n.id));
        const existingClusterIds = new Set(prev.clusters.map((c) => c.id));
        const newClusters = incoming.clusters.filter((c) => !existingClusterIds.has(c.id));
        const existingArrowIds = new Set(prev.arrows.map((a) => a.id));
        const newArrows = incoming.arrows.filter((a) => !existingArrowIds.has(a.id));
        let mergedBooks = prev.books;
        if (incoming.books && incoming.books.length > 0) {
          const baseBooks = prev.books ?? DEFAULT_BOOKS_CATALOG;
          const existingBookIds = new Set(baseBooks.map((b) => b.id));
          mergedBooks = [...baseBooks, ...incoming.books.filter((b) => !existingBookIds.has(b.id))];
        }
        let mergedGoals = prev.goals;
        if (incoming.goals && incoming.goals.length > 0) {
          const baseGoals = prev.goals ?? SAMPLE_GOALS;
          const existingGoalIds = new Set(baseGoals.map((g) => g.id));
          mergedGoals = [...baseGoals, ...incoming.goals.filter((g) => !existingGoalIds.has(g.id))];
        }
        let mergedDailyTasks = prev.dailyTasks;
        if (incoming.dailyTasks && incoming.dailyTasks.length > 0) {
          const baseTasks = prev.dailyTasks ?? SAMPLE_DAILY_TASKS;
          const existingTaskIds = new Set(baseTasks.map((t) => t.id));
          mergedDailyTasks = [
            ...baseTasks,
            ...incoming.dailyTasks.filter((t) => !existingTaskIds.has(t.id)),
          ];
        }
        let mergedHabits = prev.customHabits;
        if (incoming.customHabits && incoming.customHabits.length > 0) {
          const baseHabits = prev.customHabits ?? SAMPLE_CUSTOM_HABITS;
          const existingHabitIds = new Set(baseHabits.map((h) => h.id));
          mergedHabits = [
            ...baseHabits,
            ...incoming.customHabits.filter((h) => !existingHabitIds.has(h.id)),
          ];
        }
        let mergedHabitLogs = prev.habitLogs;
        if (incoming.habitLogs) {
          const nextLogs = { ...(prev.habitLogs ?? SAMPLE_HABIT_LOGS) };
          for (const [dk, ids] of Object.entries(incoming.habitLogs)) {
            if (!Array.isArray(ids)) continue;
            const merged = Array.from(new Set([...(nextLogs[dk] ?? []), ...ids]));
            if (merged.length > 0) nextLogs[dk] = merged;
          }
          mergedHabitLogs = nextLogs;
        }
        let mergedVision = prev.visionCards;
        if (incoming.visionCards && incoming.visionCards.length > 0) {
          const baseVision = prev.visionCards ?? SAMPLE_VISION_CARDS;
          const existingVisionIds = new Set(baseVision.map((v) => v.id));
          mergedVision = [
            ...baseVision,
            ...incoming.visionCards.filter((v) => !existingVisionIds.has(v.id)),
          ];
        }
        let mergedModels = prev.mentalModels;
        if (incoming.mentalModels && incoming.mentalModels.length > 0) {
          const baseModels = prev.mentalModels ?? SAMPLE_MENTAL_MODELS;
          const existingModelIds = new Set(baseModels.map((m) => m.id));
          mergedModels = [
            ...baseModels,
            ...incoming.mentalModels.filter((m) => !existingModelIds.has(m.id)),
          ];
        }
        return {
          version: 1,
          notes: [...newNotes, ...prev.notes],
          clusters: [...prev.clusters, ...newClusters],
          arrows: [...prev.arrows, ...newArrows],
          ...(mergedBooks ? { books: mergedBooks } : {}),
          ...(mergedGoals ? { goals: mergedGoals } : {}),
          ...(mergedDailyTasks ? { dailyTasks: mergedDailyTasks } : {}),
          ...(mergedHabits ? { customHabits: mergedHabits } : {}),
          ...(mergedHabitLogs ? { habitLogs: mergedHabitLogs } : {}),
          ...(mergedVision ? { visionCards: mergedVision } : {}),
          ...(mergedModels ? { mentalModels: mergedModels } : {}),
        };
      });
    },
    []
  );

  const handleImportKeepNotes = useCallback((importedNotes: Note[]) => {
    setBrain((prev) => ({
      ...prev,
      notes: [...importedNotes, ...prev.notes],
    }));
    if (importedNotes[0]) {
      setActiveNoteId(importedNotes[0].id);
    }
  }, []);

  const handleClearSampleData = useCallback(() => {
    setBrain((prev) => {
      const userNotes = prev.notes.filter((n) => !n.isSample);
      const userIds = new Set(userNotes.map((n) => n.id));
      const userArrows = prev.arrows.filter(
        (a) => userIds.has(a.fromNoteId) && userIds.has(a.toNoteId)
      );
      const nextClusters = userNotes.length === 0 ? [] : prev.clusters;
      const updatedBooks = prev.books?.map((b) =>
        b.linkedNoteId && !userIds.has(b.linkedNoteId) ? { ...b, linkedNoteId: undefined } : b
      );
      const userGoals = (prev.goals ?? SAMPLE_GOALS).filter((g) => !g.isSample);
      const userDailyTasks = (prev.dailyTasks ?? SAMPLE_DAILY_TASKS).filter((t) => !t.isSample);
      const userHabits = (prev.customHabits ?? SAMPLE_CUSTOM_HABITS).filter((h) => !h.isSample);
      const userHabitIds = new Set(userHabits.map((h) => h.id));
      const nextHabitLogs: Record<string, string[]> = {};
      for (const [dk, ids] of Object.entries(prev.habitLogs ?? SAMPLE_HABIT_LOGS)) {
        const keep = ids.filter((id) => userHabitIds.has(id));
        if (keep.length > 0) nextHabitLogs[dk] = keep;
      }
      const userVisionCards = (prev.visionCards ?? SAMPLE_VISION_CARDS).filter((v) => !v.isSample);
      const userMentalModels = (prev.mentalModels ?? SAMPLE_MENTAL_MODELS).filter((m) => !m.isSample);
      setActiveNoteId(userNotes[0]?.id ?? null);
      return {
        version: 1,
        notes: userNotes,
        clusters: nextClusters,
        arrows: userArrows,
        ...(updatedBooks ? { books: updatedBooks } : {}),
        goals: userGoals,
        dailyTasks: userDailyTasks,
        customHabits: userHabits,
        habitLogs: nextHabitLogs,
        visionCards: userVisionCards,
        mentalModels: userMentalModels,
      };
    });
  }, []);

  const handleRestoreSampleData = useCallback(() => {
    setBrain((prev) => {
      const existingIds = new Set(prev.notes.map((n) => n.id));
      const toAdd = SAMPLE_BRAIN_STATE.notes.filter((n) => !existingIds.has(n.id));
      const existingClusters = new Set(prev.clusters.map((c) => c.id));
      const clustersToAdd = SAMPLE_BRAIN_STATE.clusters.filter((c) => !existingClusters.has(c.id));
      const existingArrows = new Set(prev.arrows.map((a) => a.id));
      const arrowsToAdd = SAMPLE_BRAIN_STATE.arrows.filter((a) => !existingArrows.has(a.id));
      return {
        version: 1,
        notes: [...prev.notes, ...toAdd],
        clusters: [...prev.clusters, ...clustersToAdd],
        arrows: [...prev.arrows, ...arrowsToAdd],
      };
    });
  }, []);

  const showRightPanel = viewSupportsNoteDetails(viewMode);

  return (
    <div className="h-screen w-full flex overflow-hidden bg-[#F6F7F9] dark:bg-[#0C0F14] text-slate-900 dark:text-slate-100">
      {/* Left Navigation Sidebar */}
      <Sidebar
        viewMode={viewMode}
        onChangeView={navigateTo}
        activeFolder={activeFolder}
        onSelectFolder={setActiveFolder}
        activeTag={activeTag}
        onSelectTag={setActiveTag}
        totalNotes={brain.notes.length}
        pendingTaskCount={pendingTaskCount}
        bookCount={books.length}
        goalCount={goals.length}
        folderCounts={folderCounts}
        orphanCount={orphanCount}
        tags={tagsWithCounts}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenDataModal={() => setIsDataModalOpen(true)}
        onOpenGitaVerse={() => setIsGitaOpen(true)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Center Column: Quick Capture + Main View */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <QuickCaptureBar
          inputRef={quickCaptureRef}
          onCapture={handleCapture}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onToggleRightPanel={() => setIsRightPanelOpen((prev) => !prev)}
          showRightPanelToggle={showRightPanel}
        />

        <main className="flex-1 min-h-0 overflow-hidden relative">
          {viewMode === 'graph' && (
            <GraphView
              notes={brain.notes}
              activeNoteId={activeNoteId}
              onSelectNote={(id) => {
                setActiveNoteId(id);
                if (window.innerWidth < 1280) setIsRightPanelOpen(true);
              }}
              onOpenNoteInEditor={openNoteInEditor}
              isDark={isDark}
            />
          )}

          {viewMode === 'canvas' && (
            <CanvasView
              notes={brain.notes}
              clusters={brain.clusters}
              arrows={brain.arrows}
              activeNoteId={activeNoteId}
              onSelectNote={setActiveNoteId}
              onOpenNoteInEditor={openNoteInEditor}
              onMoveNote={handleMoveCanvasNote}
              onAddCluster={handleAddCluster}
              onUpdateCluster={handleUpdateCluster}
              onDeleteCluster={handleDeleteCluster}
              onAddArrow={handleAddArrow}
              onDeleteArrow={handleDeleteArrow}
            />
          )}

          {viewMode === 'tasks' && (
            <DailyTasksView
              tasks={dailyTasks}
              initialDateKey={jumpTasksDateKey}
              onAddTask={handleAddDailyTask}
              onUpdateTask={handleUpdateDailyTask}
              onDeleteTask={handleDeleteDailyTask}
              onClearCompletedForDate={handleClearCompletedForDate}
              onRolloverFromYesterday={handleRolloverFromYesterday}
              onEnsureRoutinesForDate={handleEnsureRoutinesForDate}
              onSendTasksToJournal={handleSendTasksToJournal}
            />
          )}

          {viewMode === 'journal' && (
            <DailyJournalView
              notes={brain.notes}
              initialDateKey={jumpJournalDateKey}
              onEnsureJournalNote={handleEnsureJournalNote}
              onUpdateNote={handleUpdateNote}
              onSelectNote={setActiveNoteId}
              onOpenInEditor={openNoteInEditor}
            />
          )}

          {viewMode === 'consistency' && (
            <ConsistencyView
              notes={brain.notes}
              dailyTasks={dailyTasks}
              goals={goals}
              books={books}
              customHabits={customHabits}
              habitLogs={habitLogs}
              onAddHabit={handleAddHabit}
              onToggleHabit={handleToggleHabit}
              onDeleteHabit={handleDeleteHabit}
              onOpenTasksForDate={handleOpenTasksForDate}
              onOpenJournalForDate={handleOpenJournalForDate}
              onOpenGoal={handleOpenGoal}
            />
          )}

          {viewMode === 'goals' && (
            <GoalsView
              goals={goals}
              initialGoalId={jumpGoalId}
              visionCards={visionCards}
              onOpenVisionBoard={() => navigateTo('vision')}
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}

          {viewMode === 'vision' && (
            <VisionBoardView
              cards={visionCards}
              goals={goals}
              onAddCard={handleAddVisionCard}
              onUpdateCard={handleUpdateVisionCard}
              onDeleteCard={handleDeleteVisionCard}
              onOpenGoal={handleOpenGoal}
            />
          )}

          {viewMode === 'models' && (
            <MentalModelsView
              cards={mentalModels}
              onAddCard={handleAddMentalModel}
              onUpdateCard={handleUpdateMentalModel}
              onDeleteCard={handleDeleteMentalModel}
              onMarkReviewed={handleMarkMentalModelReviewed}
              onSendToJournal={handleSendWisdomToJournal}
              onPromoteToNote={handlePromoteWisdomToNote}
            />
          )}

          {viewMode === 'library' && (
            <LibraryView
              books={books}
              onUpdateBook={handleUpdateBook}
              onAddBook={handleAddBook}
              onCreateOrOpenBookNote={handleCreateOrOpenBookNote}
              onCreateGoalFromBook={handleCreateGoalFromBook}
              onSavePrincipleToDeck={handleSaveBookPrincipleToDeck}
            />
          )}

          {viewMode === 'list' && (
            <NotesListView
              notes={brain.notes}
              activeFolder={activeFolder}
              activeTag={activeTag}
              onClearTag={() => setActiveTag('all')}
              onClearFolder={() => setActiveFolder('all')}
              onOpenNote={openNoteInEditor}
              onFocusQuickCapture={() => quickCaptureRef.current?.focus()}
            />
          )}

          {viewMode === 'today' && (
            <TodayView
              notes={brain.notes}
              dailyTasks={dailyTasks}
              customHabits={customHabits}
              habitLogs={habitLogs}
              goals={goals}
              books={books}
              mentalModels={mentalModels}
              gitaVerse={gitaVerse}
              gitaLoading={isGitaLoading}
              onOpenNote={openNoteInEditor}
              onNavigate={navigateTo}
              onOpenGoal={handleOpenGoal}
              onAddDailyTask={handleAddDailyTask}
              onToggleDailyTask={(taskId, completed) =>
                handleUpdateDailyTask(taskId, {
                  completed,
                  completedAt: completed ? new Date().toISOString() : undefined,
                })
              }
              onToggleHabit={handleToggleHabit}
              onOpenGitaModal={() => setIsGitaOpen(true)}
              onAnotherGitaVerse={handleAnotherGitaVerse}
              onSaveGitaToDeck={() => {
                if (gitaVerse) handleSaveGitaToDeck(gitaVerse);
              }}
              onSendWisdomToJournal={handleSendWisdomToJournal}
              onMarkWisdomReviewed={handleMarkMentalModelReviewed}
            />
          )}

          {viewMode === 'insights' && (
            <InsightsView
              notes={brain.notes}
              onOpenNote={openNoteInEditor}
              onFilterByTag={(tag) => {
                setActiveTag(tag);
                setActiveFolder('all');
                setViewMode('list');
              }}
            />
          )}

          {viewMode === 'editor' && activeNote && (
            <NoteEditor
              note={activeNote}
              allNotes={brain.notes}
              onUpdateNote={handleUpdateNote}
              onSelectNote={openNoteInEditor}
              onCreateAndLink={handleCreateAndLink}
              onBack={() => setViewMode(previousView === 'editor' ? 'list' : previousView)}
            />
          )}

          {viewMode === 'editor' && !activeNote && (
            <div className="h-full flex items-center justify-center p-6 text-sm text-slate-500">
              Select a note or capture a new thought above.
            </div>
          )}
        </main>
      </div>

      {/* Right Details & Backlinks Panel (auto-hidden on non-note workspace views) */}
      {showRightPanel && (
        <RightPanel
          note={activeNote}
          allNotes={brain.notes}
          onSelectNote={openNoteInEditor}
          onUpdateNote={handleUpdateNote}
          onLinkNotes={handleLinkNotes}
          onCreateAndLink={handleCreateAndLink}
          onExportNoteMarkdown={handleExportSingleMarkdown}
          onDeleteNote={(note) => setPendingDeleteNote(note)}
          isDark={isDark}
          isOpenMobile={isRightPanelOpen}
          onCloseMobile={() => setIsRightPanelOpen(false)}
        />
      )}

      {/* Search Palette (Cmd/Ctrl+K) */}
      <SearchPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        notes={brain.notes}
        mentalModels={mentalModels}
        visionCards={visionCards}
        onSelectNote={openNoteInEditor}
        onNavigate={navigateTo}
        onCreateNoteWithTitle={handleCreateNoteWithTitle}
      />

      {/* Data & Backup Modal */}
      <DataModal
        isOpen={isDataModalOpen}
        onClose={() => setIsDataModalOpen(false)}
        state={brain}
        hasSampleNotes={hasSampleNotes}
        onImportState={handleImportState}
        onImportKeepNotes={handleImportKeepNotes}
        onClearSampleData={handleClearSampleData}
        onRestoreSampleData={handleRestoreSampleData}
      />

      {/* Bhagavad Gita Welcome Card */}
      <GitaWelcomeModal
        isOpen={isGitaOpen}
        verse={gitaVerse}
        isLoading={isGitaLoading}
        seenCount={gitaProgress.seenIndices.length}
        currentIndex={gitaProgress.currentIndex}
        onClose={() => setIsGitaOpen(false)}
        onGoToIndex={loadGitaByIndex}
        onAnotherVerse={handleAnotherGitaVerse}
        onSaveAsNote={handleSaveGitaNote}
        onSaveToDeck={handleSaveGitaToDeck}
        isDark={isDark}
      />

      {/* Custom Delete Confirmation Dialog */}
      {pendingDeleteNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete note"
        >
          <button
            type="button"
            aria-label="Cancel delete"
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={() => setPendingDeleteNote(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] p-5 shadow-2xl space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Delete note?
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                “{pendingDeleteNote.title}” will be removed permanently along with its canvas arrows.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteNote(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteNote}
                className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
              >
                Delete note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg pointer-events-none"
        >
          {toast}
        </div>
      )}

      {/* Offline Status Banner (only shown when network is offline) */}
      <OfflineIndicator />
    </div>
  );
}
