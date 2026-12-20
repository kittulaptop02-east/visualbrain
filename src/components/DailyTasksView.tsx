import {
  ArrowRight,
  BookText,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DailyTask, TaskPriority, TaskTimeBlock } from '../types';
import {
  formatJournalLongDate,
  getJournalDateKey,
  shiftJournalDateKey,
} from '../utils/brainLogic';
import {
  TASK_AREAS,
  TASK_PRIORITY_LABELS,
  TASK_TIME_BLOCK_LABELS,
  computeDailyTaskStats,
  formatMinutesLabel,
  formatTimerClock,
  getRolloverCandidates,
  getRoutineStreak,
  sortDailyTasks,
} from '../utils/dailyTasksLogic';

interface DailyTasksViewProps {
  tasks: DailyTask[];
  initialDateKey?: string | null;
  onAddTask: (input: {
    title: string;
    dateKey: string;
    priority: TaskPriority;
    timeBlock: TaskTimeBlock;
    area: string;
    estimateMinutes?: number;
    pinned?: boolean;
    repeatDaily?: boolean;
    notes?: string;
  }) => void;
  onUpdateTask: (id: string, patch: Partial<DailyTask>) => void;
  onDeleteTask: (id: string) => void;
  onClearCompletedForDate: (dateKey: string) => void;
  onRolloverFromYesterday: (targetDateKey: string) => void;
  onEnsureRoutinesForDate: (targetDateKey: string) => void;
  onSendTasksToJournal: (dateKey: string, dayTasks: DailyTask[]) => void;
}

const PRIORITY_TEXT: Record<TaskPriority, string> = {
  high: 'text-rose-600 dark:text-rose-400',
  medium: 'text-amber-700 dark:text-amber-300',
  low: 'text-slate-500 dark:text-slate-400',
};

const TIME_BLOCKS: TaskTimeBlock[] = ['morning', 'afternoon', 'evening', 'anytime'];

