import {
  BookItem,
  DailyTask,
  GoalItem,
  HabitAccent,
  HabitLogMap,
  Note,
  CustomHabit,
} from '../types';
import {
  getJournalDateKey,
  getJournalEntryDates,
  shiftJournalDateKey,
} from './brainLogic';

export type HeatmapSignalFilter = 'all' | 'tasks' | 'journal' | 'goals' | 'reading' | 'habits';

export interface DailyActivityBreakdown {
  dateKey: string;
  tasksCompleted: number;
  routineCompleted: number;
  journalWritten: boolean;
  goalUpdates: number;
  readingUpdates: number;
  habitsCompleted: string[];
  totalScore: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export interface ConsistencySummary {
  totalActiveDays: number;
  currentStreak: number;
  longestStreak: number;
  consistency30dPct: number;
  totalPointsInRange: number;
}

function isoToLocalDateKey(iso?: string): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return getJournalDateKey(parsed);
}

/**
 * Generates an ascending list of YYYY-MM-DD keys ending at endDateKey (inclusive).
 */
export function buildDateKeyRange(endDateKey: string, numDays: number): string[] {
  const count = Math.max(1, Math.floor(numDays));
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    keys.push(shiftJournalDateKey(endDateKey, -i));
  }
  return keys;
}

/**
 * Computes activity intensity (0..4) for a weighted score.
 */
export function scoreToIntensity(score: number): 0 | 1 | 2 | 3 | 4 {
  if (score <= 0) return 0;
  if (score === 1) return 1;
  if (score <= 3) return 2;
  if (score <= 5) return 3;
  return 4;
}

/**
 * Aggregates live activity signals across Daily Tasks, Daily Journal, Goals,
 * Reading Shelf updates, and standalone Custom Habits into a dateKey lookup map.
 */
export function aggregateDailyActivity(params: {
  notes: Note[];
  dailyTasks: DailyTask[];
  goals: GoalItem[];
  books: BookItem[];
  customHabits: CustomHabit[];
  habitLogs: HabitLogMap;
  signalFilter?: HeatmapSignalFilter;
  dateKeys: string[];
}): Map<string, DailyActivityBreakdown> {
  const {
    notes,
    dailyTasks,
    goals,
    books,
    customHabits,
    habitLogs,
    signalFilter = 'all',
    dateKeys,
  } = params;

  const validHabitIds = new Set(customHabits.map((h) => h.id));
  const journalDates = new Set(getJournalEntryDates(notes));

  const tasksByDate = new Map<string, { totalDone: number; routineDone: number }>();
  for (const t of dailyTasks) {
    if (!t.completed) continue;
    const prev = tasksByDate.get(t.dateKey) ?? { totalDone: 0, routineDone: 0 };
    prev.totalDone += 1;
    if (t.repeatDaily) prev.routineDone += 1;
    tasksByDate.set(t.dateKey, prev);
  }

  const goalsByDate = new Map<string, number>();
  for (const g of goals) {
    const key = isoToLocalDateKey(g.updatedAt);
    if (!key) continue;
    goalsByDate.set(key, (goalsByDate.get(key) ?? 0) + 1);
  }

  const booksByDate = new Map<string, number>();
  for (const b of books) {
    if (b.status === 'reading' || b.status === 'finished') {
      // Count books linked to notes by the note's updated date when available
      if (b.linkedNoteId) {
        const linked = notes.find((n) => n.id === b.linkedNoteId);
        const key = isoToLocalDateKey(linked?.updatedAt);
        if (key) {
          booksByDate.set(key, (booksByDate.get(key) ?? 0) + 1);
        }
      }
    }
  }
  // Also count reading-tagged notes touched on a given day as reading activity
  for (const n of notes) {
    if (n.tags.includes('reading') || n.tags.includes('bhagavad-gita')) {
      const key = isoToLocalDateKey(n.updatedAt);
      if (key) {
        booksByDate.set(key, (booksByDate.get(key) ?? 0) + 1);
      }
    }
  }

  const map = new Map<string, DailyActivityBreakdown>();

  for (const dateKey of dateKeys) {
    const tStats = tasksByDate.get(dateKey) ?? { totalDone: 0, routineDone: 0 };
    const journalWritten = journalDates.has(dateKey);
    const goalUpdates = goalsByDate.get(dateKey) ?? 0;
    const readingUpdates = booksByDate.get(dateKey) ?? 0;
    const habitsCompleted = (habitLogs[dateKey] ?? []).filter((id) => validHabitIds.has(id));

    let totalScore = 0;
    if (signalFilter === 'all' || signalFilter === 'tasks') {
      totalScore += tStats.totalDone;
    }
    if (signalFilter === 'all' || signalFilter === 'journal') {
      totalScore += journalWritten ? 2 : 0;
    }
    if (signalFilter === 'all' || signalFilter === 'goals') {
      totalScore += goalUpdates * 2;
    }
    if (signalFilter === 'all' || signalFilter === 'reading') {
      totalScore += Math.min(readingUpdates, 3);
    }
    if (signalFilter === 'all' || signalFilter === 'habits') {
      totalScore += habitsCompleted.length;
    }

    map.set(dateKey, {
      dateKey,
      tasksCompleted: tStats.totalDone,
      routineCompleted: tStats.routineDone,
      journalWritten,
      goalUpdates,
      readingUpdates,
      habitsCompleted,
      totalScore,
      intensity: scoreToIntensity(totalScore),
    });
  }

  return map;
}

