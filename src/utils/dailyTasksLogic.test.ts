import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeDailyTaskStats,
  createDailyTask,
  formatMinutesLabel,
  formatTasksForJournalMarkdown,
  formatTimerClock,
  generateMissingRoutineTasks,
  getRolloverCandidates,
  getRoutineStreak,
  sortDailyTasks,
} from './dailyTasksLogic';

test('createDailyTask sets sensible defaults and routineKey when repeating daily', () => {
  const simple = createDailyTask({ title: '  Write draft  ', dateKey: '2026-12-20' });
  assert.equal(simple.title, 'Write draft');
  assert.equal(simple.priority, 'medium');
  assert.equal(simple.timeBlock, 'anytime');
  assert.equal(simple.completed, false);
  assert.equal(simple.routineKey, undefined);

  const routine = createDailyTask({
    title: 'Morning walk',
    dateKey: '2026-12-20',
    repeatDaily: true,
    estimateMinutes: 30,
  });
  assert.equal(routine.repeatDaily, true);
  assert.ok(routine.routineKey);
  assert.equal(routine.estimateMinutes, 30);
});

test('generateMissingRoutineTasks creates fresh unchecked instances without duplicating', () => {
  const routine = createDailyTask({
    title: 'Meditation',
    dateKey: '2026-12-19',
    repeatDaily: true,
    priority: 'high',
    timeBlock: 'morning',
  });
  const completedPrev = { ...routine, completed: true };

  const generated = generateMissingRoutineTasks([completedPrev], '2026-12-20');
  assert.equal(generated.length, 1);
  assert.equal(generated[0].dateKey, '2026-12-20');
  assert.equal(generated[0].completed, false);
  assert.equal(generated[0].routineKey, routine.routineKey);

  // Calling again with generated task present produces 0 duplicates
  const duplicateCheck = generateMissingRoutineTasks([completedPrev, ...generated], '2026-12-20');
  assert.equal(duplicateCheck.length, 0);

  // Does not generate backwards before routine existed
  const backwardCheck = generateMissingRoutineTasks([completedPrev], '2026-12-18');
  assert.equal(backwardCheck.length, 0);
});

test('getRolloverCandidates returns only incomplete non-recurring tasks from yesterday', () => {
  const yesterdayDone = {
    ...createDailyTask({ title: 'Done task', dateKey: '2026-12-19' }),
    completed: true,
  };
  const yesterdayRoutine = createDailyTask({
    title: 'Daily routine',
    dateKey: '2026-12-19',
    repeatDaily: true,
  });
  const yesterdayOpen = createDailyTask({ title: 'Unfinished task', dateKey: '2026-12-19' });
  const todaySameTitle = createDailyTask({ title: 'Already moved', dateKey: '2026-12-20' });
  const yesterdaySameTitle = createDailyTask({ title: 'Already moved', dateKey: '2026-12-19' });

  const candidates = getRolloverCandidates(
    [yesterdayDone, yesterdayRoutine, yesterdayOpen, todaySameTitle, yesterdaySameTitle],
    '2026-12-20'
  );
  assert.deepEqual(
    candidates.map((t) => t.title),
    ['Unfinished task']
  );
});

test('getRoutineStreak counts consecutive days ending today or yesterday', () => {
  const routineKey = 'rt-meditate';
  const make = (dateKey: string, completed: boolean) => ({
    ...createDailyTask({ title: 'Meditate', dateKey }),
    repeatDaily: true,
    routineKey,
    completed,
  });

  // 3-day streak including today
  assert.equal(
    getRoutineStreak(
      [make('2026-12-18', true), make('2026-12-19', true), make('2026-12-20', true)],
      routineKey,
      '2026-12-20'
    ),
    3
  );

  // Today still unchecked preserves streak from yesterday
  assert.equal(
    getRoutineStreak(
      [make('2026-12-18', true), make('2026-12-19', true), make('2026-12-20', false)],
      routineKey,
      '2026-12-20'
    ),
    2
  );

  // Gap breaks streak
  assert.equal(
    getRoutineStreak([make('2026-12-17', true), make('2026-12-20', true)], routineKey, '2026-12-20'),
    1
  );
});

test('sortDailyTasks orders incomplete, pinned, priority, and timeBlock cleanly', () => {
  const completedHigh = {
    ...createDailyTask({ title: 'Completed High', priority: 'high', timeBlock: 'morning' }),
    completed: true,
  };
  const lowEvening = createDailyTask({ title: 'Low Evening', priority: 'low', timeBlock: 'evening' });
  const highAfternoon = createDailyTask({
    title: 'High Afternoon',
    priority: 'high',
    timeBlock: 'afternoon',
  });
  const pinnedLow = createDailyTask({
    title: 'Pinned Low',
    priority: 'low',
    timeBlock: 'evening',
    pinned: true,
  });

  const sorted = sortDailyTasks([completedHigh, lowEvening, highAfternoon, pinnedLow]);
  assert.deepEqual(
    sorted.map((t) => t.title),
    ['Pinned Low', 'High Afternoon', 'Low Evening', 'Completed High']
  );
});

test('computeDailyTaskStats and formatting helpers compute accurate totals', () => {
  const a = { ...createDailyTask({ title: 'A', estimateMinutes: 45, pinned: true }), completed: true };
  const b = createDailyTask({ title: 'B', estimateMinutes: 30 });
  const stats = computeDailyTaskStats([a, b]);

  assert.equal(stats.total, 2);
  assert.equal(stats.completed, 1);
  assert.equal(stats.remaining, 1);
  assert.equal(stats.percent, 50);
  assert.equal(stats.plannedMinutes, 75);
  assert.equal(stats.remainingMinutes, 30);
  assert.equal(stats.pinnedCount, 1);

  assert.equal(formatMinutesLabel(45), '45m');
  assert.equal(formatMinutesLabel(60), '1h');
  assert.equal(formatMinutesLabel(90), '1h 30m');
  assert.equal(formatTimerClock(125), '02:05');

  const md = formatTasksForJournalMarkdown([a, b]);
  assert.equal(md, '- [ ] B\n- [x] A');
});
