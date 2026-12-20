export type NoteType = 'idea' | 'task' | 'source' | 'person' | 'project';

export type ParaFolder = 'inbox' | 'projects' | 'areas' | 'resources' | 'archive';

export type ViewMode =
  | 'graph'
  | 'canvas'
  | 'editor'
  | 'list'
  | 'today'
  | 'journal'
  | 'tasks'
  | 'goals'
  | 'consistency'
  | 'vision'
  | 'models'
  | 'insights'
  | 'library';

export type TaskPriority = 'high' | 'medium' | 'low';

export type TaskTimeBlock = 'morning' | 'afternoon' | 'evening' | 'anytime';

export interface DailyTask {
  id: string;
  title: string;
  notes?: string;
  dateKey: string; // YYYY-MM-DD (local date)
  completed: boolean;
  completedAt?: string;
  priority: TaskPriority;
  timeBlock: TaskTimeBlock;
  area: string;
  estimateMinutes?: number;
  pinned?: boolean; // Top 3 daily focus (MIT)
  repeatDaily?: boolean;
  /** Optional recurring template key shared across generated daily instances */
  routineKey?: string;
  createdAt: string;
  isSample?: boolean;
}

export type GoalStatus = 'active' | 'achieved' | 'paused';

export interface GoalMilestone {
  id: string;
  label: string;
  done: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  area: string;
  targetDate?: string; // YYYY-MM-DD
  status: GoalStatus;
  vision: string;
  visualization: string;
  progressPercent: number; // 0..100 (auto-computed when milestones exist)
  milestones: GoalMilestone[];
  progressLog: string;
  result: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export type HabitAccent = 'teal' | 'amber' | 'indigo' | 'emerald' | 'rose';

export interface CustomHabit {
  id: string;
  title: string;
  category: string;
  targetPerWeek: number; // 1..7
  accent: HabitAccent;
  linkedGoalId?: string;
  archived?: boolean;
  createdAt: string;
  isSample?: boolean;
}

/** Date key (YYYY-MM-DD) -> list of completed custom habit IDs */
export type HabitLogMap = Record<string, string[]>;

export type VisionArtworkKey =
  | 'sunrise-ridge'
  | 'study-desk'
  | 'coastal-horizon'
  | 'architecture-focus'
  | 'compass-notebook';

export type VisionCategory =
  | 'Career'
  | 'Health'
  | 'Wealth'
  | 'Mindset'
  | 'Relationships'
  | 'Creativity';

export interface VisionCard {
  id: string;
  title: string;
  affirmation: string;
  category: VisionCategory;
  visualKind: 'artwork' | 'upload' | 'typographic';
  artworkKey?: VisionArtworkKey;
  customImageDataUrl?: string;
  typoTheme?: 'teal' | 'amber' | 'slate' | 'indigo' | 'emerald';
  linkedGoalId?: string;
  order: number;
  createdAt: string;
  isSample?: boolean;
}

export type MentalModelKind = 'mental-model' | 'principle' | 'quote' | 'verse';

export interface MentalModelCard {
  id: string;
  kind: MentalModelKind;
  title: string;
  body: string;
  applyPrompt: string;
  sourceLabel: string;
  sourceType: 'book' | 'gita' | 'note' | 'custom';
  sourceNoteId?: string;
  tags: string[];
  favorite: boolean;
  reviewCount: number;
  lastReviewedAt?: string;
  createdAt: string;
  isSample?: boolean;
}

export type BookCategory = 'self-improvement' | 'law-of-attraction' | 'war-strategy';

export type BookStatus = 'to-read' | 'reading' | 'finished';

export interface BookItem {
  id: string;
  title: string;
  author: string;
  year: number;
  category: BookCategory;
  summary: string;
  status: BookStatus;
  rating: number; // 0 (unrated) to 5
  personalNote: string;
  linkedNoteId?: string;
  isCustom?: boolean;
}

export interface GitaVerse {
  chapter: number;
  verse: number;
  globalIndex: number; // 1..700
  sanskrit: string;
  transliteration: string;
  english: string;
  commentary?: string;
  cachedAt: string;
  isFallback?: boolean;
}

export const BOOK_CATEGORY_META: Record<
  BookCategory,
  { label: string; tag: string; color: string; textClass: string }
> = {
  'self-improvement': {
    label: 'Self-Improvement',
    tag: 'self-improvement',
    color: '#D97706',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  'law-of-attraction': {
    label: 'Law of Attraction',
    tag: 'law-of-attraction',
    color: '#4F46E5',
    textClass: 'text-indigo-700 dark:text-indigo-300',
  },
  'war-strategy': {
    label: 'War Strategy',
    tag: 'war-strategy',
    color: '#E11D48',
    textClass: 'text-rose-700 dark:text-rose-300',
  },
};

export interface Note {
  id: string;
  title: string;
  body: string;
  type: NoteType;
  folder: ParaFolder;
  tags: string[];
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  canvasX?: number;
  canvasY?: number;
  isSample?: boolean;
}

export interface CanvasCluster {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: 'teal' | 'indigo' | 'amber' | 'rose' | 'emerald' | 'slate';
}

export interface CanvasArrow {
  id: string;
  fromNoteId: string;
  toNoteId: string;
  label?: string;
}

export interface BrainState {
  version: number;
  notes: Note[];
  clusters: CanvasCluster[];
  arrows: CanvasArrow[];
  books?: BookItem[];
  goals?: GoalItem[];
  dailyTasks?: DailyTask[];
  customHabits?: CustomHabit[];
  habitLogs?: HabitLogMap;
  visionCards?: VisionCard[];
  mentalModels?: MentalModelCard[];
}

export type DateFilter = 'all' | '7d' | '30d' | '90d';

export interface GraphFilter {
  type: NoteType | 'all';
  tag: string | 'all';
  dateRange: DateFilter;
}

export interface GraphNode {
  id: string;
  title: string;
  type: NoteType;
  folder: ParaFolder;
  tags: string[];
  degree: number;
  inDegree: number;
  outDegree: number;
  createdAt: string;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphEdge {
  source: string;
  target: string;
  kind: 'wiki' | 'canvas';
}

export interface InsightsData {
  totalNotes: number;
  totalLinks: number;
  orphanCount: number;
  inboxCount: number;
  mostConnected: Array<{ note: Note; degree: number; inDegree: number; outDegree: number }>;
  notesPerWeek: Array<{ weekLabel: string; weekStart: string; count: number }>;
  tagFrequency: Array<{ tag: string; count: number }>;
  typeCounts: Record<NoteType, number>;
  folderCounts: Record<ParaFolder, number>;
}

export const NOTE_TYPE_META: Record<
  NoteType,
  {
    label: string;
    color: string;
    darkColor: string;
    softBg: string;
    darkSoftBg: string;
    textClass: string;
    ringClass: string;
  }
> = {
  idea: {
    label: 'Idea',
    color: '#D97706',
    darkColor: '#FBBF24',
    softBg: 'bg-amber-50',
    darkSoftBg: 'dark:bg-amber-500/15',
    textClass: 'text-amber-700 dark:text-amber-300',
    ringClass: 'border-amber-300 dark:border-amber-500/40',
  },
  task: {
    label: 'Task',
    color: '#059669',
    darkColor: '#34D399',
    softBg: 'bg-emerald-50',
    darkSoftBg: 'dark:bg-emerald-500/15',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    ringClass: 'border-emerald-300 dark:border-emerald-500/40',
  },
  source: {
    label: 'Source',
    color: '#4F46E5',
    darkColor: '#818CF8',
    softBg: 'bg-indigo-50',
    darkSoftBg: 'dark:bg-indigo-500/15',
    textClass: 'text-indigo-700 dark:text-indigo-300',
    ringClass: 'border-indigo-300 dark:border-indigo-500/40',
  },
  person: {
    label: 'Person',
    color: '#E11D48',
    darkColor: '#FB7185',
    softBg: 'bg-rose-50',
    darkSoftBg: 'dark:bg-rose-500/15',
    textClass: 'text-rose-700 dark:text-rose-300',
    ringClass: 'border-rose-300 dark:border-rose-500/40',
  },
  project: {
    label: 'Project',
    color: '#0284C7',
    darkColor: '#38BDF8',
    softBg: 'bg-sky-50',
    darkSoftBg: 'dark:bg-sky-500/15',
    textClass: 'text-sky-700 dark:text-sky-300',
    ringClass: 'border-sky-300 dark:border-sky-500/40',
  },
};

export const PARA_FOLDER_META: Record<
  ParaFolder,
  { label: string; description: string }
> = {
  inbox: { label: 'Inbox', description: 'Quick captures waiting to be sorted' },
  projects: { label: 'Projects', description: 'Active efforts with a clear outcome' },
  areas: { label: 'Areas', description: 'Ongoing spheres of focus and responsibility' },
  resources: { label: 'Resources', description: 'Topics, books, and references of interest' },
  archive: { label: 'Archive', description: 'Inactive items kept for future recall' },
};

export const ALL_NOTE_TYPES: NoteType[] = ['idea', 'task', 'source', 'person', 'project'];
export const ALL_PARA_FOLDERS: ParaFolder[] = ['inbox', 'projects', 'areas', 'resources', 'archive'];
