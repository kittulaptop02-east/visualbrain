import { DailyTask, TaskPriority, TaskTimeBlock } from '../types';
import { getJournalDateKey, shiftJournalDateKey } from './brainLogic';

export const TASK_AREAS = [
  'Work',
  'Side Business',
  'Learning',
  'Health',
  'Spiritual',
  'Reading',
  'Personal',
] as const;

export const TASK_PRIORITY_ORDER: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export const TASK_TIME_BLOCK_ORDER: Record<TaskTimeBlock, number> = {
  morning: 0,
  afternoon: 1,
  evening: 2,
  anytime: 3,
};

export const TASK_TIME_BLOCK_LABELS: Record<TaskTimeBlock, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  anytime: 'Anytime',
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export function generateTaskId(): string {
  return `dt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface CreateDailyTaskInput {
  title: string;
  dateKey?: string;
  priority?: TaskPriority;
  timeBlock?: TaskTimeBlock;
  area?: string;
  estimateMinutes?: number;
  pinned?: boolean;
  repeatDaily?: boolean;
  notes?: string;
}

export function createDailyTask(input: CreateDailyTaskInput): DailyTask {
  const id = generateTaskId();
  const now = new Date().toISOString();
  const repeatDaily = Boolean(input.repeatDaily);
  const estimate =
    typeof input.estimateMinutes === 'number' && input.estimateMinutes > 0
      ? Math.round(input.estimateMinutes)
      : undefined;

  return {
    id,
    title: input.title.trim() || 'Untitled task',
    notes: input.notes?.trim() || undefined,
    dateKey: input.dateKey || getJournalDateKey(),
    completed: false,
    priority: input.priority ?? 'medium',
    timeBlock: input.timeBlock ?? 'anytime',
    area: input.area?.trim() || 'Work',
    estimateMinutes: estimate,
    pinned: Boolean(input.pinned),
    repeatDaily,
    routineKey: repeatDaily ? `rt-${id}` : undefined,
    createdAt: now,
  };
}

/**
 * Ensures any recurring daily tasks exist on `targetDateKey` without duplicating.
 * Returns only the newly generated task instances to append.
 */
export function generateMissingRoutineTasks(
  tasks: DailyTask[],
  targetDateKey: string
): DailyTask[] {
  const existingKeysOnDate = new Set<string>();
  const templatesByKey = new Map<string, DailyTask>();

  for (const task of tasks) {
    const key = task.routineKey || (task.repeatDaily ? `title:${task.title.trim().toLowerCase()}` : '');
    if (!key) continue;

    if (task.dateKey === targetDateKey) {
      existingKeysOnDate.add(key);
    }

    if (task.repeatDaily) {
      const prev = templatesByKey.get(key);
      // Prefer the most recent instance on or before targetDateKey as template
      if (
        task.dateKey <= targetDateKey &&
        (!prev || task.dateKey > prev.dateKey)
      ) {
        templatesByKey.set(key, task);
      }
    }
  }

  const now = new Date().toISOString();
  const generated: DailyTask[] = [];
  for (const [key, template] of templatesByKey.entries()) {
    if (existingKeysOnDate.has(key)) continue;
    // Never generate backwards before a routine was first created on a later date
    if (template.dateKey > targetDateKey) continue;

    generated.push({
      id: `${generateTaskId()}-${generated.length}`,
      title: template.title,
      notes: template.notes,
      dateKey: targetDateKey,
      completed: false,
      priority: template.priority,
      timeBlock: template.timeBlock,
      area: template.area,
      estimateMinutes: template.estimateMinutes,
      pinned: false,
      repeatDaily: true,
      routineKey: template.routineKey || key,
      createdAt: now,
      isSample: template.isSample,
    });
  }

  return generated;
}

/**
 * Returns incomplete non-recurring tasks from the previous day that aren't already on `targetDateKey`.
 */
export function getRolloverCandidates(
  tasks: DailyTask[],
  targetDateKey: string
): DailyTask[] {
  const yesterdayKey = shiftJournalDateKey(targetDateKey, -1);
  const existingTitlesToday = new Set(
    tasks
      .filter((t) => t.dateKey === targetDateKey)
      .map((t) => t.title.trim().toLowerCase())
  );

  return tasks.filter(
    (t) =>
      t.dateKey === yesterdayKey &&
      !t.completed &&
      !t.repeatDaily &&
      !existingTitlesToday.has(t.title.trim().toLowerCase())
  );
}

/**
 * Computes the consecutive-day completion streak for a recurring routine ending at `asOfDateKey`.
 * If today is not yet completed, counts consecutive days ending yesterday so streaks stay encouraging.
 */
export function getRoutineStreak(
  tasks: DailyTask[],
  routineKey: string | undefined,
  asOfDateKey: string
): number {
  if (!routineKey) return 0;
  const completedDates = new Set(
    tasks
      .filter((t) => t.routineKey === routineKey && t.completed)
      .map((t) => t.dateKey)
  );
  if (completedDates.size === 0) return 0;

  let cursor = completedDates.has(asOfDateKey)
    ? asOfDateKey
    : shiftJournalDateKey(asOfDateKey, -1);
  let streak = 0;

  while (completedDates.has(cursor)) {
    streak += 1;
    cursor = shiftJournalDateKey(cursor, -1);
  }
  return streak;
}

/**
 * Sorts tasks cleanly: incomplete first, pinned MITs first, then priority, then time block, then createdAt.
 */
export function sortDailyTasks(tasks: DailyTask[]): DailyTask[] {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    const priDiff = TASK_PRIORITY_ORDER[a.priority] - TASK_PRIORITY_ORDER[b.priority];
    if (priDiff !== 0) return priDiff;
    const blockDiff = TASK_TIME_BLOCK_ORDER[a.timeBlock] - TASK_TIME_BLOCK_ORDER[b.timeBlock];
    if (blockDiff !== 0) return blockDiff;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export interface DailyTaskStats {
  total: number;
  completed: number;
  remaining: number;
  percent: number;
  plannedMinutes: number;
  remainingMinutes: number;
  pinnedCount: number;
}

export function computeDailyTaskStats(tasksForDay: DailyTask[]): DailyTaskStats {
  const total = tasksForDay.length;
  let completed = 0;
  let plannedMinutes = 0;
  let remainingMinutes = 0;
  let pinnedCount = 0;

  for (const task of tasksForDay) {
    const mins = task.estimateMinutes ?? 0;
    plannedMinutes += mins;
    if (task.completed) {
      completed += 1;
    } else {
      remainingMinutes += mins;
    }
    if (task.pinned) {
      pinnedCount += 1;
    }
  }

  const remaining = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    completed,
    remaining,
    percent,
    plannedMinutes,
    remainingMinutes,
    pinnedCount,
  };
}

export function formatMinutesLabel(minutes: number): string {
  if (minutes <= 0) return '0m';
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function formatTimerClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Formats today's tasks into a clean markdown checklist string suitable for Daily Journal.
 */
export function formatTasksForJournalMarkdown(tasks: DailyTask[]): string {
  if (tasks.length === 0) return '';
  return sortDailyTasks(tasks)
    .map((t) => `- [${t.completed ? 'x' : ' '}] ${t.title}`)
    .join('\n');
}
