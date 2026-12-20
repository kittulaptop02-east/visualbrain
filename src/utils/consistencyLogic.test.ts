import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateDailyActivity,
  buildDateKeyRange,
  computeConsistencySummary,
  getCustomHabitStreak,
  getHabitWeeklyDoneCount,
  groupDateKeysIntoWeeks,
  scoreToIntensity,
  toggleHabitLogEntry,
} from './consistencyLogic';
import { createDailyJournalNote } from './brainLogic';

test('scoreToIntensity buckets scores cleanly into 0..4', () => {
  assert.equal(scoreToIntensity(0), 0);
  assert.equal(scoreToIntensity(1), 1);
  assert.equal(scoreToIntensity(2), 2);
  assert.equal(scoreToIntensity(3), 2);
  assert.equal(scoreToIntensity(4), 3);
  assert.equal(scoreToIntensity(5), 3);
  assert.equal(scoreToIntensity(8), 4);
});

test('aggregateDailyActivity combines Tasks, Journal, Goals, Reading, and Habits', () => {
  const dateKeys = buildDateKeyRange('2026-12-20', 3);
  const journal = createDailyJournalNote('2026-12-20');
  const map = aggregateDailyActivity({
    notes: [journal],
    dailyTasks: [
      {
        id: 't1',
        title: 'Task 1',
        dateKey: '2026-12-20',
        completed: true,
        priority: 'high',
        timeBlock: 'morning',
        area: 'Work',
        repeatDaily: true,
        createdAt: '2026-12-20T07:00:00Z',
      },
      {
        id: 't2',
        title: 'Task 2',
        dateKey: '2026-12-19',
        completed: false,
        priority: 'low',
        timeBlock: 'anytime',
        area: 'Work',
        createdAt: '2026-12-19T07:00:00Z',
      },
    ],
    goals: [
      {
        id: 'g1',
        title: 'Goal',
        area: 'Learning',
        status: 'active',
        vision: '',
        visualization: '',
        progressPercent: 40,
        milestones: [],
        progressLog: '',
        result: '',
        createdAt: '2026-12-18T12:00:00Z',
        updatedAt: '2026-12-20T12:00:00Z',
      },
    ],
    books: [],
    customHabits: [
      {
        id: 'h1',
        title: 'Hydrate',
        category: 'Health',
        targetPerWeek: 7,
        accent: 'teal',
        createdAt: '2026-12-01T00:00:00Z',
      },
    ],
    habitLogs: {
      '2026-12-19': ['h1'],
      '2026-12-20': ['h1'],
    },
    dateKeys,
  });

  const dec20 = map.get('2026-12-20')!;
  assert.equal(dec20.tasksCompleted, 1);
  assert.equal(dec20.routineCompleted, 1);
  assert.equal(dec20.journalWritten, true);
  assert.equal(dec20.goalUpdates, 1);
  assert.deepEqual(dec20.habitsCompleted, ['h1']);
  // 1 (task) + 2 (journal) + 2 (goal) + 1 (habit) = 6 -> intensity 4
  assert.equal(dec20.totalScore, 6);
  assert.equal(dec20.intensity, 4);

  const summary = computeConsistencySummary(map, dateKeys, '2026-12-20');
  assert.equal(summary.totalActiveDays, 2);
  assert.equal(summary.currentStreak, 2);
  assert.equal(summary.longestStreak, 2);
});

test('habit toggle, streak, weekly count, and week column grouping work accurately', () => {
  let logs = toggleHabitLogEntry({}, 'h1', '2026-12-20');
  logs = toggleHabitLogEntry(logs, 'h1', '2026-12-19');
  logs = toggleHabitLogEntry(logs, 'h1', '2026-12-18');
  logs = toggleHabitLogEntry(logs, 'h1', '2026-12-16');

  assert.equal(getCustomHabitStreak(logs, 'h1', '2026-12-20'), 3);
  assert.equal(getHabitWeeklyDoneCount(logs, 'h1', '2026-12-20'), 4);

  // Toggling off removes empty date keys cleanly
  logs = toggleHabitLogEntry(logs, 'h1', '2026-12-20');
  assert.equal(logs['2026-12-20'], undefined);
  assert.equal(getCustomHabitStreak(logs, 'h1', '2026-12-20'), 2);

  const weeks = groupDateKeysIntoWeeks(buildDateKeyRange('2026-12-20', 14));
  assert.ok(weeks.length >= 2);
  assert.ok(weeks.every((col) => col.length === 7));
});
