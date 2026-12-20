import {
  CustomHabit,
  HabitLogMap,
  MentalModelCard,
  VisionCard,
} from '../types';
import { getJournalDateKey, shiftJournalDateKey } from '../utils/brainLogic';

const TODAY_KEY = getJournalDateKey();

export const SAMPLE_CUSTOM_HABITS: CustomHabit[] = [
  {
    id: 'hab-sample-meditation',
    title: '10 min silent stillness',
    category: 'Mindset',
    targetPerWeek: 7,
    accent: 'amber',
    linkedGoalId: 'goal-sample-endurance',
    createdAt: '2026-11-01T07:00:00.000Z',
    isSample: true,
  },
  {
    id: 'hab-sample-hydrate',
    title: 'Morning water & sunlight',
    category: 'Health',
    targetPerWeek: 6,
    accent: 'teal',
    linkedGoalId: 'goal-sample-endurance',
    createdAt: '2026-11-01T07:00:00.000Z',
    isSample: true,
  },
  {
    id: 'hab-sample-writing',
    title: 'Write 200 focused words',
    category: 'Creativity',
    targetPerWeek: 5,
    accent: 'indigo',
    linkedGoalId: 'goal-sample-newsletter',
    createdAt: '2026-11-05T07:00:00.000Z',
    isSample: true,
  },
];

function buildSampleHabitLogs(): HabitLogMap {
  const logs: HabitLogMap = {};
  // Seed a realistic, calm 42-day pattern ending today (not fake perfection)
  const patterns: Record<string, number[]> = {
    'hab-sample-meditation': [0, 1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, 15, 17, 18, 20, 21, 22, 24, 25, 28, 29, 30, 33, 35, 36, 39, 41],
    'hab-sample-hydrate': [0, 1, 2, 3, 5, 6, 7, 9, 10, 12, 13, 14, 16, 17, 19, 21, 22, 23, 26, 27, 29, 31, 32, 34, 37, 38, 40],
    'hab-sample-writing': [1, 2, 4, 5, 7, 8, 10, 11, 14, 15, 18, 19, 21, 23, 25, 26, 29, 32, 34, 36],
  };

  for (const [habitId, offsets] of Object.entries(patterns)) {
    for (const daysAgo of offsets) {
      const key = shiftJournalDateKey(TODAY_KEY, -daysAgo);
      if (!logs[key]) logs[key] = [];
      if (!logs[key].includes(habitId)) {
        logs[key].push(habitId);
      }
    }
  }
  return logs;
}

export const SAMPLE_HABIT_LOGS: HabitLogMap = buildSampleHabitLogs();

export const SAMPLE_VISION_CARDS: VisionCard[] = [
  {
    id: 'vis-sample-newsletter',
    title: 'Calm Design Newsletter',
    affirmation:
      'My writing brings clarity and quiet focus to curious builders every Sunday morning.',
    category: 'Career',
    visualKind: 'artwork',
    artworkKey: 'study-desk',
    linkedGoalId: 'goal-sample-newsletter',
    order: 0,
    createdAt: '2026-11-12T09:00:00.000Z',
    isSample: true,
  },
  {
    id: 'vis-sample-stillness',
    title: 'Grounded Morning Energy',
    affirmation:
      'I begin every day unhurried, steady in breath, and centered in my own direction.',
    category: 'Health',
    visualKind: 'artwork',
    artworkKey: 'sunrise-ridge',
    linkedGoalId: 'goal-sample-endurance',
    order: 1,
    createdAt: '2026-11-18T07:00:00.000Z',
    isSample: true,
  },
  {
    id: 'vis-sample-strategy',
    title: 'Strategic Clarity',
    affirmation:
      'I respond to complex decisions with calm principles instead of passing urgency.',
    category: 'Mindset',
    visualKind: 'artwork',
    artworkKey: 'compass-notebook',
    linkedGoalId: 'goal-sample-strategy',
    order: 2,
    createdAt: '2026-11-22T10:00:00.000Z',
    isSample: true,
  },
  {
    id: 'vis-sample-horizon',
    title: 'Spacious Focus & Peace',
    affirmation:
      'I protect long stretches of deep attention and trust consistent compounding over haste.',
    category: 'Creativity',
    visualKind: 'artwork',
    artworkKey: 'coastal-horizon',
    order: 3,
    createdAt: '2026-11-28T08:00:00.000Z',
    isSample: true,
  },
  {
    id: 'vis-sample-space',
    title: 'Ordered Environment',
    affirmation:
      'Everything around me supports thoughtful work, clear thinking, and restorative rest.',
    category: 'Wealth',
    visualKind: 'artwork',
    artworkKey: 'architecture-focus',
    order: 4,
    createdAt: '2026-12-03T08:00:00.000Z',
    isSample: true,
  },
  {
    id: 'vis-sample-affirmation',
    title: 'Quiet Consistency',
    affirmation:
      'Small honest repetitions each day build results that willpower alone never could.',
    category: 'Mindset',
    visualKind: 'typographic',
    typoTheme: 'teal',
    order: 5,
    createdAt: '2026-12-08T08:00:00.000Z',
    isSample: true,
  },
];

