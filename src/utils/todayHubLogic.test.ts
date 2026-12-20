import assert from 'node:assert/strict';
import test from 'node:test';
import { CustomHabit, DailyTask, GoalItem } from '../types';
import {
  computeTodayHubSnapshot,
  getTimeOfDayGreeting,
  getTodayPriorityTasks,
  viewSupportsNoteDetails,
} from './todayHubLogic';

test('viewSupportsNoteDetails enables right panel only for note-centric views', () => {
  assert.equal(viewSupportsNoteDetails('graph'), true);
  assert.equal(viewSupportsNoteDetails('canvas'), true);
  assert.equal(viewSupportsNoteDetails('list'), true);
  assert.equal(viewSupportsNoteDetails('editor'), true);
  assert.equal(viewSupportsNoteDetails('journal'), true);

  assert.equal(viewSupportsNoteDetails('today'), false);
  assert.equal(viewSupportsNoteDetails('tasks'), false);
  assert.equal(viewSupportsNoteDetails('consistency'), false);
  assert.equal(viewSupportsNoteDetails('goals'), false);
  assert.equal(viewSupportsNoteDetails('vision'), false);
  assert.equal(viewSupportsNoteDetails('models'), false);
  assert.equal(viewSupportsNoteDetails('library'), false);
  assert.equal(viewSupportsNoteDetails('insights'), false);
});

test('getTimeOfDayGreeting maps hours to calm day-part greetings', () => {
  assert.equal(getTimeOfDayGreeting(6), 'Good morning');
  assert.equal(getTimeOfDayGreeting(11), 'Good morning');
  assert.equal(getTimeOfDayGreeting(12), 'Good afternoon');
  assert.equal(getTimeOfDayGreeting(16), 'Good afternoon');
  assert.equal(getTimeOfDayGreeting(17), 'Good evening');
  assert.equal(getTimeOfDayGreeting(22), 'Good evening');
});

test('getTodayPriorityTasks sorts incomplete prioritized tasks first and respects limit', () => {
  const tasks: DailyTask[] = [
    {
      id: 't1',
      title: 'Done morning walk',
      dateKey: '2026-12-20',
      completed: true,
      priority: 'high',
      timeBlock: 'morning',
      area: 'Health',
      pinned: true,
      repeatDaily: false,
      createdAt: '2026-12-20T07:00:00Z',
    },
    {
      id: 't2',
      title: 'Ship landing draft',
      dateKey: '2026-12-20',
      completed: false,
      priority: 'high',
      timeBlock: 'morning',
      area: 'Work',
      pinned: true,
      repeatDaily: false,
      createdAt: '2026-12-20T07:05:00Z',
    },
    {
      id: 't3',
      title: 'Yesterday task',
      dateKey: '2026-12-19',
      completed: false,
      priority: 'high',
      timeBlock: 'morning',
      area: 'Work',
      pinned: false,
      repeatDaily: false,
      createdAt: '2026-12-19T07:05:00Z',
    },
    {
      id: 't4',
      title: 'Read 15 pages',
      dateKey: '2026-12-20',
      completed: false,
      priority: 'medium',
      timeBlock: 'evening',
      area: 'Learning',
      pinned: false,
      repeatDaily: false,
      createdAt: '2026-12-20T07:10:00Z',
    },
  ];

  const result = getTodayPriorityTasks(tasks, '2026-12-20', 2);
  assert.equal(result.totalCount, 3);
  assert.equal(result.doneCount, 1);
  assert.equal(result.remainingCount, 1);
  assert.deepEqual(
    result.items.map((t) => t.id),
    ['t2', 't4']
  );
});

test('computeTodayHubSnapshot aggregates tasks, habits, streak, and active goals', () => {
  const habits: CustomHabit[] = [
    {
      id: 'h1',
      title: 'Stillness',
      category: 'Mindset',
      targetPerWeek: 7,
      accent: 'teal',
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'h2',
      title: 'Writing',
      category: 'Creativity',
      targetPerWeek: 5,
      accent: 'amber',
      createdAt: '2026-12-01T00:00:00Z',
    },
  ];
  const goals: GoalItem[] = [
    {
      id: 'g1',
      title: 'Newsletter',
      area: 'Career',
      status: 'active',
      vision: '',
      visualization: '',
      progressPercent: 60,
      milestones: [],
      progressLog: '',
      result: '',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'g2',
      title: 'Done Goal',
      area: 'Health',
      status: 'achieved',
      vision: '',
      visualization: '',
      progressPercent: 100,
      milestones: [],
      progressLog: '',
      result: '',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];

  const snap = computeTodayHubSnapshot({
    notes: [],
    dailyTasks: [
      {
        id: 't1',
        title: 'Task A',
        dateKey: '2026-12-20',
        completed: true,
        priority: 'high',
        timeBlock: 'morning',
        area: 'Work',
        pinned: false,
        repeatDaily: false,
        createdAt: '2026-12-20T07:00:00Z',
      },
      {
        id: 't2',
        title: 'Task B',
        dateKey: '2026-12-20',
        completed: false,
        priority: 'medium',
        timeBlock: 'afternoon',
        area: 'Work',
        pinned: false,
        repeatDaily: false,
        createdAt: '2026-12-20T07:00:00Z',
      },
    ],
    goals,
    books: [],
    customHabits: habits,
    habitLogs: {
      '2026-12-19': ['h1'],
      '2026-12-20': ['h1'],
    },
    todayKey: '2026-12-20',
  });

  assert.equal(snap.tasksDone, 1);
  assert.equal(snap.tasksTotal, 2);
  assert.equal(snap.habitsDone, 1);
  assert.equal(snap.habitsTotal, 2);
  assert.equal(snap.currentStreak, 2);
  assert.equal(snap.activeGoalsCount, 1);
  assert.equal(snap.avgGoalProgress, 60);
  assert.equal(snap.journalWritten, false);
});
