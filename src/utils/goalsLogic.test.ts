import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeGoalProgress,
  computeGoalsSummary,
  createGoal,
  filterGoalsByStatus,
} from './goalsLogic.ts';

test('computeGoalProgress derives percentage from milestones when present', () => {
  assert.equal(
    computeGoalProgress({
      progressPercent: 10,
      milestones: [
        { id: '1', label: 'A', done: true },
        { id: '2', label: 'B', done: true },
        { id: '3', label: 'C', done: false },
      ],
    }),
    67
  );
});

test('computeGoalProgress clamps manual progress when no milestones exist', () => {
  assert.equal(computeGoalProgress({ progressPercent: -15, milestones: [] }), 0);
  assert.equal(computeGoalProgress({ progressPercent: 42.6, milestones: [] }), 43);
  assert.equal(computeGoalProgress({ progressPercent: 140, milestones: [] }), 100);
});

test('computeGoalsSummary aggregates statuses, milestones, and average progress', () => {
  const g1 = createGoal({
    title: 'Goal 1',
    status: 'active',
    milestones: [
      { id: 'm1', label: 'Step 1', done: true },
      { id: 'm2', label: 'Step 2', done: false },
    ],
  });
  const g2 = createGoal({
    title: 'Goal 2',
    status: 'achieved',
    progressPercent: 100,
    milestones: [],
  });
  const g3 = createGoal({
    title: 'Goal 3',
    status: 'paused',
    progressPercent: 25,
    milestones: [],
  });

  const summary = computeGoalsSummary([g1, g2, g3]);
  assert.equal(summary.total, 3);
  assert.equal(summary.active, 1);
  assert.equal(summary.achieved, 1);
  assert.equal(summary.paused, 1);
  assert.equal(summary.completedMilestones, 1);
  assert.equal(summary.totalMilestones, 2);
  // (50 + 100 + 25) / 3 = 58.33 -> 58
  assert.equal(summary.avgProgress, 58);

  assert.equal(filterGoalsByStatus([g1, g2, g3], 'active').length, 1);
  assert.equal(filterGoalsByStatus([g1, g2, g3], 'all').length, 3);
});