export const SAMPLE_MENTAL_MODELS: MentalModelCard[] = [
  {
    id: 'mm-sample-nishkama',
    kind: 'verse',
    title: 'Focus on Action, Release the Outcome',
    body: 'You have a right to perform your prescribed duty, but you are not entitled to the fruits of action.',
    applyPrompt:
      'Before a high-stakes meeting or launch, list the 2 actions fully inside your control and let go of rehearsing others’ reactions.',
    sourceLabel: 'Bhagavad Gita 2.47',
    sourceType: 'gita',
    tags: ['philosophy', 'focus', 'equanimity'],
    favorite: true,
    reviewCount: 2,
    lastReviewedAt: shiftJournalDateKey(TODAY_KEY, -3) + 'T07:30:00.000Z',
    createdAt: '2026-11-05T07:00:00.000Z',
    isSample: true,
  },
  {
    id: 'mm-sample-inversion',
    kind: 'mental-model',
    title: 'Inversion (Avoid Stupidity First)',
    body: 'Instead of asking only how to guarantee success, ask what would reliably ruin this plan—then systematically remove those failure modes.',
    applyPrompt:
      'When planning a week or new project, write down 3 ways it could stall and put one guardrail against each.',
    sourceLabel: 'Charlie Munger / Stoic Strategy',
    sourceType: 'custom',
    tags: ['mental-model', 'strategy', 'decisions'],
    favorite: true,
    reviewCount: 1,
    lastReviewedAt: shiftJournalDateKey(TODAY_KEY, -5) + 'T18:00:00.000Z',
    createdAt: '2026-11-10T09:00:00.000Z',
    isSample: true,
  },
  {
    id: 'mm-sample-art-of-war',
    kind: 'principle',
    title: 'Win Through Positioning Before Battle',
    body: 'Victorious strategists win first and then go to battle; defeated strategists go to battle first and then seek to win.',
    applyPrompt:
      'Spend 15 minutes clarifying leverage, timing, and constraints before committing heavy execution effort.',
    sourceLabel: 'The Art of War — Sun Tzu',
    sourceType: 'book',
    tags: ['war-strategy', 'preparation', 'leverage'],
    favorite: false,
    reviewCount: 0,
    createdAt: '2026-11-14T11:00:00.000Z',
    isSample: true,
  },
  {
    id: 'mm-sample-identity-habits',
    kind: 'principle',
    title: 'Identity-Based Habits',
    body: 'Every action you take is a vote for the type of person you wish to become. Small wins build believable evidence.',
    applyPrompt:
      'Shrink a skipped habit to a 2-minute version today so the identity vote stays unbroken.',
    sourceLabel: 'Atomic Habits — James Clear',
    sourceType: 'book',
    tags: ['self-improvement', 'habits', 'consistency'],
    favorite: true,
    reviewCount: 1,
    lastReviewedAt: shiftJournalDateKey(TODAY_KEY, -2) + 'T08:00:00.000Z',
    createdAt: '2026-11-19T08:00:00.000Z',
    isSample: true,
  },
  {
    id: 'mm-sample-as-a-man',
    kind: 'quote',
    title: 'Inner State Shapes Outer Choices',
    body: 'A person is literally what they think; their character is the complete sum of all their thoughts.',
    applyPrompt:
      'Notice one recurring self-limiting thought in your journal today and rewrite it as a calm, constructive principle.',
    sourceLabel: 'As a Man Thinketh — James Allen',
    sourceType: 'book',
    tags: ['law-of-attraction', 'mindset', 'clarity'],
    favorite: false,
    reviewCount: 0,
    createdAt: '2026-11-26T09:00:00.000Z',
    isSample: true,
  },
  {
    id: 'mm-sample-second-order',
    kind: 'mental-model',
    title: 'Second-Order Thinking',
    body: 'Always ask “And then what?” Immediate rewards often carry hidden downstream costs, while disciplined choices compound quietly.',
    applyPrompt:
      'Before saying yes to a new commitment, trace its likely effect on your energy and calendar 30 days from now.',
    sourceLabel: 'Strategic Decision Making',
    sourceType: 'custom',
    tags: ['mental-model', 'strategy', 'time'],
    favorite: false,
    reviewCount: 0,
    createdAt: '2026-12-02T14:00:00.000Z',
    isSample: true,
  },
];