export function DailyTasksView({
  tasks,
  initialDateKey,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onClearCompletedForDate,
  onRolloverFromYesterday,
  onEnsureRoutinesForDate,
  onSendTasksToJournal,
}: DailyTasksViewProps) {
  const todayKey = useMemo(() => getJournalDateKey(), []);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(initialDateKey || todayKey);

  useEffect(() => {
    if (initialDateKey) {
      setSelectedDateKey(initialDateKey);
    }
  }, [initialDateKey]);

  // Quick-add form state
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newTimeBlock, setNewTimeBlock] = useState<TaskTimeBlock>('morning');
  const [newArea, setNewArea] = useState<string>('Work');
  const [newEstimate, setNewEstimate] = useState<string>('30');
  const [newRepeatDaily, setNewRepeatDaily] = useState(false);
  const [showAddOptions, setShowAddOptions] = useState(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  // Filters & view options
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'done'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [areaFilter, setAreaFilter] = useState<string>('all');
  const [groupByBlock, setGroupByBlock] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Inline Deep Work Focus Timer state
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [timerDurationMins, setTimerDurationMins] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Auto-carry recurring daily routines onto the viewed day (today or future)
  useEffect(() => {
    if (selectedDateKey >= todayKey) {
      onEnsureRoutinesForDate(selectedDateKey);
    }
  }, [selectedDateKey, todayKey, onEnsureRoutinesForDate]);

  // Countdown tick for active focus timer
  useEffect(() => {
    if (!isTimerRunning) return;
    const handle = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(handle);
  }, [isTimerRunning]);

  const tasksForDay = useMemo(
    () => tasks.filter((t) => t.dateKey === selectedDateKey),
    [tasks, selectedDateKey]
  );

  const stats = useMemo(() => computeDailyTaskStats(tasksForDay), [tasksForDay]);

  const rolloverCandidates = useMemo(
    () => getRolloverCandidates(tasks, selectedDateKey),
    [tasks, selectedDateKey]
  );

  const focusTask = useMemo(
    () => (focusTaskId ? tasks.find((t) => t.id === focusTaskId) ?? null : null),
    [tasks, focusTaskId]
  );

  const topThreeTasks = useMemo(
    () => sortDailyTasks(tasksForDay.filter((t) => t.pinned)).slice(0, 3),
    [tasksForDay]
  );

  const filteredTasks = useMemo(() => {
    const filtered = tasksForDay.filter((task) => {
      if (statusFilter === 'active' && task.completed) return false;
      if (statusFilter === 'done' && !task.completed) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (areaFilter !== 'all' && task.area !== areaFilter) return false;
      return true;
    });
    return sortDailyTasks(filtered);
  }, [tasksForDay, statusFilter, priorityFilter, areaFilter]);

  const availableAreas = useMemo(() => {
    const set = new Set<string>(tasksForDay.map((t) => t.area));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tasksForDay]);

  const isToday = selectedDateKey === todayKey;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      titleInputRef.current?.focus();
      return;
    }
    const estNum = Number(newEstimate);
    onAddTask({
      title: trimmed,
      dateKey: selectedDateKey,
      priority: newPriority,
      timeBlock: newTimeBlock,
      area: newArea,
      estimateMinutes: Number.isFinite(estNum) && estNum > 0 ? estNum : undefined,
      repeatDaily: newRepeatDaily,
    });
    setNewTitle('');
    setNewRepeatDaily(false);
  };

  const handleStartFocus = (task: DailyTask) => {
    if (focusTaskId === task.id) {
      setIsTimerRunning((prev) => !prev);
      return;
    }
    const preset =
      task.estimateMinutes && task.estimateMinutes <= 20
        ? 15
        : task.estimateMinutes && task.estimateMinutes >= 45
        ? 45
        : 25;
    setFocusTaskId(task.id);
    setTimerDurationMins(preset);
    setSecondsLeft(preset * 60);
    setIsTimerRunning(true);
  };

  const handleSetTimerPreset = (mins: number) => {
    setTimerDurationMins(mins);
    setSecondsLeft(mins * 60);
    setIsTimerRunning(false);
  };

  const renderTaskRow = (task: DailyTask) => {
    const isExpanded = expandedTaskId === task.id;
    const isFocusing = focusTaskId === task.id;
    const streak = task.repeatDaily ? getRoutineStreak(tasks, task.routineKey, selectedDateKey) : 0;

    return (
      <article
        key={task.id}
        className={`rounded-xl border transition-colors ${
          task.completed
            ? 'bg-slate-50/70 dark:bg-[#10151C] border-slate-200/60 dark:border-[#1E2530]'
            : isFocusing
            ? 'bg-white dark:bg-[#131922] border-teal-500/50 dark:border-teal-400/50 shadow-sm'
            : 'bg-white dark:bg-[#121720] border-slate-200/80 dark:border-[#222A36] hover:border-slate-300 dark:hover:border-[#313C4E]'
        }`}
      >
        <div className="flex items-start gap-3 px-4 py-3">
          {/* Checkbox */}
          <button
            type="button"
            onClick={() =>
              onUpdateTask(task.id, {
                completed: !task.completed,
                completedAt: !task.completed ? new Date().toISOString() : undefined,
              })
            }
            aria-label={task.completed ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`}
            aria-pressed={task.completed}
            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
              task.completed
                ? 'bg-teal-600 border-teal-600 text-white dark:bg-teal-500 dark:border-teal-500 dark:text-slate-950'
                : 'border-slate-300 dark:border-slate-600 hover:border-teal-500 dark:hover:border-teal-400 bg-white dark:bg-[#161C25]'
            }`}
          >
            {task.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
          </button>

          {/* Main Task Content (click to toggle details) */}
          <button
            type="button"
            onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
            className="flex-1 min-w-0 text-left space-y-1"
          >
            <div
              className={`text-sm font-medium leading-snug ${
                task.completed
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {task.title}
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className={`font-medium ${PRIORITY_TEXT[task.priority]}`}>
                {TASK_PRIORITY_LABELS[task.priority]}
              </span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <span>{task.area}</span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <span>{TASK_TIME_BLOCK_LABELS[task.timeBlock]}</span>
              {task.estimateMinutes ? (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 opacity-70" aria-hidden="true" />
                    {formatMinutesLabel(task.estimateMinutes)}
                  </span>
                </>
              ) : null}
              {task.repeatDaily && (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300 font-medium">
                    <Repeat className="w-3 h-3" aria-hidden="true" />
                    Daily
                  </span>
                </>
              )}
              {streak > 0 && (
                <>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-medium tabular-nums">
                    <Flame className="w-3 h-3" aria-hidden="true" />
                    {streak}-day streak
                  </span>
                </>
              )}
            </div>
          </button>

          {/* Compact Action Controls */}
          <div className="flex items-center gap-1 shrink-0">
            {!task.completed && (
              <button
                type="button"
                onClick={() => handleStartFocus(task)}
                title={isFocusing && isTimerRunning ? 'Pause focus timer' : 'Start focus timer'}
                aria-label={`Start focus timer for ${task.title}`}
                className={`p-1.5 rounded-lg transition-colors ${
                  isFocusing
                    ? 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-500/15'
                    : 'text-slate-400 hover:text-teal-600 dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]'
                }`}
              >
                {isFocusing && isTimerRunning ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!task.pinned && stats.pinnedCount >= 3) {
                  // Quietly allow pinning; user manages focus list freely
                }
                onUpdateTask(task.id, { pinned: !task.pinned });
              }}
              title={task.pinned ? 'Remove from Top 3 focus' : 'Pin to Top 3 focus'}
              aria-label={task.pinned ? `Unpin ${task.title} from focus` : `Pin ${task.title} to focus`}
              aria-pressed={Boolean(task.pinned)}
              className={`p-1.5 rounded-lg transition-colors ${
                task.pinned
                  ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10'
                  : 'text-slate-300 dark:text-slate-600 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-[#1A212C]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${task.pinned ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Expanded inline editor */}
        {isExpanded && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-[#1E2530] space-y-3 bg-slate-50/50 dark:bg-[#0E131B]/60 rounded-b-xl">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <label className="block">
                <span className="sr-only">Priority</span>
                <select
                  value={task.priority}
                  onChange={(e) => onUpdateTask(task.id, { priority: e.target.value as TaskPriority })}
                  aria-label={`Priority for ${task.title}`}
                  className="w-full rounded-lg bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
                >
                  <option value="high">High priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="low">Low priority</option>
                </select>
              </label>

              <label className="block">
                <span className="sr-only">Time block</span>
                <select
                  value={task.timeBlock}
                  onChange={(e) => onUpdateTask(task.id, { timeBlock: e.target.value as TaskTimeBlock })}
                  aria-label={`Time block for ${task.title}`}
                  className="w-full rounded-lg bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
                >
                  {TIME_BLOCKS.map((b) => (
                    <option key={b} value={b}>
                      {TASK_TIME_BLOCK_LABELS[b]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="sr-only">Focus area</span>
                <select
                  value={task.area}
                  onChange={(e) => onUpdateTask(task.id, { area: e.target.value })}
                  aria-label={`Area for ${task.title}`}
                  className="w-full rounded-lg bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
                >
                  {TASK_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5 rounded-lg bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <input
                  type="number"
                  min={5}
                  max={480}
                  step={5}
                  value={task.estimateMinutes ?? ''}
                  placeholder="Minutes"
                  aria-label={`Estimate minutes for ${task.title}`}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onUpdateTask(task.id, {
                      estimateMinutes: e.target.value && val > 0 ? val : undefined,
                    });
                  }}
                  className="w-full bg-transparent focus:outline-none tabular-nums"
                />
              </label>
            </div>

            <textarea
              rows={2}
              value={task.notes ?? ''}
              onChange={(e) => onUpdateTask(task.id, { notes: e.target.value })}
              placeholder="Add task notes, links, or what 'done' looks like…"
              aria-label={`Notes for ${task.title}`}
              className="w-full resize-y rounded-lg bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] px-3 py-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-teal-500/60"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(task.repeatDaily)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onUpdateTask(task.id, {
                      repeatDaily: checked,
                      routineKey: checked ? task.routineKey || `rt-${task.id}` : undefined,
                    });
                  }}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Repeat daily as a routine
              </label>

              <button
                type="button"
                onClick={() => {
                  if (focusTaskId === task.id) {
                    setFocusTaskId(null);
                    setIsTimerRunning(false);
                  }
                  onDeleteTask(task.id);
                }}
                aria-label={`Delete task ${task.title}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Header & Date Navigation */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Daily Tasks
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.completed} of {stats.total} done
              {stats.remainingMinutes > 0 ? ` · ${formatMinutesLabel(stats.remainingMinutes)} remaining` : ''}
              {isToday ? ' · Today' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#121720] p-0.5">
              <button
                type="button"
                onClick={() => setSelectedDateKey(shiftJournalDateKey(selectedDateKey, -1))}
                aria-label="Previous day"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDateKey(todayKey)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  isToday
                    ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-200'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A212C]'
                }`}
              >
                {isToday ? 'Today' : 'Back to Today'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedDateKey(shiftJournalDateKey(selectedDateKey, 1))}
                aria-label="Next day"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {tasksForDay.length > 0 && (
              <button
                type="button"
                onClick={() => onSendTasksToJournal(selectedDateKey, tasksForDay)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#263040] bg-white dark:bg-[#121720] hover:bg-slate-50 dark:hover:bg-[#1A212C] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
              >
                <BookText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                Send to Journal
              </button>
            )}
          </div>
        </header>

        {/* Date Label & Calm Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{formatJournalLongDate(selectedDateKey)}</span>
            <span className="font-mono tabular-nums font-medium text-teal-700 dark:text-teal-300">
              {stats.percent}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200/80 dark:bg-[#1A212C] overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>

        {/* Inline Focus Timer Bar (shown when a task is active) */}
        {focusTask && (
          <section
            aria-label="Focus timer"
            className="rounded-xl border border-teal-200/90 dark:border-teal-500/30 bg-teal-50/70 dark:bg-teal-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                Focus session {secondsLeft === 0 ? '· Complete!' : isTimerRunning ? '· Running' : '· Paused'}
              </div>
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                {focusTask.title}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-0.5 bg-white/70 dark:bg-[#11161D]/80 rounded-lg p-0.5 border border-teal-200/70 dark:border-teal-500/20">
                {[15, 25, 45].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleSetTimerPreset(mins)}
                    className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded-md ${
                      timerDurationMins === mins
                        ? 'bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-teal-100/60 dark:hover:bg-teal-500/15'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>

              <span className="font-mono text-xl font-semibold tabular-nums text-teal-900 dark:text-teal-100 min-w-[3.5rem] text-center">
                {formatTimerClock(secondsLeft)}
              </span>

              <button
                type="button"
                onClick={() => setIsTimerRunning((prev) => !prev)}
                aria-label={isTimerRunning ? 'Pause timer' : 'Start timer'}
                className="p-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-slate-950"
              >
                {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => handleSetTimerPreset(timerDurationMins)}
                aria-label="Reset timer"
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-[#1A212C]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsTimerRunning(false);
                  setFocusTaskId(null);
                }}
                aria-label="Close focus timer"
                className="p-2 rounded-lg text-slate-500 hover:bg-white/70 dark:hover:bg-[#1A212C]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* Yesterday Rollover Prompt */}
        {rolloverCandidates.length > 0 && (
          <div className="rounded-xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/65 dark:bg-amber-500/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-amber-900 dark:text-amber-200">
              <span className="font-semibold tabular-nums">{rolloverCandidates.length}</span>{' '}
              unfinished {rolloverCandidates.length === 1 ? 'task' : 'tasks'} from yesterday
              {rolloverCandidates.length === 1 ? `: “${rolloverCandidates[0].title}”` : ''}.
            </div>
            <button
              type="button"
              onClick={() => onRolloverFromYesterday(selectedDateKey)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium whitespace-nowrap"
            >
              Move to today
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Quick Add Task Form */}
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white dark:bg-[#121720] border border-slate-200/80 dark:border-[#222A36] p-3.5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              ref={titleInputRef}
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onFocus={() => setShowAddOptions(true)}
              placeholder="Add a task for this day…"
              aria-label="New daily task title"
              className="flex-1 bg-transparent px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddOptions((prev) => !prev)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
              >
                {showAddOptions ? 'Less' : 'Details'}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add task
              </button>
            </div>
          </div>

          {showAddOptions && (
            <div className="pt-2.5 border-t border-slate-100 dark:border-[#1E2530] flex flex-wrap items-center gap-2">
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                aria-label="New task priority"
                className="rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
              >
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>

              <select
                value={newTimeBlock}
                onChange={(e) => setNewTimeBlock(e.target.value as TaskTimeBlock)}
                aria-label="New task time block"
                className="rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
              >
                {TIME_BLOCKS.map((b) => (
                  <option key={b} value={b}>
                    {TASK_TIME_BLOCK_LABELS[b]}
                  </option>
                ))}
              </select>

              <select
                value={newArea}
                onChange={(e) => setNewArea(e.target.value)}
                aria-label="New task area"
                className="rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
              >
                {TASK_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-1 rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                <Clock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                <input
                  type="number"
                  min={5}
                  max={480}
                  step={5}
                  value={newEstimate}
                  onChange={(e) => setNewEstimate(e.target.value)}
                  aria-label="Estimated minutes"
                  className="w-12 bg-transparent focus:outline-none tabular-nums"
                />
                <span className="text-slate-400">m</span>
              </label>

              <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={newRepeatDaily}
                  onChange={(e) => setNewRepeatDaily(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Repeat daily
              </label>
            </div>
          )}
        </form>

        {/* Top 3 Daily Focus Summary (shown when user pins tasks) */}
        {topThreeTasks.length > 0 && statusFilter === 'all' && priorityFilter === 'all' && areaFilter === 'all' && (
          <section className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                Top Focus ({topThreeTasks.length}/3)
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {topThreeTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() =>
                    onUpdateTask(task.id, {
                      completed: !task.completed,
                      completedAt: !task.completed ? new Date().toISOString() : undefined,
                    })
                  }
                  className={`text-left rounded-xl border p-3 transition-colors space-y-1.5 ${
                    task.completed
                      ? 'bg-emerald-50/50 dark:bg-emerald-500/[0.06] border-emerald-200/70 dark:border-emerald-500/20'
                      : 'bg-white dark:bg-[#121720] border-amber-200/70 dark:border-amber-500/25 hover:border-amber-300 dark:hover:border-amber-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400">{task.area}</span>
                    {task.estimateMinutes ? (
                      <span className="font-mono tabular-nums text-slate-400">
                        {formatMinutesLabel(task.estimateMinutes)}
                      </span>
                    ) : null}
                  </div>
                  <div
                    className={`text-xs font-medium leading-snug ${
                      task.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {task.title}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Filter & Grouping Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/60 dark:bg-[#161C26] rounded-lg">
              {(['all', 'active', 'done'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {status === 'all'
                    ? `All (${stats.total})`
                    : status === 'active'
                    ? `Active (${stats.remaining})`
                    : `Done (${stats.completed})`}
                </button>
              ))}
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
              aria-label="Filter by priority"
              className="rounded-lg bg-white dark:bg-[#121720] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="all">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            {availableAreas.length > 1 && (
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                aria-label="Filter by area"
                className="rounded-lg bg-white dark:bg-[#121720] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
              >
                <option value="all">All areas</option>
                {availableAreas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGroupByBlock((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                groupByBlock
                  ? 'bg-teal-50 dark:bg-teal-500/15 border-teal-300 dark:border-teal-500/30 text-teal-800 dark:text-teal-200'
                  : 'bg-white dark:bg-[#121720] border-slate-200 dark:border-[#263040] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1A212C]'
              }`}
            >
              {groupByBlock ? 'By time block' : 'Group by time'}
            </button>

            {stats.completed > 0 && (
              <button
                type="button"
                onClick={() => onClearCompletedForDate(selectedDateKey)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-[#1A212C] whitespace-nowrap"
              >
                Clear done
              </button>
            )}
          </div>
        </div>

        {/* Task List */}
        {filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-[#2A3444] py-12 px-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {tasksForDay.length === 0 ? 'Nothing scheduled for this day yet.' : 'No tasks match your current filters.'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tasksForDay.length === 0
                ? 'Capture 1 to 3 meaningful tasks above to shape a calm, focused day.'
                : 'Try switching back to All or clearing a filter.'}
            </p>
          </div>
        ) : groupByBlock ? (
          <div className="space-y-5">
            {TIME_BLOCKS.map((block) => {
              const items = filteredTasks.filter((t) => t.timeBlock === block);
              if (items.length === 0) return null;
              return (
                <section key={block} className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
                    <span>{TASK_TIME_BLOCK_LABELS[block]}</span>
                    <span className="font-mono tabular-nums">{items.length}</span>
                  </div>
                  <div className="space-y-2">{items.map(renderTaskRow)}</div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2 pb-4">{filteredTasks.map(renderTaskRow)}</div>
        )}
      </div>
    </div>
  );
}
