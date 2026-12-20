import {
  ArrowRight,
  BookmarkPlus,
  BookText,
  Brain,
  Check,
  CheckSquare,
  Flame,
  Link2,
  Plus,
  RefreshCw,
  Shuffle,
  Sparkles,
  Target,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  BookItem,
  CustomHabit,
  DailyTask,
  GitaVerse,
  GoalItem,
  HabitLogMap,
  MentalModelCard,
  Note,
  PARA_FOLDER_META,
  TaskPriority,
  TaskTimeBlock,
  ViewMode,
} from '../types';
import {
  formatJournalLongDate,
  formatShortDate,
  getJournalDateKey,
  getOrphanNotes,
  getResurfacedNotes,
} from '../utils/brainLogic';
import { getCustomHabitStreak } from '../utils/consistencyLogic';
import { computeGoalProgress } from '../utils/goalsLogic';
import {
  computeTodayHubSnapshot,
  getTimeOfDayGreeting,
  getTodayPriorityTasks,
} from '../utils/todayHubLogic';
import { pickDailyDrawCard } from '../utils/visionAndWisdomLogic';
import { NoteTypeLabel } from './NoteTypeIcon';

interface TodayViewProps {
  notes: Note[];
  dailyTasks: DailyTask[];
  customHabits: CustomHabit[];
  habitLogs: HabitLogMap;
  goals: GoalItem[];
  books: BookItem[];
  mentalModels: MentalModelCard[];
  gitaVerse: GitaVerse | null;
  gitaLoading: boolean;
  onOpenNote: (id: string) => void;
  onNavigate: (view: ViewMode) => void;
  onOpenGoal: (goalId: string) => void;
  onAddDailyTask: (input: {
    title: string;
    dateKey: string;
    priority: TaskPriority;
    timeBlock: TaskTimeBlock;
    area: string;
    repeatDaily?: boolean;
  }) => void;
  onToggleDailyTask: (taskId: string, completed: boolean) => void;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onOpenGitaModal: () => void;
  onAnotherGitaVerse: () => void;
  onSaveGitaToDeck: () => void;
  onSendWisdomToJournal: (card: MentalModelCard) => void;
  onMarkWisdomReviewed: (cardId: string) => void;
}

const PRIORITY_DOT: Record<TaskPriority, string> = {
  high: 'bg-rose-500',
  medium: 'bg-amber-500',
  low: 'bg-slate-400',
};

const MODEL_KIND_LABELS: Record<MentalModelCard['kind'], string> = {
  'mental-model': 'Mental Model',
  principle: 'Principle',
  quote: 'Quote',
  verse: 'Verse',
};

