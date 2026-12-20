import {
  Check,
  CheckCircle2,
  Compass,
  Eye,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { GoalItem, GoalStatus, VisionCard } from '../types';
import {
  computeGoalProgress,
  computeGoalsSummary,
  filterGoalsByStatus,
} from '../utils/goalsLogic';

interface GoalsViewProps {
  goals: GoalItem[];
  initialGoalId?: string | null;
  visionCards?: VisionCard[];
  onOpenVisionBoard?: () => void;
  onAddGoal: (title: string, area: string, targetDate?: string) => string;
  onUpdateGoal: (id: string, patch: Partial<GoalItem>) => void;
  onDeleteGoal: (id: string) => void;
}

const STATUS_META: Record<GoalStatus, { label: string; textClass: string }> = {
  active: { label: 'Active', textClass: 'text-teal-700 dark:text-teal-300' },
  achieved: { label: 'Achieved', textClass: 'text-emerald-700 dark:text-emerald-300' },
  paused: { label: 'Paused', textClass: 'text-slate-500 dark:text-slate-400' },
};

const AREA_SUGGESTIONS = [
  'Work & Career',
  'Side Business',
  'Health & Spiritual',
  'Learning',
  'Philosophy',
  'Relationships',
  'Finance',
];

function formatTargetDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function GoalsView({
  goals,
  initialGoalId,
  visionCards = [],
  onOpenVisionBoard,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}: GoalsViewProps) {
  const [statusFilter, setStatusFilter] = useState<GoalStatus | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() => initialGoalId ?? goals[0]?.id ?? null);

  useEffect(() => {
    if (initialGoalId) {
      setSelectedId(initialGoalId);
      setStatusFilter('all');
    }
  }, [initialGoalId]);
  const [showNewForm, setShowNewForm] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftArea, setDraftArea] = useState('Work & Career');
  const [draftTargetDate, setDraftTargetDate] = useState('');
  const [newMilestone, setNewMilestone] = useState('');
  const [isVisualizeMode, setIsVisualizeMode] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const summary = useMemo(() => computeGoalsSummary(goals), [goals]);
  const filteredGoals = useMemo(
    () => filterGoalsByStatus(goals, statusFilter),
    [goals, statusFilter]
  );

  const activeGoal = useMemo(() => {
    if (selectedId) {
      const exact = filteredGoals.find((g) => g.id === selectedId);
      if (exact) return exact;
    }
    return filteredGoals[0] ?? null;
  }, [filteredGoals, selectedId]);

  const activeProgress = activeGoal ? computeGoalProgress(activeGoal) : 0;

  const handleCreateGoal = (e: FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    if (!title) return;
    const id = onAddGoal(title, draftArea.trim() || 'Personal Growth', draftTargetDate || undefined);
    setSelectedId(id);
    setStatusFilter('all');
    setDraftTitle('');
    setDraftTargetDate('');
    setShowNewForm(false);
    setIsVisualizeMode(false);
  };

  const handleAddMilestone = (e: FormEvent) => {
    e.preventDefault();
    if (!activeGoal) return;
    const label = newMilestone.trim();
    if (!label) return;
    const nextMilestones = [
      ...activeGoal.milestones,
      {
        id: `ms-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        label,
        done: false,
      },
    ];
    const done = nextMilestones.filter((m) => m.done).length;
    onUpdateGoal(activeGoal.id, {
      milestones: nextMilestones,
      progressPercent: Math.round((done / nextMilestones.length) * 100),
    });
    setNewMilestone('');
  };

  const handleToggleMilestone = (milestoneId: string) => {
    if (!activeGoal) return;
    const nextMilestones = activeGoal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, done: !m.done } : m
    );
    const done = nextMilestones.filter((m) => m.done).length;
    onUpdateGoal(activeGoal.id, {
      milestones: nextMilestones,
      progressPercent: nextMilestones.length > 0 ? Math.round((done / nextMilestones.length) * 100) : 0,
    });
  };

  const handleDeleteMilestone = (milestoneId: string) => {
    if (!activeGoal) return;
    const nextMilestones = activeGoal.milestones.filter((m) => m.id !== milestoneId);
    const done = nextMilestones.filter((m) => m.done).length;
    onUpdateGoal(activeGoal.id, {
      milestones: nextMilestones,
      progressPercent:
        nextMilestones.length > 0 ? Math.round((done / nextMilestones.length) * 100) : activeGoal.progressPercent,
    });
  };

  const handleConfirmDelete = (id: string) => {
    onDeleteGoal(id);
    setConfirmDeleteId(null);
    if (selectedId === id) {
      const next = goals.find((g) => g.id !== id);
      setSelectedId(next?.id ?? null);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto px-5 sm:px-8 py-6">
      <div className="max-w-5xl w-full mx-auto space-y-5">
        {/* Heading */}
        <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-[#222A36]">
          <div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Goals
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {summary.total} {summary.total === 1 ? 'goal' : 'goals'} · {summary.active} active ·{' '}
              {summary.achieved} achieved · {summary.avgProgress}% average progress
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New goal
          </button>
        </div>

        {/* New Goal Form */}
        {showNewForm && (
          <form
            onSubmit={handleCreateGoal}
            className="rounded-xl bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Goal title (e.g. Run a half marathon)"
                aria-label="New goal title"
                className="sm:col-span-2 rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <input
                type="date"
                value={draftTargetDate}
                onChange={(e) => setDraftTargetDate(e.target.value)}
                aria-label="Target date"
                className="rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1">
                <label htmlFor="new-goal-area" className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                  Focus area
                </label>
                <select
                  id="new-goal-area"
                  value={draftArea}
                  onChange={(e) => setDraftArea(e.target.value)}
                  className="rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200 dark:border-[#263040] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  {AREA_SUGGESTIONS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 whitespace-nowrap"
                >
                  Create goal
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="px-3 py-2 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Status filter segmented control */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/60 dark:bg-[#161C26] rounded-lg w-fit max-w-full overflow-x-auto flex-nowrap">
          {(
            [
              { id: 'all', label: `All (${summary.total})` },
              { id: 'active', label: `Active (${summary.active})` },
              { id: 'achieved', label: `Achieved (${summary.achieved})` },
              { id: 'paused', label: `Paused (${summary.paused})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-[#11161D] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Empty State */}
        {filteredGoals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#2A3342] py-14 px-6 text-center space-y-3">
            <Target className="w-6 h-6 mx-auto text-slate-400" aria-hidden="true" />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {goals.length === 0
                ? 'No goals yet. Define your vision, visualize it daily, track progress, and celebrate the result.'
                : 'No goals match this status filter.'}
            </p>
            {goals.length === 0 && (
              <button
                type="button"
                onClick={() => setShowNewForm(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Create your first goal
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5 items-start">
            {/* Left List of Goals */}
            <aside aria-label="Goals list" className="space-y-2">
              {filteredGoals.map((goal) => {
                const pct = computeGoalProgress(goal);
                const isSelected = activeGoal?.id === goal.id;
                const st = STATUS_META[goal.status];
                return (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(goal.id);
                      setIsVisualizeMode(false);
                      setConfirmDeleteId(null);
                    }}
                    className={`w-full text-left rounded-xl p-3.5 border transition-colors ${
                      isSelected
                        ? 'bg-white dark:bg-[#131820] border-teal-500/60 dark:border-teal-400/50 shadow-sm'
                        : 'bg-white/70 dark:bg-[#11161D] border-slate-200/80 dark:border-[#222A36] hover:bg-white dark:hover:bg-[#131820]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`font-medium ${st.textClass}`}>{st.label}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                      {goal.title}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {goal.area}
                      {goal.targetDate ? ` · ${formatTargetDate(goal.targetDate)}` : ''}
                    </div>
                    <div className="mt-2.5 h-1.5 rounded-full bg-slate-100 dark:bg-[#1E2632] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          goal.status === 'achieved'
                            ? 'bg-emerald-500'
                            : 'bg-teal-600 dark:bg-teal-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Right Active Goal Workspace: Vision, Visualization, Progress, Result */}
            {activeGoal && (
              <div className="space-y-4">
                {/* Goal Meta Header Card */}
                <section className="rounded-2xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-3.5">
                  <div>
                    <label htmlFor="active-goal-title" className="sr-only">
                      Goal title
                    </label>
                    <input
                      id="active-goal-title"
                      type="text"
                      value={activeGoal.title}
                      onChange={(e) => onUpdateGoal(activeGoal.id, { title: e.target.value })}
                      className="w-full font-display text-xl font-semibold bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-0 border-b border-transparent focus:border-teal-500/40 pb-0.5"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <select
                        aria-label="Goal focus area"
                        value={AREA_SUGGESTIONS.includes(activeGoal.area) ? activeGoal.area : 'custom'}
                        onChange={(e) => {
                          if (e.target.value !== 'custom') {
                            onUpdateGoal(activeGoal.id, { area: e.target.value });
                          }
                        }}
                        className="rounded-md bg-slate-100/80 dark:bg-[#1A212C] border border-slate-200/70 dark:border-[#263040] px-2 py-1 text-xs text-slate-700 dark:text-slate-200"
                      >
                        {AREA_SUGGESTIONS.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                        {!AREA_SUGGESTIONS.includes(activeGoal.area) && (
                          <option value="custom">{activeGoal.area}</option>
                        )}
                      </select>
                      <input
                        type="date"
                        aria-label="Goal target date"
                        value={activeGoal.targetDate ?? ''}
                        onChange={(e) =>
                          onUpdateGoal(activeGoal.id, {
                            targetDate: e.target.value || undefined,
                          })
                        }
                        className="rounded-md bg-slate-100/80 dark:bg-[#1A212C] border border-slate-200/70 dark:border-[#263040] px-2 py-1 text-xs text-slate-700 dark:text-slate-200"
                      />
                      <select
                        aria-label="Goal status"
                        value={activeGoal.status}
                        onChange={(e) =>
                          onUpdateGoal(activeGoal.id, { status: e.target.value as GoalStatus })
                        }
                        className="rounded-md bg-slate-100/80 dark:bg-[#1A212C] border border-slate-200/70 dark:border-[#263040] px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        <option value="active">Active</option>
                        <option value="achieved">Achieved</option>
                        <option value="paused">Paused</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {activeGoal.status !== 'achieved' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateGoal(activeGoal.id, {
                              status: 'achieved',
                              progressPercent: 100,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-xs font-medium whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark achieved
                        </button>
                      )}
                      {confirmDeleteId === activeGoal.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(activeGoal.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(activeGoal.id)}
                          aria-label={`Delete goal ${activeGoal.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quick jump strip showing the 4 pillars */}
                  <div className="pt-2 border-t border-slate-100 dark:border-[#1E2632] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                      <a href="#goal-vision" className="hover:text-teal-700 dark:hover:text-teal-300">
                        1. Vision
                      </a>
                      <span aria-hidden="true">·</span>
                      <a href="#goal-visualization" className="hover:text-teal-700 dark:hover:text-teal-300">
                        2. Visualization
                      </a>
                      <span aria-hidden="true">·</span>
                      <a href="#goal-progress" className="hover:text-teal-700 dark:hover:text-teal-300">
                        3. Progress
                      </a>
                      <span aria-hidden="true">·</span>
                      <a href="#goal-result" className="hover:text-teal-700 dark:hover:text-teal-300">
                        4. Result
                      </a>
                    </div>
                    <div className="flex items-center gap-3">
                      {onOpenVisionBoard && (() => {
                        const linkedCount = visionCards.filter((c) => c.linkedGoalId === activeGoal.id).length;
                        if (linkedCount === 0) return null;
                        return (
                          <button
                            type="button"
                            onClick={onOpenVisionBoard}
                            className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 hover:underline whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            {linkedCount} Vision {linkedCount === 1 ? 'card' : 'cards'}
                          </button>
                        );
                      })()}
                      <span className="font-mono tabular-nums font-medium text-teal-700 dark:text-teal-300">
                        {activeProgress}% complete
                      </span>
                    </div>
                  </div>
                </section>

                {/* 1. VISION */}
                <section
                  id="goal-vision"
                  className="rounded-2xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      1. Vision
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Define the bigger picture and why achieving this truly matters to you.
                  </p>
                  <textarea
                    rows={3}
                    value={activeGoal.vision}
                    onChange={(e) => onUpdateGoal(activeGoal.id, { vision: e.target.value })}
                    placeholder="What does success look like in plain, inspiring terms? Why does this matter now?"
                    aria-label="Goal vision"
                    className="w-full resize-y rounded-xl bg-slate-50 dark:bg-[#171E27] border border-slate-200/80 dark:border-[#263040] px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500/60"
                  />
                </section>

                {/* 2. VISUALIZATION */}
                <section
                  id="goal-visualization"
                  className="rounded-2xl bg-amber-50/45 dark:bg-amber-500/[0.06] border border-amber-200/70 dark:border-amber-500/20 p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                      <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        2. Visualization
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsVisualizeMode((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-[#131820] border border-amber-200/80 dark:border-amber-500/25 text-xs font-medium text-amber-800 dark:text-amber-200 hover:bg-white dark:hover:bg-[#1A212C] whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {isVisualizeMode ? 'Edit script' : 'Visualize mode'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Write in the present tense. Describe what you see, feel, and do as if this goal is already real.
                  </p>
                  {isVisualizeMode ? (
                    <div className="rounded-xl bg-white/85 dark:bg-[#121720] border border-amber-200/60 dark:border-amber-500/20 px-6 py-7 text-center space-y-3">
                      <p className="font-display text-lg leading-relaxed text-slate-800 dark:text-slate-100 max-w-xl mx-auto whitespace-pre-line">
                        {activeGoal.visualization.trim() ||
                          'Switch to Edit script and write a vivid present-tense scene to rehearse each morning.'}
                      </p>
                      <p className="text-[11px] text-amber-700/80 dark:text-amber-300/80">
                        Take three slow breaths and picture every detail vividly for 60 seconds.
                      </p>
                    </div>
                  ) : (
                    <textarea
                      rows={4}
                      value={activeGoal.visualization}
                      onChange={(e) =>
                        onUpdateGoal(activeGoal.id, { visualization: e.target.value })
                      }
                      placeholder="It is morning. I feel calm, proud, and focused. I look at the completed outcome and notice…"
                      aria-label="Goal visualization"
                      className="w-full resize-y rounded-xl bg-white/90 dark:bg-[#131820] border border-amber-200/70 dark:border-[#263040] px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-500/60"
                    />
                  )}
                </section>

                {/* 3. PROGRESS */}
                <section
                  id="goal-progress"
                  className="rounded-2xl bg-white dark:bg-[#131820] border border-slate-200/80 dark:border-[#222A36] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
                      <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        3. Progress
                      </h2>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                      {activeProgress}%
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-2">
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-[#1E2632] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          activeGoal.status === 'achieved'
                            ? 'bg-emerald-500'
                            : 'bg-teal-600 dark:bg-teal-400'
                        }`}
                        style={{ width: `${activeProgress}%` }}
                      />
                    </div>
                    {activeGoal.milestones.length === 0 ? (
                      <div className="flex items-center gap-3">
                        <label
                          htmlFor="goal-progress-slider"
                          className="text-xs text-slate-500 dark:text-slate-400 shrink-0"
                        >
                          Manual progress
                        </label>
                        <input
                          id="goal-progress-slider"
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={activeProgress}
                          onChange={(e) =>
                            onUpdateGoal(activeGoal.id, { progressPercent: Number(e.target.value) })
                          }
                          className="flex-1 accent-teal-600"
                        />
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Automatically calculated from {activeGoal.milestones.filter((m) => m.done).length} of{' '}
                        {activeGoal.milestones.length} milestones completed.
                      </p>
                    )}
                  </div>

                  {/* Milestones Checklist */}
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Milestones
                    </div>
                    {activeGoal.milestones.length > 0 && (
                      <ul className="space-y-1.5">
                        {activeGoal.milestones.map((m) => (
                          <li
                            key={m.id}
                            className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 bg-slate-50 dark:bg-[#171E27]"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleMilestone(m.id)}
                              className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                  m.done
                                    ? 'bg-teal-600 border-teal-600 text-white'
                                    : 'border-slate-300 dark:border-slate-600'
                                }`}
                              >
                                {m.done && <Check className="w-3 h-3" />}
                              </span>
                              <span
                                className={`text-xs ${
                                  m.done
                                    ? 'line-through text-slate-400 dark:text-slate-500'
                                    : 'text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {m.label}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMilestone(m.id)}
                              aria-label={`Remove milestone ${m.label}`}
                              className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    <form onSubmit={handleAddMilestone} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={newMilestone}
                        onChange={(e) => setNewMilestone(e.target.value)}
                        placeholder="Add a concrete milestone…"
                        aria-label="New milestone"
                        className="flex-1 rounded-lg bg-slate-50 dark:bg-[#171E27] border border-slate-200/80 dark:border-[#263040] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1A212C] hover:bg-slate-200 dark:hover:bg-[#242D3C] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                      >
                        Add step
                      </button>
                    </form>
                  </div>

                  {/* Progress Log */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="goal-progress-log"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                    >
                      Progress notes & weekly check-in
                    </label>
                    <textarea
                      id="goal-progress-log"
                      rows={3}
                      value={activeGoal.progressLog}
                      onChange={(e) =>
                        onUpdateGoal(activeGoal.id, { progressLog: e.target.value })
                      }
                      placeholder="Track momentum, wins, obstacles removed, and your next concrete action…"
                      className="w-full resize-y rounded-xl bg-slate-50 dark:bg-[#171E27] border border-slate-200/80 dark:border-[#263040] px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500/60"
                    />
                  </div>
                </section>

                {/* 4. RESULT */}
                <section
                  id="goal-result"
                  className={`rounded-2xl border p-5 space-y-2.5 ${
                    activeGoal.status === 'achieved'
                      ? 'bg-emerald-50/50 dark:bg-emerald-500/[0.07] border-emerald-200/80 dark:border-emerald-500/25'
                      : 'bg-white dark:bg-[#131820] border-slate-200/80 dark:border-[#222A36]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Trophy
                      className={`w-4 h-4 shrink-0 ${
                        activeGoal.status === 'achieved'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      4. Result
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Capture the measurable outcome, what worked, and the lesson you will carry forward.
                  </p>
                  <textarea
                    rows={3}
                    value={activeGoal.result}
                    onChange={(e) => onUpdateGoal(activeGoal.id, { result: e.target.value })}
                    placeholder="Record the final result, key lessons learned, and gratitude once reached or reviewed…"
                    aria-label="Goal result"
                    className="w-full resize-y rounded-xl bg-white/90 dark:bg-[#171E27] border border-slate-200/80 dark:border-[#263040] px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500/60"
                  />
                </section>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
