import { GoalItem } from '../types';

export const SAMPLE_GOALS: GoalItem[] = [
  {
    id: 'goal-sample-newsletter',
    title: 'Publish 12 Issues of Calm Design Newsletter',
    area: 'Side Business',
    targetDate: '2027-03-31',
    status: 'active',
    vision:
      'Build a calm, deeply thoughtful weekly publication that turns my reading and note-taking into essays that genuinely help 1,000 curious builders think more clearly.',
    visualization:
      'It is Sunday morning. Tea is warm beside my laptop. I press publish on Issue 12 with steady focus and joy—not chasing viral clicks, simply sharing distilled craft. Readers reply telling me a single paragraph shifted how they approached their week.',
    progressPercent: 50,
    milestones: [
      { id: 'ms-nl-1', label: 'Finalize clean landing page and signup flow', done: true },
      { id: 'ms-nl-2', label: 'Publish Issue 01 on digital calm and attention', done: true },
      { id: 'ms-nl-3', label: 'Build a backlog of 6 essay outlines in VisualBrain', done: false },
      { id: 'ms-nl-4', label: 'Reach 12 consistent weekly issues without missing a week', done: false },
    ],
    progressLog:
      'Drafting Issue 02 using highlights from Building a Second Brain and Attention as a Finite Resource. Keeping writing blocks strictly 90 minutes before noon.',
    result: '',
    createdAt: '2026-11-10T09:00:00.000Z',
    updatedAt: '2026-12-18T09:00:00.000Z',
    isSample: true,
  },
  {
    id: 'goal-sample-endurance',
    title: 'Build Calm Morning Stillness & Endurance Ritual',
    area: 'Health & Spiritual',
    targetDate: '2027-02-28',
    status: 'active',
    vision:
      'Wake up grounded, energized, and mentally unhurried—combining one Bhagavad Gita reflection, quiet breathwork, and steady Zone 2 movement so every day starts from clarity rather than urgency.',
    visualization:
      'I step outside at dawn with clear air and calm pulse. After returning, my mind feels spacious and decisive during deep work. Even busy afternoons feel lighter because my energy baseline is anchored.',
    progressPercent: 67,
    milestones: [
      { id: 'ms-en-1', label: 'Consistent 10-minute dawn stillness for 21 days', done: true },
      { id: 'ms-en-2', label: 'Three weekly Zone 2 runs logged comfortably', done: true },
      { id: 'ms-en-3', label: 'Maintain 7.5+ hours of sleep consistency for 30 days', done: false },
    ],
    progressLog:
      'Energy has climbed noticeably over the past two weeks. Reading one Gita verse on app open keeps my intention centered before touching messages.',
    result: '',
    createdAt: '2026-11-18T07:30:00.000Z',
    updatedAt: '2026-12-17T07:30:00.000Z',
    isSample: true,
  },
  {
    id: 'goal-sample-strategy',
    title: 'Synthesize Foundational Strategy & Mindset Books',
    area: 'Learning',
    targetDate: '2026-12-15',
    status: 'achieved',
    vision:
      'Connect ancient wisdom, self-mastery, and strategic thinking into a single personal playbook of mental models I can apply to real decisions.',
    visualization:
      'When facing a tough decision at work or in life, I feel calm and prepared—pulling instantly from clear principles rather than reacting impulsively.',
    progressPercent: 100,
    milestones: [
      { id: 'ms-st-1', label: 'Complete Deep Work and capture key takeaways', done: true },
      { id: 'ms-st-2', label: 'Cross-link book notes inside the knowledge graph', done: true },
    ],
    progressLog:
      'Completed final synthesis linking Deep Work, Meditations, and The Art of War concepts into weekly Sunday reviews.',
    result:
      'Created a calm, actionable decision checklist I now review before major projects. Less noise, clearer priorities, and noticeably stronger follow-through.',
    createdAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-12-15T18:00:00.000Z',
    isSample: true,
  },
];