export function TodayView({
  notes,
  dailyTasks,
  customHabits,
  habitLogs,
  goals,
  books,
  mentalModels,
  gitaVerse,
  gitaLoading,
  onOpenNote,
  onNavigate,
  onOpenGoal,
  onAddDailyTask,
  onToggleDailyTask,
  onToggleHabit,
  onOpenGitaModal,
  onAnotherGitaVerse,
  onSaveGitaToDeck,
  onSendWisdomToJournal,
  onMarkWisdomReviewed,
}: TodayViewProps) {
  const todayKey = useMemo(() => getJournalDateKey(), []);
  const greeting = useMemo(() => getTimeOfDayGreeting(new Date().getHours()), []);
  const [resurfaceSeed, setResurfaceSeed] = useState(1);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [drawExcludeId, setDrawExcludeId] = useState<string | undefined>(undefined);
  const [drawKey, setDrawKey] = useState(0);

  const snapshot = useMemo(
    () =>
      computeTodayHubSnapshot({
        notes,
        dailyTasks,
        goals,
        books,
        customHabits,
        habitLogs,
        todayKey,
      }),
    [notes, dailyTasks, goals, books, customHabits, habitLogs, todayKey]
  );

  const todayTasks = useMemo(
    () => getTodayPriorityTasks(dailyTasks, todayKey, 6),
    [dailyTasks, todayKey]
  );

  const activeGoals = useMemo(
    () => goals.filter((g) => g.status === 'active').slice(0, 3),
    [goals]
  );

  const dailyCard = useMemo(() => {
    void drawKey;
    return pickDailyDrawCard(mentalModels, drawExcludeId);
  }, [mentalModels, drawExcludeId, drawKey]);

  const resurfaced = useMemo(
    () => getResurfacedNotes(notes, 3, resurfaceSeed),
    [notes, resurfaceSeed]
  );
  const orphans = useMemo(() => getOrphanNotes(notes), [notes]);
  const loggedHabitsToday = useMemo(() => new Set(habitLogs[todayKey] ?? []), [habitLogs, todayKey]);

  const handleQuickAddTask = (e: FormEvent) => {
    e.preventDefault();
    const title = quickTaskTitle.trim();
    if (!title) return;
    onAddDailyTask({
      title,
      dateKey: todayKey,
      priority: 'medium',
      timeBlock: 'morning',
      area: 'Focus',
      repeatDaily: false,
    });
    setQuickTaskTitle('');
  };

  const handleDrawAnother = () => {
    setDrawExcludeId(dailyCard?.id);
    setDrawKey((k) => k + 1);
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-6xl w-full mx-auto space-y-6 pb-8">
        {/* Greeting Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200/70 dark:border-[#222A36]">
          <div>
            <div className="text-xs font-medium text-teal-700 dark:text-teal-300">
              {formatJournalLongDate(todayKey)}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {greeting}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Your calm daily starting point across tasks, habits, wisdom, and notes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] hover:bg-slate-50 dark:hover:bg-[#1A212C] text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <CheckSquare className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              All Tasks
            </button>
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <BookText className="w-3.5 h-3.5" />
              {snapshot.journalWritten ? 'Continue Journal' : 'Open Daily Journal'}
            </button>
          </div>
        </header>

        {/* Compact Progress Strip */}
        <section aria-label="Today progress summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="text-left rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] hover:border-teal-500/40 px-4 py-3.5 transition-colors"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Tasks today</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.tasksDone}
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                / {snapshot.tasksTotal}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('consistency')}
            className="text-left rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] hover:border-teal-500/40 px-4 py-3.5 transition-colors"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Habits checked</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.habitsDone}
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                / {snapshot.habitsTotal}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('consistency')}
            className="text-left rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] hover:border-teal-500/40 px-4 py-3.5 transition-colors"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">Current streak</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                {snapshot.currentStreak}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {snapshot.currentStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="text-left rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] hover:border-teal-500/40 px-4 py-3.5 transition-colors"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Active goals ({snapshot.activeGoalsCount})
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {snapshot.avgGoalProgress}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">avg</span>
            </div>
          </button>
        </section>

        {/* Main 2-Column Morning Hub */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Column: Tasks + Habits */}
          <div className="xl:col-span-7 space-y-5">
            {/* Priority Tasks */}
            <section
              aria-label="Today priority tasks"
              className="rounded-2xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] overflow-hidden"
            >
              <div className="px-5 py-4 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-[#1E2632]">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Today’s priorities
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {todayTasks.totalCount === 0
                      ? 'Add one meaningful task to anchor your day.'
                      : `${todayTasks.doneCount} of ${todayTasks.totalCount} completed`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap shrink-0"
                >
                  Open planner
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {todayTasks.items.length > 0 && (
                <ul className="divide-y divide-slate-100 dark:divide-[#1E2632]">
                  {todayTasks.items.map((task) => (
                    <li
                      key={task.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#161C26]/70 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleDailyTask(task.id, !task.completed)}
                        aria-label={
                          task.completed
                            ? `Mark ${task.title} incomplete`
                            : `Complete ${task.title}`
                        }
                        aria-pressed={task.completed}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <span
                          className={`w-4.5 h-4.5 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                            task.completed
                              ? 'bg-teal-600 border-teal-600 text-white dark:bg-teal-500 dark:border-teal-500 dark:text-slate-950'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#171E27]'
                          }`}
                        >
                          {task.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </span>
                        <span
                          className={`text-sm truncate ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </span>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[task.priority]}`}
                          title={`${task.priority} priority`}
                          aria-hidden="true"
                        />
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 capitalize">
                          {task.timeBlock}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {todayTasks.remainingCount > 0 && (
                <div className="px-5 py-2 border-t border-slate-100 dark:border-[#1E2632] text-xs text-slate-500 dark:text-slate-400">
                  +{todayTasks.remainingCount} more in Daily Tasks
                </div>
              )}

              <form
                onSubmit={handleQuickAddTask}
                className="px-4 py-3 border-t border-slate-100 dark:border-[#1E2632] bg-slate-50/60 dark:bg-[#10151D] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={quickTaskTitle}
                  onChange={(e) => setQuickTaskTitle(e.target.value)}
                  placeholder="Add a task for today…"
                  aria-label="Add a task for today"
                  className="flex-1 min-w-0 bg-white dark:bg-[#161C26] border border-slate-200 dark:border-[#263040] rounded-lg px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>
            </section>

            {/* Daily Habits Quick Check-in */}
            <section
              aria-label="Daily habits check-in"
              className="rounded-2xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] overflow-hidden"
            >
              <div className="px-5 py-4 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-[#1E2632]">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Daily habits
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Quiet daily repetitions that feed your Consistency heatmap.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('consistency')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap shrink-0"
                >
                  Heatmap
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {customHabits.length === 0 ? (
                <div className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400">
                  No standalone habits yet. Add one inside Consistency whenever you’re ready.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-[#1E2632]">
                  {customHabits.map((habit) => {
                    const checked = loggedHabitsToday.has(habit.id);
                    const streak = getCustomHabitStreak(habitLogs, habit.id, todayKey);
                    return (
                      <li
                        key={habit.id}
                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#161C26]/70 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleHabit(habit.id, todayKey)}
                          aria-label={
                            checked
                              ? `Unmark habit ${habit.title}`
                              : `Check off habit ${habit.title}`
                          }
                          aria-pressed={checked}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <span
                            className={`w-4.5 h-4.5 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-teal-600 border-teal-600 text-white dark:bg-teal-500 dark:border-teal-500 dark:text-slate-950'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#171E27]'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                          </span>
                          <span className="min-w-0">
                            <span
                              className={`block text-sm truncate ${
                                checked
                                  ? 'text-slate-500 dark:text-slate-400'
                                  : 'text-slate-800 dark:text-slate-100 font-medium'
                              }`}
                            >
                              {habit.title}
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-slate-500">
                              {habit.category}
                            </span>
                          </span>
                        </button>
                        {streak > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                            <Flame className="w-3 h-3" aria-hidden="true" />
                            {streak}d
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Right Column: Bhagavad Gita Verse + Daily Wisdom Draw */}
          <div className="xl:col-span-5 space-y-5">
            {/* Bhagavad Gita Spotlight */}
            <section
              aria-label="Daily Bhagavad Gita verse"
              className="rounded-2xl bg-amber-50/60 dark:bg-[#181611] border border-amber-200/80 dark:border-amber-500/20 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {gitaVerse
                      ? `Bhagavad Gita · ${gitaVerse.chapter}.${gitaVerse.verse}`
                      : 'Bhagavad Gita'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenGitaModal}
                  className="text-xs font-medium text-amber-800/80 dark:text-amber-300/80 hover:underline whitespace-nowrap"
                >
                  Full card
                </button>
              </div>

              {gitaLoading && !gitaVerse ? (
                <p className="text-xs text-amber-900/70 dark:text-amber-200/70 py-3">
                  Loading verse…
                </p>
              ) : gitaVerse ? (
                <div className="space-y-2.5">
                  <p
                    className="text-base leading-relaxed text-amber-950 dark:text-amber-100 line-clamp-3"
                    style={{ fontFamily: "'Noto Sans Devanagari', serif" }}
                    lang="sa"
                  >
                    {gitaVerse.sanskrit}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 line-clamp-4">
                    “{gitaVerse.english}”
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Open the full card to draw today’s Bhagavad Gita verse offline.
                </p>
              )}

              <div className="pt-1 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onAnotherGitaVerse}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-[#232018] border border-amber-200/80 dark:border-amber-500/25 text-xs font-medium text-amber-900 dark:text-amber-200 hover:bg-white dark:hover:bg-[#2B271D] transition-colors whitespace-nowrap"
                >
                  <Shuffle className="w-3 h-3" />
                  Another
                </button>
                {gitaVerse && (
                  <button
                    type="button"
                    onClick={onSaveGitaToDeck}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-[#232018] border border-amber-200/80 dark:border-amber-500/25 text-xs font-medium text-amber-900 dark:text-amber-200 hover:bg-white dark:hover:bg-[#2B271D] transition-colors whitespace-nowrap"
                  >
                    <BookmarkPlus className="w-3 h-3" />
                    Save to Deck
                  </button>
                )}
              </div>
            </section>

            {/* Daily Mental Model / Wisdom Draw */}
            <section
              aria-label="Daily mental model draw"
              className="rounded-2xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-300">
                  <Brain className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {dailyCard ? `Daily Draw · ${MODEL_KIND_LABELS[dailyCard.kind]}` : 'Wisdom Deck'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('models')}
                  className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:underline whitespace-nowrap"
                >
                  View deck
                </button>
              </div>

              {dailyCard ? (
                <>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {dailyCard.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      “{dailyCard.body}”
                    </p>
                    {dailyCard.applyPrompt && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 italic pt-0.5">
                        Apply: {dailyCard.applyPrompt}
                      </p>
                    )}
                  </div>
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSendWisdomToJournal(dailyCard)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <BookText className="w-3 h-3" />
                      Send to Journal
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkWisdomReviewed(dailyCard.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#263040] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1A212C] transition-colors whitespace-nowrap"
                    >
                      <Check className="w-3 h-3" />
                      Applied
                    </button>
                    <button
                      type="button"
                      onClick={handleDrawAnother}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#263040] text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-[#1A212C] transition-colors whitespace-nowrap"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Draw another
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Save quotes or principles from Reading Shelf or Gita verses to build your deck.
                </p>
              )}
            </section>
          </div>
        </div>

        {/* Active Goals Pulse */}
        {activeGoals.length > 0 && (
          <section aria-label="Active goals pulse" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Active goals
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap"
              >
                All goals
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div
              className={`grid grid-cols-1 gap-3.5 ${
                activeGoals.length === 1
                  ? 'md:grid-cols-1'
                  : activeGoals.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-3'
              }`}
            >
              {activeGoals.map((goal) => {
                const pct = computeGoalProgress(goal);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => onOpenGoal(goal.id)}
                    className="text-left rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] hover:border-teal-500/40 p-4 space-y-2.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                        {goal.area}
                      </span>
                      <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
                        {pct}%
                      </span>
                    </div>
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                      {goal.title}
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-[#1E2632] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Rediscover older notes */}
        <section className="space-y-3 pt-2 border-t border-slate-200/60 dark:border-[#1E2632]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Rediscover older notes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                A few past notes surfaced at random for fresh perspective.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setResurfaceSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#131820] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1A212C] whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Shuffle
            </button>
          </div>

          {resurfaced.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Capture a few notes and older thoughts will resurface here automatically.
            </p>
          ) : (
            <div
              className={`grid grid-cols-1 gap-3.5 ${
                activeGoals.length === 1
                  ? 'md:grid-cols-1'
                  : activeGoals.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-3'
              }`}
            >
              {resurfaced.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onOpenNote(note.id)}
                  className="text-left rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] hover:border-teal-500/40 p-4 transition-colors flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <NoteTypeLabel type={note.type} />
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {formatShortDate(note.createdAt)}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                    {note.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {note.body.replace(/\[\[([^\]]+)\]\]/g, '$1') || 'No body text yet.'}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Orphan notes */}
        {orphans.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Unlinked notes to connect
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Open any orphan note to weave it back into your knowledge graph.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {orphans.length} unlinked
              </span>
            </div>
            <div className="divide-y divide-slate-200/70 dark:divide-[#222A36] rounded-xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] overflow-hidden">
              {orphans.map((note) => (
                <div
                  key={note.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#171E27] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenNote(note.id)}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <NoteTypeLabel type={note.type} />
                      <span aria-hidden="true">·</span>
                      <span>{PARA_FOLDER_META[note.folder].label}</span>
                    </div>
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                      {note.title}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenNote(note.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10 shrink-0 whitespace-nowrap"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Connect
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
