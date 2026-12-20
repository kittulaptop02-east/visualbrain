import { GoalItem, GoalStatus } from '../types';

export interface GoalsSummary {
  total: number;
  active: number;
  achieved: number;
  paused: number;
  avgProgress: number;
  completedMilestones: number;
  totalMilestones: number;
}

/**
 * Computes effective progress (0..100) for a goal.
 * Uses milestone completion ratio when milestones exist; otherwise clamps manual progressPercent.
 */
export function computeGoalProgress(goal: Pick<GoalItem, 'milestones' | 'progressPercent'>): number {
  if (goal.milestones.length > 0) {
    const done = goal.milestones.filter((m) => m.done).length;
    return Math.round((done / goal.milestones.length) * 100);
  }
  if (!Number.isFinite(goal.progressPercent)) return 0;
  return Math.max(0, Math.min(100, Math.round(goal.progressPercent)));
}

/**
 * Computes summary metrics across a list of goals.
 */
export function computeGoalsSummary(goals: GoalItem[]): GoalsSummary {
  let active = 0;
  let achieved = 0;
  let paused = 0;
  let sumProgress = 0;
  let completedMilestones = 0;
  let totalMilestones = 0;

  for (const g of goals) {
    if (g.status === 'active') active++;
    else if (g.status === 'achieved') achieved++;
    else paused++;

    sumProgress += computeGoalProgress(g);
    totalMilestones += g.milestones.length;
    completedMilestones += g.milestones.filter((m) => m.done).length;
  }

  return {
    total: goals.length,
    active,
    achieved,
    paused,
    avgProgress: goals.length > 0 ? Math.round(sumProgress / goals.length) : 0,
    completedMilestones,
    totalMilestones,
  };
}

export function generateGoalId(): string {
  return `goal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createGoal(
  input: Partial<Omit<GoalItem, 'id' | 'createdAt' | 'updatedAt'>> & { title: string }
): GoalItem {
  const now = new Date().toISOString();
  const status: GoalStatus = input.status ?? 'active';
  return {
    id: generateGoalId(),
    title: input.title.trim(),
    area: input.area?.trim() || 'Personal Growth',
    targetDate: input.targetDate,
    status,
    vision: input.vision ?? '',
    visualization: input.visualization ?? '',
    progressPercent: input.progressPercent ?? 0,
    milestones: input.milestones ?? [],
    progressLog: input.progressLog ?? '',
    result: input.result ?? '',
    createdAt: now,
    updatedAt: now,
    isSample: false,
  };
}

export function filterGoalsByStatus(
  goals: GoalItem[],
  status: GoalStatus | 'all'
): GoalItem[] {
  if (status === 'all') return goals;
  return goals.filter((g) => g.status === status);
}