/**
 * Computes overall streaks and 30-day consistency percentage from an ordered list of date keys.
 */
export function computeConsistencySummary(
  activityMap: Map<string, DailyActivityBreakdown>,
  orderedDateKeys: string[],
  todayKey: string
): ConsistencySummary {
  let totalActiveDays = 0;
  let longestStreak = 0;
  let running = 0;
  let totalPointsInRange = 0;

  for (const key of orderedDateKeys) {
    const entry = activityMap.get(key);
    const active = Boolean(entry && entry.totalScore > 0);
    if (entry) totalPointsInRange += entry.totalScore;
    if (active) {
      totalActiveDays += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  // Current streak: count backwards from today (or yesterday if today isn't logged yet)
  let currentStreak = 0;
  const todayEntry = activityMap.get(todayKey);
  let cursor =
    todayEntry && todayEntry.totalScore > 0
      ? todayKey
      : shiftJournalDateKey(todayKey, -1);

  for (let i = 0; i < 400; i++) {
    const entry = activityMap.get(cursor);
    if (entry && entry.totalScore > 0) {
      currentStreak += 1;
      cursor = shiftJournalDateKey(cursor, -1);
    } else {
      break;
    }
  }

  const last30Keys = buildDateKeyRange(todayKey, 30);
  let activeIn30 = 0;
  for (const key of last30Keys) {
    const entry = activityMap.get(key);
    if (entry && entry.totalScore > 0) activeIn30 += 1;
  }
  const consistency30dPct = Math.round((activeIn30 / 30) * 100);

  return {
    totalActiveDays,
    currentStreak,
    longestStreak,
    consistency30dPct,
    totalPointsInRange,
  };
}

/**
 * Computes consecutive-day streak for a single custom habit up to asOfDateKey.
 */
export function getCustomHabitStreak(
  habitLogs: HabitLogMap,
  habitId: string,
  asOfDateKey: string
): number {
  const isDone = (key: string) => (habitLogs[key] ?? []).includes(habitId);
  let cursor = isDone(asOfDateKey) ? asOfDateKey : shiftJournalDateKey(asOfDateKey, -1);
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    if (isDone(cursor)) {
      streak += 1;
      cursor = shiftJournalDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Returns completions logged for a habit in the trailing 7 days ending at asOfDateKey.
 */
export function getHabitWeeklyDoneCount(
  habitLogs: HabitLogMap,
  habitId: string,
  asOfDateKey: string
): number {
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const key = shiftJournalDateKey(asOfDateKey, -i);
    if ((habitLogs[key] ?? []).includes(habitId)) count += 1;
  }
  return count;
}

/**
 * Pure toggle helper returning a new HabitLogMap with habitId toggled on dateKey.
 */
export function toggleHabitLogEntry(
  habitLogs: HabitLogMap,
  habitId: string,
  dateKey: string
): HabitLogMap {
  const existing = habitLogs[dateKey] ?? [];
  const exists = existing.includes(habitId);
  const nextIds = exists
    ? existing.filter((id) => id !== habitId)
    : [...existing, habitId];
  if (nextIds.length === 0) {
    const copy = { ...habitLogs };
    delete copy[dateKey];
    return copy;
  }
  return { ...habitLogs, [dateKey]: nextIds };
}

/**
 * Pads date keys into Sunday-anchored week columns suitable for a GitHub-style grid.
 */
export function groupDateKeysIntoWeeks(
  orderedDateKeys: string[]
): Array<Array<string | null>> {
  if (orderedDateKeys.length === 0) return [];
  const first = orderedDateKeys[0];
  const [y, m, d] = first.split('-').map(Number);
  const startDow = new Date(y, (m || 1) - 1, d || 1).getDay(); // 0=Sun..6=Sat

  const padded: Array<string | null> = [
    ...Array.from({ length: startDow }, () => null),
    ...orderedDateKeys,
  ];
  const weeks: Array<Array<string | null>> = [];
  for (let i = 0; i < padded.length; i += 7) {
    const slice = padded.slice(i, i + 7);
    while (slice.length < 7) slice.push(null);
    weeks.push(slice);
  }
  return weeks;
}

export function createCustomHabit(input: {
  title: string;
  category: string;
  targetPerWeek: number;
  accent?: HabitAccent;
  linkedGoalId?: string;
}): CustomHabit {
  return {
    id: `hab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    category: input.category.trim() || 'Personal',
    targetPerWeek: Math.min(7, Math.max(1, Math.round(input.targetPerWeek || 5))),
    accent: input.accent ?? 'teal',
    linkedGoalId: input.linkedGoalId || undefined,
    createdAt: new Date().toISOString(),
  };
}
