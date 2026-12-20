import {
  BookItem,
  CustomHabit,
  DailyTask,
  GoalItem,
  HabitLogMap,
  Note,
  ViewMode,
} from '../types';
import {
  aggregateDailyActivity,
  buildDateKeyRange,
  computeConsistencySummary,
} from './consistencyLogic';
import { sortDailyTasks } from './dailyTasksLogic';
import { computeGoalProgress } from './goalsLogic';

const NOTE_DETAILS_VIEWS: ReadonlySet<ViewMode> = new Set([
  'graph',
  'canvas',
  'list',
  'editor',
  'journal',
]);

export function viewSupportsNoteDetails(viewMode: ViewMode): boolean {
  return NOTE_DETAILS_VIEWS.has(viewMode);
}

export function getTimeOfDayGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getTodayPriorityTasks(
  tasks: DailyTask[],
  todayKey: string,
  limit = 6
): { items: DailyTask[]; doneCount: number; totalCount: number; remainingCount: number } {
  const todayTasks = sortDailyTasks(tasks.filter((t) => t.dateKey === todayKey));
  const doneCount = todayTasks.filter((t) => t.completed).length;
  const totalCount = todayTasks.length;
  const incomplete = todayTasks.filter((t) => !t.completed);
  const completed = todayTasks.filter((t) => t.completed);
  const ordered = [...incomplete, ...completed];
  const items = ordered.slice(0, limit);
  return {
    items,
    doneCount,
    totalCount,
    remainingCount: Math.max(0, totalCount - items.length),
  };
}

export interface TodayHubSnapshot {
  tasksDone: number;
  tasksTotal: number;
  habitsDone: number;
  habitsTotal: number;
  currentStreak: number;
  activeGoalsCount: number;
  avgGoalProgress: number;
  journalWritten: boolean;
}

export function computeTodayHubSnapshot(input: {
  notes: Note[];
  dailyTasks: DailyTask[];
  goals: GoalItem[];
  books: BookItem[];
  customHabits: CustomHabit[];
  habitLogs: HabitLogMap;
  todayKey: string;
}): TodayHubSnapshot {
  const { notes, dailyTasks, goals, books, customHabits, habitLogs, todayKey } = input;

  const todayTasks = dailyTasks.filter((t) => t.dateKey === todayKey);
  const tasksDone = todayTasks.filter((t) => t.completed).length;
  const tasksTotal = todayTasks.length;

  const loggedToday = new Set(habitLogs[todayKey] ?? []);
  const habitsDone = customHabits.filter((h) => loggedToday.has(h.id)).length;
  const habitsTotal = customHabits.length;

  const dateKeys = buildDateKeyRange(todayKey, 90);
  const activityMap = aggregateDailyActivity({
    notes,
    dailyTasks,
    goals,
    books,
    customHabits,
    habitLogs,
    signalFilter: 'all',
    dateKeys,
  });
  const summary = computeConsistencySummary(activityMap, dateKeys, todayKey);
  const todayActivity = activityMap.get(todayKey);

  const activeGoals = goals.filter((g) => g.status === 'active');
  const pool = activeGoals.length > 0 ? activeGoals : goals;
  const avgGoalProgress =
    pool.length > 0
      ? Math.round(pool.reduce((sum, g) => sum + computeGoalProgress(g), 0) / pool.length)
      : 0;

  return {
    tasksDone,
    tasksTotal,
    habitsDone,
    habitsTotal,
    currentStreak: summary.currentStreak,
    activeGoalsCount: activeGoals.length,
    avgGoalProgress,
    journalWritten: Boolean(todayActivity?.journalWritten),
  };
}
