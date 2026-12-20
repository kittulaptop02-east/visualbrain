import {
  BookText,
  Check,
  CheckSquare,
  Flame,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookItem,
  CustomHabit,
  DailyTask,
  GoalItem,
  HabitAccent,
  HabitLogMap,
  Note,
} from '../types';
import {
  formatJournalLongDate,
  getJournalDateKey,
} from '../utils/brainLogic';
import {
  HeatmapSignalFilter,
  aggregateDailyActivity,
  buildDateKeyRange,
  computeConsistencySummary,
  getCustomHabitStreak,
  getHabitWeeklyDoneCount,
  groupDateKeysIntoWeeks,
} from '../utils/consistencyLogic';

interface ConsistencyViewProps {
  notes: Note[];
  dailyTasks: DailyTask[];
  goals: GoalItem[];
  books: BookItem[];
  customHabits: CustomHabit[];
  habitLogs: HabitLogMap;
  onAddHabit: (input: {
    title: string;
    category: string;
    targetPerWeek: number;
    accent: HabitAccent;
    linkedGoalId?: string;
  }) => void;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onOpenTasksForDate: (dateKey: string) => void;
  onOpenJournalForDate: (dateKey: string) => void;
  onOpenGoal: (goalId: string) => void;
}

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-slate-200/75 dark:bg-[#1B2330]',
  1: 'bg-teal-200 dark:bg-teal-900/70',
  2: 'bg-teal-400 dark:bg-teal-700',
  3: 'bg-teal-600 dark:bg-teal-500',
  4: 'bg-teal-800 dark:bg-teal-300',
};

const SIGNAL_OPTIONS: Array<{ id: HeatmapSignalFilter; label: string }> = [
  { id: 'all', label: 'All activity' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'journal', label: 'Journal' },
  { id: 'goals', label: 'Goals' },
  { id: 'reading', label: 'Reading' },
  { id: 'habits', label: 'Habits' },
];

const HABIT_CATEGORIES = ['Health', 'Mindset', 'Work', 'Creativity', 'Reading', 'Spiritual'];
const HABIT_ACCENTS: Array<{ id: HabitAccent; label: string; dotClass: string }> = [
  { id: 'teal', label: 'Teal', dotClass: 'bg-teal-500' },
  { id: 'amber', label: 'Amber', dotClass: 'bg-amber-500' },
  { id: 'indigo', label: 'Indigo', dotClass: 'bg-indigo-500' },
  { id: 'emerald', label: 'Emerald', dotClass: 'bg-emerald-500' },
  { id: 'rose', label: 'Rose', dotClass: 'bg-rose-500' },
];

function getMonthLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short' });
}

function getShortDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function ConsistencyView({
  notes,
  dailyTasks,
  goals,
  books,
  customHabits,
  habitLogs,
  onAddHabit,
  onToggleHabit,
  onDeleteHabit,
  onOpenTasksForDate,
  onOpenJournalForDate,
  onOpenGoal,
}: ConsistencyViewProps) {
  const todayKey = useMemo(() => getJournalDateKey(), []);
  const [rangeDays, setRangeDays] = useState<30 | 90 | 365>(90);
  const [signalFilter, setSignalFilter] = useState<HeatmapSignalFilter>('all');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [hoveredDateKey, setHoveredDateKey] = useState<string | null>(null);
  const heatmapScrollRef = useRef<HTMLDivElement | null>(null);

  // New habit form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState('Health');
  const [draftTarget, setDraftTarget] = useState(5);
  const [draftAccent, setDraftAccent] = useState<HabitAccent>('teal');
  const [draftGoalId, setDraftGoalId] = useState('');

  // Always compute full 365-day map so streaks remain truthful regardless of zoom
  const fullYearKeys = useMemo(() => buildDateKeyRange(todayKey, 365), [todayKey]);
  const visibleKeys = useMemo(
    () => fullYearKeys.slice(fullYearKeys.length - rangeDays),
    [fullYearKeys, rangeDays]
  );

  const activityMap = useMemo(
    () =>
      aggregateDailyActivity({
        notes,
        dailyTasks,
        goals,
        books,
        customHabits,
        habitLogs,
        signalFilter,
        dateKeys: fullYearKeys,
      }),
    [notes, dailyTasks, goals, books, customHabits, habitLogs, signalFilter, fullYearKeys]
  );

  const summary = useMemo(
    () => computeConsistencySummary(activityMap, visibleKeys, todayKey),
    [activityMap, visibleKeys, todayKey]
  );

  const weeks = useMemo(() => groupDateKeysIntoWeeks(visibleKeys), [visibleKeys]);

  // Keep the most recent weeks (today) in view when zooming on narrow viewports
  useEffect(() => {
    const el = heatmapScrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [rangeDays, weeks.length]);

  // Month headers positioned above first week containing a new month, skipping cramped edge labels
  const monthHeaders = useMemo(() => {
    let lastMonth = '';
    let lastLabelIdx = -3;
    return weeks.map((col, idx) => {
      const firstValid = col.find((k): k is string => k !== null);
      if (!firstValid) return '';
      const month = firstValid.slice(0, 7);
      if (month !== lastMonth) {
        lastMonth = month;
        if (idx - lastLabelIdx < 3) return '';
        lastLabelIdx = idx;
        return getMonthLabel(firstValid);
      }
      return '';
    });
  }, [weeks]);

  const activeDay = activityMap.get(selectedDateKey);
  const hoveredDay = hoveredDateKey ? activityMap.get(hoveredDateKey) : null;
  const trailing7Keys = useMemo(() => buildDateKeyRange(todayKey, 7), [todayKey]);

  const handleSubmitHabit = (e: FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    if (!title) return;
    onAddHabit({
      title,
      category: draftCategory,
      targetPerWeek: draftTarget,
      accent: draftAccent,
      linkedGoalId: draftGoalId || undefined,
    });
    setDraftTitle('');
    setDraftGoalId('');
    setShowAddForm(false);
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto space-y-6 pb-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-[#222A36]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Consistency
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {summary.currentStreak}-day streak · {summary.consistency30dPct}% active over the last 30 days · Auto-synced from Tasks, Journal, Goals &amp; Reading
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New habit
          </button>
        </header>

        {/* Compact KPI Strip */}
        <section
          aria-label="Consistency metrics"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div className="rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] px-4 py-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Current streak</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {summary.currentStreak}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {summary.currentStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] px-4 py-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Longest streak</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {summary.longestStreak}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {summary.longestStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] px-4 py-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">Last 30 days</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                {summary.consistency30dPct}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">active</span>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] px-4 py-3.5">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Active days ({rangeDays}d)
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {summary.totalActiveDays}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                / {rangeDays}
              </span>
            </div>
          </div>
        </section>

        {/* Heatmap Panel */}
        <section
          aria-label="Activity heatmap"
          className="rounded-2xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-4"
        >
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#1A212C] rounded-lg max-w-full">
              {SIGNAL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSignalFilter(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    signalFilter === opt.id
                      ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#1A212C] rounded-lg shrink-0">
              {([30, 90, 365] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeDays(days)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums font-medium rounded-md transition-colors ${
                    rangeDays === days
                      ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          {/* Heatmap Grid */}
          <div ref={heatmapScrollRef} className="overflow-x-auto pb-1">
            <div className="inline-flex flex-col gap-1 min-w-fit pr-4">
              {/* Month labels row */}
              <div className="flex items-center pl-8 gap-[3px]">
                {weeks.map((_, idx) => (
                  <div
                    key={idx}
                    className="w-[13px] text-[10px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap overflow-visible"
                  >
                    {monthHeaders[idx]}
                  </div>
                ))}
              </div>

              <div className="flex gap-1.5">
                {/* Day-of-week column */}
                <div className="flex flex-col justify-between text-[10px] text-slate-400 dark:text-slate-500 pr-1 py-[2px] w-6 shrink-0">
                  <span className="h-[13px] leading-[13px]">&nbsp;</span>
                  <span className="h-[13px] leading-[13px]">Mon</span>
                  <span className="h-[13px] leading-[13px]">&nbsp;</span>
                  <span className="h-[13px] leading-[13px]">Wed</span>
                  <span className="h-[13px] leading-[13px]">&nbsp;</span>
                  <span className="h-[13px] leading-[13px]">Fri</span>
                  <span className="h-[13px] leading-[13px]">&nbsp;</span>
                </div>

                {/* Columns */}
                <div className="flex gap-[3px]">
                  {weeks.map((weekCol, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-[3px]">
                      {weekCol.map((dateKey, dIdx) => {
                        if (!dateKey) {
                          return <div key={dIdx} className="w-[13px] h-[13px]" aria-hidden="true" />;
                        }
                        const info = activityMap.get(dateKey);
                        const intensity = info?.intensity ?? 0;
                        const isSelected = selectedDateKey === dateKey;
                        const isToday = dateKey === todayKey;
                        return (
                          <button
                            key={dateKey}
                            type="button"
                            onClick={() => setSelectedDateKey(dateKey)}
                            onMouseEnter={() => setHoveredDateKey(dateKey)}
                            onMouseLeave={() => setHoveredDateKey(null)}
                            onFocus={() => setHoveredDateKey(dateKey)}
                            aria-label={`${formatJournalLongDate(dateKey)}: score ${info?.totalScore ?? 0}`}
                            title={`${dateKey}: ${info?.totalScore ?? 0} activity points`}
                            className={`w-[13px] h-[13px] rounded-[3px] transition-transform focus:outline-none ${INTENSITY_CLASSES[intensity]} ${
                              isSelected
                                ? 'ring-2 ring-teal-700 dark:ring-teal-300 ring-offset-1 ring-offset-white dark:ring-offset-[#121720] scale-110'
                                : isToday
                                ? 'ring-1 ring-slate-500 dark:ring-slate-300'
                                : 'hover:scale-110'
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Hover preview & Intensity legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
            <div className="min-h-[1rem] tabular-nums">
              {hoveredDay ? (
                <span>
                  <strong className="font-medium text-slate-800 dark:text-slate-200">
                    {formatJournalLongDate(hoveredDay.dateKey)}
                  </strong>
                  {' · '}
                  {hoveredDay.tasksCompleted}{' '}
                  {hoveredDay.tasksCompleted === 1 ? 'task' : 'tasks'},{' '}
                  {hoveredDay.habitsCompleted.length}{' '}
                  {hoveredDay.habitsCompleted.length === 1 ? 'habit' : 'habits'}
                  {hoveredDay.journalWritten ? ', journal written' : ''}
                  {hoveredDay.goalUpdates > 0
                    ? `, ${hoveredDay.goalUpdates} goal ${hoveredDay.goalUpdates === 1 ? 'update' : 'updates'}`
                    : ''}
                  {hoveredDay.readingUpdates > 0
                    ? `, ${hoveredDay.readingUpdates} reading ${hoveredDay.readingUpdates === 1 ? 'note' : 'notes'}`
                    : ''}
                </span>
              ) : (
                <span>Click any day square to inspect activity or jump straight to that day’s notes.</span>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] shrink-0">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className={`w-[11px] h-[11px] rounded-[2px] ${INTENSITY_CLASSES[lvl]}`}
                  aria-hidden="true"
                />
              ))}
              <span>More</span>
            </div>
          </div>

          {/* Selected Day Inspector */}
          {activeDay && (
            <div className="pt-4 border-t border-slate-100 dark:border-[#1E2632] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-teal-700 dark:text-teal-300">
                    Selected day{selectedDateKey === todayKey ? ' · Today' : ''}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {selectedDateKey}
                  </span>
                </div>
                <div className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {formatJournalLongDate(selectedDateKey)}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums flex flex-wrap gap-x-3 gap-y-1">
                  <span>
                    {activeDay.tasksCompleted}{' '}
                    {activeDay.tasksCompleted === 1 ? 'task' : 'tasks'} completed
                  </span>
                  <span>·</span>
                  <span>
                    {activeDay.habitsCompleted.length}{' '}
                    {activeDay.habitsCompleted.length === 1 ? 'habit' : 'habits'} checked
                  </span>
                  <span>·</span>
                  <span>{activeDay.journalWritten ? 'Journal written' : 'No journal entry'}</span>
                  {activeDay.goalUpdates > 0 && (
                    <>
                      <span>·</span>
                      <span>{activeDay.goalUpdates} goal {activeDay.goalUpdates === 1 ? 'update' : 'updates'}</span>
                    </>
                  )}
                  {activeDay.readingUpdates > 0 && (
                    <>
                      <span>·</span>
                      <span>{activeDay.readingUpdates} reading {activeDay.readingUpdates === 1 ? 'update' : 'updates'}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenTasksForDate(selectedDateKey)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#161C26] hover:bg-slate-50 dark:hover:bg-[#1D2532] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  Open Tasks
                </button>
                <button
                  type="button"
                  onClick={() => onOpenJournalForDate(selectedDateKey)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#161C26] hover:bg-slate-50 dark:hover:bg-[#1D2532] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  <BookText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Open Journal
                </button>
              </div>
            </div>
          )}
        </section>

        {/* New Custom Habit Form */}
        {showAddForm && (
          <form
            onSubmit={handleSubmitHabit}
            className="rounded-xl bg-white dark:bg-[#121720] border border-slate-200 dark:border-[#263040] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Habit title (e.g. Read 20 pages)"
                aria-label="New habit title"
                className="sm:col-span-2 rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <select
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value)}
                aria-label="Habit category"
                className="rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {HABIT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <label className="inline-flex items-center gap-1.5">
                  <span>Target</span>
                  <select
                    value={draftTarget}
                    onChange={(e) => setDraftTarget(Number(e.target.value))}
                    aria-label="Weekly target days"
                    className="rounded-md bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-2 py-1 font-mono tabular-nums"
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>
                        {n}x / week
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5">
                  <span>Goal</span>
                  <select
                    value={draftGoalId}
                    onChange={(e) => setDraftGoalId(e.target.value)}
                    aria-label="Linked goal"
                    className="rounded-md bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-2 py-1 max-w-[180px]"
                  >
                    <option value="">None</option>
                    {goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center gap-1.5" role="group" aria-label="Habit accent color">
                  {HABIT_ACCENTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setDraftAccent(a.id)}
                      aria-label={a.label}
                      aria-pressed={draftAccent === a.id}
                      className={`w-5 h-5 rounded-full ${a.dotClass} transition-transform ${
                        draftAccent === a.id
                          ? 'ring-2 ring-offset-2 ring-slate-700 dark:ring-slate-200 dark:ring-offset-[#121720] scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 whitespace-nowrap"
                >
                  Save habit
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

        {/* Custom Habits Check-in Table */}
        <section aria-label="Daily habits tracker" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Daily habits ({getShortDayLabel(selectedDateKey)})
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Last 7 days shown alongside each habit
            </span>
          </div>

          {customHabits.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#2A3342] py-10 px-6 text-center space-y-2.5">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No standalone habits yet. Your Daily Tasks, Journal, Goals, and Reading already populate the heatmap automatically.
              </p>
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add a simple habit
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-[#222A36] rounded-2xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] overflow-hidden">
              {customHabits.map((habit) => {
                const doneOnSelected = (habitLogs[selectedDateKey] ?? []).includes(habit.id);
                const streak = getCustomHabitStreak(habitLogs, habit.id, todayKey);
                const weekDone = getHabitWeeklyDoneCount(habitLogs, habit.id, todayKey);
                const linkedGoal = habit.linkedGoalId
                  ? goals.find((g) => g.id === habit.linkedGoalId)
                  : undefined;

                return (
                  <div
                    key={habit.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50/70 dark:hover:bg-[#161C26]/70 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleHabit(habit.id, selectedDateKey)}
                        aria-label={
                          doneOnSelected
                            ? `Unmark ${habit.title} for ${selectedDateKey}`
                            : `Complete ${habit.title} for ${selectedDateKey}`
                        }
                        aria-pressed={doneOnSelected}
                        className={`mt-0.5 sm:mt-0 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          doneOnSelected
                            ? 'bg-teal-600 border-teal-600 text-white dark:bg-teal-500 dark:border-teal-500 dark:text-slate-950'
                            : 'border-slate-300 dark:border-slate-600 hover:border-teal-500 bg-white dark:bg-[#171E27]'
                        }`}
                      >
                        {doneOnSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {habit.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{habit.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {weekDone}/{habit.targetPerWeek} this week
                          </span>
                          {streak > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-medium tabular-nums">
                                <Flame className="w-3 h-3" aria-hidden="true" />
                                {streak}d streak
                              </span>
                            </>
                          )}
                          {linkedGoal && (
                            <>
                              <span aria-hidden="true">·</span>
                              <button
                                type="button"
                                onClick={() => onOpenGoal(linkedGoal.id)}
                                className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 hover:underline truncate max-w-[190px]"
                              >
                                <Target className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{linkedGoal.title}</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pl-8 sm:pl-0 shrink-0">
                      {/* 7-day quick toggle strip */}
                      <div className="flex items-center gap-1" role="group" aria-label={`Last 7 days for ${habit.title}`}>
                        {trailing7Keys.map((dk) => {
                          const checked = (habitLogs[dk] ?? []).includes(habit.id);
                          return (
                            <button
                              key={dk}
                              type="button"
                              onClick={() => onToggleHabit(habit.id, dk)}
                              title={`${getShortDayLabel(dk)}: ${checked ? 'Done' : 'Not logged'}`}
                              aria-label={`${habit.title} on ${dk}: ${checked ? 'completed' : 'incomplete'}`}
                              className={`w-4 h-4 rounded-[3px] border transition-colors ${
                                checked
                                  ? 'bg-teal-600 border-teal-600 dark:bg-teal-400 dark:border-teal-400'
                                  : 'bg-slate-100 border-slate-200 dark:bg-[#1A212C] dark:border-[#2A3342] hover:border-teal-400'
                              }`}
                            />
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteHabit(habit.id)}
                        aria-label={`Delete habit ${habit.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
