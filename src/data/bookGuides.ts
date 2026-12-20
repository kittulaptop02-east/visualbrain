import { BookItem } from '../types';

export interface BookGuide {
  coreThesis: string;
  keyLessons: string[];
  practicePrompt: string;
  gutenbergId?: number;
  externalFreeUrl?: string;
  externalFreeLabel?: string;
}

export const BOOK_GUIDES: Record<string, BookGuide> = {
  // ── Self-Improvement (12) ──────────────────────────────────────────────────
  'bk-si-1': {
    coreThesis:
      'You do not rise to the level of your goals; you fall to the level of your systems. Small 1% daily improvements compound into remarkable identity shifts.',
    keyLessons: [
      'Focus on identity-based habits: decide the type of person you want to become, then prove it with small daily wins.',
      'Use the Four Laws of Behavior Change: make good habits Obvious, Attractive, Easy, and Satisfying.',
      'Shape your environment so positive cues are effortless to see and friction blocks distractions.',
      'Use the Two-Minute Rule to scale any ambitious habit down to a tiny, unmissable starting action.',
    ],
    practicePrompt:
      'Pick one habit you want to reinforce this week. Shrink it to two minutes and attach it right after an existing morning routine.',
  },
  'bk-si-2': {
    coreThesis:
      'Lasting effectiveness grows from inside out—building personal character, proactive ownership, and win-win relationships rooted in timeless principles.',
    keyLessons: [
      'Be Proactive: widen your Circle of Influence instead of reacting emotionally to things outside your control.',
      'Begin with the End in Mind: define your personal values and vision before climbing the ladder.',
      'Put First Things First: protect Quadrant II (important, not urgent) work like planning, learning, and health.',
      'Seek First to Understand, Then to Be Understood—deep listening unlocks genuine trust and synergy.',
    ],
    practicePrompt:
      'Write down one important, non-urgent activity you have been postponing and block 45 uninterrupted minutes for it tomorrow.',
  },
  'bk-si-3': {
    coreThesis:
      'The ability to perform distraction-free, cognitively demanding focus is becoming simultaneously rarer and far more valuable.',
    keyLessons: [
      'Schedule recurring deep-work blocks directly on your calendar rather than squeezing focus into leftover time.',
      'Separate shallow logistics (email, chat, admin) into fixed batches so they cannot fracture deep thinking.',
      'Embrace boredom and train your attention muscle instead of reaching for your phone during every pause.',
      'Close each workday with a clear shutdown ritual so your mind recovers completely for the next session.',
    ],
    practicePrompt:
      'Protect one 60-to-90-minute block tomorrow with notifications off, one single objective, and zero tab switching.',
  },
  'bk-si-4': {
    coreThesis:
      'Beliefs about whether ability is fixed or developable fundamentally shape how we handle challenges, criticism, and effort.',
    keyLessons: [
      'Replace “I am bad at this” with “I have not mastered this yet” to shift from judgment to learning.',
      'Praise strategy, persistence, and process rather than raw talent or effortless wins.',
      'Treat constructive feedback as diagnostic information about your approach, not a verdict on your worth.',
      'Notice moments where the urge to look smart stops you from attempting harder, higher-growth problems.',
    ],
    practicePrompt:
      'Identify one challenge you avoided recently. Write down three concrete strategies you could test over the next seven days.',
  },
  'bk-si-5': {
    coreThesis:
      'Even when circumstances cannot be changed, humans retain the ultimate freedom to choose their attitude and find meaning through purpose, love, and courage.',
    keyLessons: [
      'Between stimulus and response lies a space—in that space lives your freedom to choose how to act.',
      'Meaning is discovered in three ways: creating meaningful work, deeply loving another, and facing unavoidable hardship with dignity.',
      'Stop asking what you expect from life and ask what life is asking of you right now.',
      'Self-transcendence—serving something larger than ego—creates resilience that comfort alone cannot build.',
    ],
    practicePrompt:
      'What single responsibility or creative contribution gives your current week the strongest sense of meaning?',
  },
  'bk-si-6': {
    coreThesis:
      'Most people tap only a fraction of their real capacity; voluntary discomfort and total accountability dismantle mental excuses.',
    keyLessons: [
      'Face the Accountability Mirror honestly: write down real gaps without blaming luck, history, or others.',
      'Remember the 40% Rule: when your mind says you are completely spent, significant reserve energy usually remains.',
      'Build a mental “Cookie Jar” of past hard-won victories to draw strength during difficult moments.',
      'Callous the mind through consistent small acts of discipline done even when motivation is absent.',
    ],
    practicePrompt:
      'Name one small discomfort or overdue task you have been negotiating with yourself—complete it cleanly today.',
  },
  'bk-si-7': {
    coreThesis:
      'Most psychological suffering comes from compulsive identification with past regrets or future anxieties instead of resting in present awareness.',
    keyLessons: [
      'You are the awareness observing your thoughts, not the constant voice running in your head.',
      'Separate practical clock time (planning appointments) from psychological time (replaying worries).',
      'Accept the present moment as it is before deciding on clear, grounded action—resistance amplifies stress.',
      'Use sensory anchors—breath, sound, or body awareness—to step immediately back into stillness.',
    ],
    practicePrompt:
      'Set three calm check-ins today: pause for 30 seconds, feel your breath and hands, and drop the mental commentary.',
  },
  'bk-si-8': {
    coreThesis:
      'Less, but better: disciplined focus on the vital few beats trying to do everything and stretching your impact thin.',
    keyLessons: [
      'Trade “I have to” for “I choose to,” recognizing you always own your priorities.',
      'Apply extreme selectivity: if an opportunity is not a clear yes, treat it as a calm, polite no.',
      'Create buffers for thinking, reading, and unexpected friction instead of overpacking your schedule.',
      'Remove one small obstacle blocking your most essential work rather than forcing extra hours.',
    ],
    practicePrompt:
      'Review your active commitments and pick one low-value task or obligation you can gracefully drop or simplify this week.',
  },
  'bk-si-9': {
    coreThesis:
      'Instead of endlessly optimizing tasks, design each day around one deliberate Highlight worth remembering.',
    keyLessons: [
      'Choose a single daily Highlight grounded in urgency, satisfaction, or joy—and protect time for it.',
      'Use Laser tactics: redesign your phone and remove default “infinity pools” that silently drain hours.',
      'Energize your brain with simple biological basics: daily walking, real food, calm sleep, and morning light.',
      'Reflect briefly each evening: did today’s Highlight happen, and which tactic helped most?',
    ],
    practicePrompt:
      'Before checking messages tomorrow morning, write down your single 60-minute Highlight for the day.',
  },
  'bk-si-10': {
    coreThesis:
      'Long-term mastery comes less from bursts of raw talent and far more from sustained passion plus perseverance over years.',
    keyLessons: [
      'Effort counts twice: talent × effort builds skill, and skill × effort builds achievement.',
      'Follow curiosity into genuine interest before expecting disciplined practice to stay enjoyable.',
      'Practice deliberately—target specific weak points with immediate feedback and full concentration.',
      'Connect daily effort to a broader purpose that serves people beyond yourself.',
    ],
    practicePrompt:
      'Pick one skill you care about deeply and design one 20-minute deliberate practice drill focused solely on your weakest sub-skill.',
  },
  'bk-si-11': {
    coreThesis:
      'Happiness grows not from avoiding struggle, but from choosing healthier problems and reserving your care for values you actually control.',
    keyLessons: [
      'Every meaningful achievement comes with its own struggle—choose the struggle you find worthwhile.',
      'Fault and responsibility differ: you may not be at fault for every setback, yet you own how you respond.',
      'Build identity around controllable values (honesty, craft, curiosity) instead of fragile external approval.',
      'Say no to trivial noise so your yes carries real weight.',
    ],
    practicePrompt:
      'List one worry that drains your attention today and ask honestly: does this align with my core values in five years?',
  },
  'bk-si-12': {
    coreThesis:
      'Following your deepest calling transforms you along the journey; the treasure often lies in the courage and wisdom gained while walking.',
    keyLessons: [
      'Listen for your Personal Legend—the quiet aspiration you genuinely wish to live out.',
      'Beginner’s luck opens the door; persistence and adaptability carry you across the desert.',
      'Fear of suffering is often heavier than the suffering itself when you take decisive action.',
      'Stay fully present where you stand—wisdom emerges through paying close attention to ordinary moments.',
    ],
    practicePrompt:
      'Write one bold, honest step toward a dream you have quietly shelved for “someday.”',
  },

  // ── Law of Attraction (12) ─────────────────────────────────────────────────
  'bk-loa-1': {
    coreThesis:
      'Definite purpose backed by burning desire, unwavering persistence, and focused action turns inner vision into tangible achievement.',
    keyLessons: [
      'Start with a crystal-clear, written definite chief aim rather than vague wishes.',
      'Reinforce belief daily through deliberate autosuggestion paired with concrete plans.',
      'Organize specialized knowledge and surround yourself with a supportive Mastermind circle.',
      'Refuse temporary defeat—persist until plans adapt and meet reality.',
    ],
    practicePrompt:
      'Write your single top goal in one clear sentence with a target date, plus the exact value you will give in return.',
  },
  'bk-loa-2': {
    coreThesis:
      'Your conscious mind chooses direction, while your habitual subconscious accepts what you repeatedly visualize and feel as true.',
    keyLessons: [
      'Feed the subconscious calm, constructive expectations—especially right before sleep and upon waking.',
      'Notice self-talk: repeated anxious rehearsals train your inner autopilot just as strongly as positive imagery.',
      'Pair peaceful visualization with gratitude so intention feels natural rather than forced.',
      'Release compulsive forcing; let clear intention guide steady, relaxed action.',
    ],
    practicePrompt:
      'Tonight before sleep, spend two quiet minutes rehearsing one calm, positive outcome for tomorrow.',
  },
  'bk-loa-3': {
    coreThesis:
      'Thoughts and emotional states act like magnets directing attention, choices, and energy toward what you consistently emphasize.',
    keyLessons: [
      'Practice the three-step cycle: Ask with clarity, Believe with calm certainty, and stay open to Receive.',
      'Gratitude immediately shifts emotional frequency from scarcity toward abundance.',
      'Visualization works best when you feel the warmth and relief of completion, not anxious lack.',
      'Protect your daily mental diet—consume inputs that elevate clarity and hope.',
    ],
    practicePrompt:
      'Write three specific things you are genuinely grateful for right now—one from yesterday, one about yourself, and one future vision.',
  },
  'bk-loa-4': {
    coreThesis:
      'Emotions serve as an internal guidance system signaling whether your thoughts are aligned with your deepest aspirations.',
    keyLessons: [
      'Use the Emotional Guidance Scale: aim gently for slightly better-feeling thoughts rather than forced leaps.',
      'Contrast (knowing what you do not want) clarifies exactly what you genuinely desire.',
      'Appreciation and curiosity lower resistance faster than self-criticism.',
      'Focus steadily on the feeling of your desired outcome while staying relaxed about exact timing.',
    ],
    practicePrompt:
      'When you catch yourself feeling stuck today, pause and reach for one slightly calmer, more hopeful framing.',
  },
  'bk-loa-5': {
    coreThesis:
      'Wealth and creative abundance grow through value creation, gratitude, and efficient daily action—never merely fighting over scarce scraps.',
    keyLessons: [
      'Hold a clear mental image of the life and contribution you intend to build.',
      'Practice sincere, continuous gratitude to keep perspective anchored in abundance.',
      'Always act in the “Certain Way”: give every person more value in use than you take in payment.',
      'Pair clear vision with decisive, efficient action in the present day—do not postpone today’s work.',
    ],
    practicePrompt:
      'Find one simple way to deliver noticeably higher quality or kindness in your main work today.',
    gutenbergId: 59844,
    externalFreeUrl: 'https://www.gutenberg.org/ebooks/59844',
    externalFreeLabel: 'Read free on Project Gutenberg',
  },
  'bk-loa-6': {
    coreThesis:
      'Character and circumstance mirror our dominant, habitual thoughts—mind is the quiet gardener shaping outer life.',
    keyLessons: [
      'Every thought kept alive becomes a seed; tend the mind with the same care you give a garden.',
      'Circumstance does not create character—it reveals it and invites growth.',
      'Serenity is the crowning jewel of self-mastery, born from long, patient control of impulse.',
      'Link lofty vision directly to disciplined purpose; idle wishing creates no movement.',
    ],
    practicePrompt:
      'Notice one recurring complaint in your inner monologue and gently rewrite it as a calm, empowering principle.',
    gutenbergId: 4507,
    externalFreeUrl: 'https://www.gutenberg.org/ebooks/4507',
    externalFreeLabel: 'Read free on Project Gutenberg',
  },
  'bk-loa-7': {
    coreThesis:
      'It is not merely what you repeat in words that shapes your mind, but the lived feeling state you accept as natural.',
    keyLessons: [
      'Consciousness is the soil; feeling is the force that impresses a seed into the subconscious.',
      'As you drift into sleep, assume the calm feeling of the wish fulfilled without tension.',
      'Watch reactions during ordinary moments—subtle inner moods reveal your active assumptions.',
      'Drop anxious checking for proof; rest gently in quiet confidence.',
    ],
    practicePrompt:
      'Close your eyes for 60 seconds and ask: “How would I quietly breathe and carry myself if this goal were already natural?”',
  },
  'bk-loa-8': {
    coreThesis:
      'Sustained concentration, mental stillness, and vivid visualization unlock inner clarity and creative problem-solving.',
    keyLessons: [
      'Train daily stillness first: sitting effortlessly calm for 15 minutes builds remarkable mental control.',
      'Move deliberately from clear thought → vivid mental image → constructive action.',
      'Inner harmony precedes outer harmony—order your attention before managing external demands.',
      'Consistency beats intensity: small daily mental exercises compound over 24 weeks.',
    ],
    practicePrompt:
      'Practice sitting completely still for 10 minutes while holding one clean, positive vision softly in awareness.',
    externalFreeUrl: 'https://archive.org/search?query=The+Master+Key+System+Charles+Haanel',
    externalFreeLabel: 'Find free editions on Internet Archive',
  },
  'bk-loa-9': {
    coreThesis:
      'Structured daily gratitude rewires perception, dissolving taking-things-for-granted into steady appreciation and clarity.',
    keyLessons: [
      'Write ten specific gratitudes each morning and state *why* each one matters.',
      'Extend gratitude to health, relationships, work, and small conveniences that quietly sustain you.',
      'Say “thank you” genuinely when receiving small moments of support or beauty.',
      'Close the day recalling the single best moment you experienced.',
    ],
    practicePrompt:
      'Open your Daily Journal today and add three concrete reasons you are grateful for something currently going well.',
  },
  'bk-loa-10': {
    coreThesis:
      'Calm mental imagery, clear intention, and short positive affirmations help align subconscious energy with conscious goals.',
    keyLessons: [
      'Clarify what you truly want across work, health, relationships, and inner growth.',
      'Relax body and breath first—imagination becomes far clearer when nervous energy settles.',
      'Use brief, believable present-tense affirmations paired with genuine warmth.',
      'Leave room for creative intuition and act smoothly when opportunities appear.',
    ],
    practicePrompt:
      'Open your Goals → Visualization section and write one calm, present-tense paragraph describing your ideal weekday morning.',
  },
  'bk-loa-11': {
    coreThesis:
      'Seven Hermetic principles—Mentalism, Correspondence, Vibration, Polarity, Rhythm, Cause & Effect, and Gender—offer a timeless symbolic lens on reality and mind.',
    keyLessons: [
      'Mentalism: attention and conscious awareness color every lived experience.',
      'Polarity: opposites belong to the same scale—calm courage and fear can be consciously shifted along degree.',
      'Rhythm: life moves in cycles; stay steady during ebbs rather than losing perspective.',
      'Cause & Effect: cultivate intentional causes today instead of blaming chance outcomes.',
    ],
    practicePrompt:
      'Notice one area of life moving through a slower cycle right now and practice steady patience instead of panic.',
    gutenbergId: 14209,
    externalFreeUrl: 'https://www.gutenberg.org/ebooks/14209',
    externalFreeLabel: 'Read free on Project Gutenberg',
  },
  'bk-loa-12': {
    coreThesis:
      'Modern manifesting blends clear vision with emotional healing, behavioral alignment, and steady trust—never passive wishful thinking.',
    keyLessons: [
      'Be crystal clear in your vision so your habits know what they are building toward.',
      'Remove fear and self-doubt by questioning old stories that no longer serve you.',
      'Align your behavior: act today like the calm, capable person you are stepping into.',
      'Practice gratitude without envy—celebrating others’ wins reinforces an abundance mindset.',
    ],
    practicePrompt:
      'Choose one small habit today that directly mirrors how your future self handles time, energy, or communication.',
  },

  // ── War Strategy (12) ──────────────────────────────────────────────────────
  'bk-ws-1': {
    coreThesis:
      'Supreme excellence consists of breaking resistance without needless battle—winning first through clarity, positioning, and restraint.',
    keyLessons: [
      'Know yourself and know the terrain: thorough preparation decides most contests before action starts.',
      'Preserve energy and avoid protracted conflict where attrition erodes everyone.',
      'Be adaptable like water—match your approach to the real shape of the problem, not rigid habit.',
      'Use speed, timing, and calm poise; never act solely out of anger or wounded pride.',
    ],
    practicePrompt:
      'Look at one stressful challenge this week: how could smarter preparation or timing solve it with half the friction?',
    gutenbergId: 132,
    externalFreeUrl: 'https://www.gutenberg.org/ebooks/132',
    externalFreeLabel: 'Read free on Project Gutenberg',
  },
  'bk-ws-2': {
    coreThesis:
      'Everyday strategy demands self-mastery first—thinking clearly under pressure, stepping back to see the whole board, and choosing indirect leverage.',
    keyLessons: [
      'Declare war on your own reactive impulses before trying to manage external rivals.',
      'Keep your mind fluid and present; avoid fighting today’s problem with yesterday’s formula.',
      'Pick battles selectively—know clearly when retreat or patience protects your larger goal.',
      'Understand timing and momentum so decisive action lands when conditions favor success.',
    ],
    practicePrompt:
      'Identify one situation where pausing for 24 hours gives you far more clarity and leverage than reacting right now.',
  },
  'bk-ws-3': {
    coreThesis:
      'True mastery blends disciplined technique with absolute calm perception—seeing clearly without fixation on a single detail.',
    keyLessons: [
      'Do nothing that is of no use: strip away ornamental noise from craft and execution.',
      'Perceive what cannot be immediately seen; observe patterns and rhythm across the whole situation.',
      'Maintain the same calm, centered spirit in intense pressure as in ordinary stillness.',
      'Master fundamental principles deeply across domains—they transfer everywhere.',
    ],
    practicePrompt:
      'Remove one unnecessary step from your most frequent workflow and perform the core craft with quiet precision.',
    externalFreeUrl: 'https://archive.org/search?query=The+Book+of+Five+Rings+Musashi',
    externalFreeLabel: 'Find free editions on Internet Archive',
  },
  'bk-ws-4': {
    coreThesis:
      'Plans always collide with friction, uncertainty, and chance; strong strategy stays clear on its overarching objective while adapting cleanly.',
    keyLessons: [
      'Expect “friction”—small delays and misunderstandings accumulate quickly in real execution.',
      'Accept the “fog” of incomplete information; build resilient decisions instead of waiting for perfection.',
      'Identify the true “center of gravity”—the single decisive leverage point supporting the system.',
      'Never confuse activity or tactics with the underlying strategic purpose.',
    ],
    practicePrompt:
      'Name the single biggest source of friction in your top project and build one simple buffer against it.',
    gutenbergId: 1946,
    externalFreeUrl: 'https://www.gutenberg.org/ebooks/1946',
    externalFreeLabel: 'Read free on Project Gutenberg',
  },
  'bk-ws-5': {
    coreThesis:
      'Wise leadership balances ethics, economics, alliances, and grounded intelligence—building durable institutions rather than relying on luck.',
    keyLessons: [
      'Strong governance rests on reliable information, clear incentives, and steady treasury.',
      'Evaluate relationships and alliances realistically with clear mutual benefit.',
      'Discipline your own habits and advisors first—personal integrity stabilizes larger ventures.',
      'Plan systematically across multiple horizons rather than reacting only to immediate crises.',
    ],
    practicePrompt:
      'Write down the three core resources (time, energy, focus) sustaining your life—are they allocated toward your highest priorities?',
    externalFreeUrl: 'https://archive.org/search?query=Arthashastra+Kautilya',
    externalFreeLabel: 'Find free editions on Internet Archive',
  },
  'bk-ws-6': {
    coreThesis:
      'See human behavior and leadership as they actually operate, combining decisive prudence with awareness of shifting fortune.',
    keyLessons: [
      'Distinguish clearly between how you wish things worked and how incentives actually shape outcomes.',
      'Balance boldness (virtù) with adaptability as external conditions (fortuna) shift.',
      'Build self-reliance on core strengths rather than depending entirely on borrowed favors.',
      'Value candid advisors who speak truth plainly over flatterers.',
    ],
    practicePrompt:
      'Identify one area where you are relying too heavily on hope instead of clear backup preparation.',
    gutenbergId: 1232,
    externalFreeUrl: 'https://www.gutenberg.org/ebooks/1232',
    externalFreeLabel: 'Read free on Project Gutenberg',
  },
  'bk-ws-7': {
    coreThesis:
      'Understanding historical patterns of influence helps you protect your boundaries, read hidden motives, and move with calm restraint.',
    keyLessons: [
      'Practice emotional control and say less than necessary—clarity and composure carry quiet authority.',
      'Focus attention on people’s actions and long-term patterns rather than flattering words.',
      'Plan all the way to the end before starting an ambitious move.',
      'Protect your reputation and focus energy where compounding trust matters most.',
    ],
    practicePrompt:
      'In your next important conversation, listen 70% of the time and respond concisely with calm curiosity.',
  },
  'bk-ws-8': {
    coreThesis:
      'Strategy is the evolving craft of creating power and leverage under shifting constraints—less about rigid scripts than continual adaptation.',
    keyLessons: [
      'Good strategy works with human psychology and alliances, not purely abstract math.',
      'Narrative and shared clarity rally people far more effectively than dry mandates.',
      'Unexpected turns are normal; treat strategy as an ongoing conversation with reality.',
      'Learn patterns from history without copying old plays blindly.',
    ],
    practicePrompt:
      'Summarize the core story behind your current main goal in two crisp sentences anyone could immediately grasp.',
  },
  'bk-ws-9': {
    coreThesis:
      'Real strategy is a concise kernel: an honest diagnosis of the obstacle, a guiding policy, and coherent concrete actions.',
    keyLessons: [
      'Do not confuse fluffy slogans, wishes, or long goal lists with actual strategy.',
      'Spend serious effort diagnosing the *true* bottleneck before proposing solutions.',
      'Choose a guiding policy that concentrates force where advantage is highest.',
      'Align everyday actions so they reinforce each other instead of scattering effort.',
    ],
    practicePrompt:
      'Write a 3-line strategy kernel for your top Goal: (1) Diagnosis, (2) Guiding policy, (3) First coherent action.',
  },
  'bk-ws-10': {
    coreThesis:
      'Graceful discernment, restraint, patience, and self-command turn intelligence into enduring practical wisdom.',
    keyLessons: [
      'Cultivate calm detachment—never let mood swings dictate important judgments.',
      'Pause before acting; timing multiplies the effect of even modest skill.',
      'Keep striving quietly for excellence without boasting or chasing constant applause.',
      'Guard your attention carefully and learn from wise minds rather than loud crowds.',
    ],
    practicePrompt:
      'Choose one deliberate moment today to keep calm silence when impulse urges an unnecessary reply.',
    externalFreeUrl: 'https://archive.org/search?query=The+Art+of+Worldly+Wisdom+Gracian',
    externalFreeLabel: 'Find free editions on Internet Archive',
  },
  'bk-ws-11': {
    coreThesis:
      'Wholehearted resolve in the present moment dissolves hesitation, fear, and half-hearted effort.',
    keyLessons: [
      'Meet important duties decisively without endless second-guessing.',
      'Speak with clarity and care; wasted words drain inner resolve.',
      'Treat daily setbacks as quiet training grounds for steadier character.',
      'Mastery requires patient, humble repetition long after novelty fades.',
    ],
    practicePrompt:
      'Pick one lingering decision you have postponed and commit cleanly to a clear course today.',
    externalFreeUrl: 'https://archive.org/search?query=Hagakure+Yamamoto+Tsunetomo',
    externalFreeLabel: 'Find free editions on Internet Archive',
  },
  'bk-ws-12': {
    coreThesis:
      'Self-awareness and empathy for human irrationality transform emotional friction into calm clarity and wiser relationships.',
    keyLessons: [
      'Question your own blind spots and emotional triggers before judging others.',
      'Observe non-verbal cues and long-term behavior to understand real motivations.',
      'Cultivate empathy without losing healthy skepticism and firm boundaries.',
      'Anchor decisions to long-term perspective instead of short-term ego.',
    ],
    practicePrompt:
      'Reflect on a recent minor disagreement and write down one genuine pressure the other person might have been carrying.',
  },
};

export function getBookGuide(book: BookItem): BookGuide {
  if (BOOK_GUIDES[book.id]) {
    return BOOK_GUIDES[book.id];
  }
  return {
    coreThesis: book.summary || 'Capture the core idea of this book as you read it.',
    keyLessons: [
      'Distill the author’s central argument in your own plain words.',
      'Highlight three concepts that connect directly to your existing notes in VisualBrain.',
      'Turn one practical insight into a concrete milestone inside your Goals section.',
    ],
    practicePrompt:
      'What single principle from this book can you test in a real-world experiment over the next seven days?',
  };
}
