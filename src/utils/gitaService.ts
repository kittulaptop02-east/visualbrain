import { GitaVerse } from '../types';

/**
 * Exact traditional verse count per chapter (1–18), totaling exactly 700 verses.
 */
export const GITA_CHAPTER_COUNTS: readonly number[] = [
  46, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78,
];

export const GITA_TOTAL_VERSES = 700;

export const GITA_CHAPTER_NAMES: readonly string[] = [
  'Arjuna Visada Yoga',
  'Sankhya Yoga',
  'Karma Yoga',
  'Jnana Karma Sanyasa Yoga',
  'Karma Sanyasa Yoga',
  'Dhyana Yoga',
  'Jnana Vijnana Yoga',
  'Akshara Brahma Yoga',
  'Raja Vidya Raja Guhya Yoga',
  'Vibhuti Yoga',
  'Visvarupa Darsana Yoga',
  'Bhakti Yoga',
  'Kshetra Kshetragna Vibhaga Yoga',
  'Guna Traya Vibhaga Yoga',
  'Purushottama Yoga',
  'Daivasura Sampad Vibhaga Yoga',
  'Sraddha Traya Vibhaga Yoga',
  'Moksha Sanyasa Yoga',
];

export const GITA_STORAGE_KEY = 'visualbrain_gita_v1';

export interface GitaProgressState {
  seenIndices: number[]; // 1..700
  currentIndex: number; // 1..700
  cache: Record<string, GitaVerse>; // keyed by "ch:sl"
}

/**
 * Minimal offline fallback verses so the Welcome Card always displays authentic wisdom
 * even if the user opens the app completely offline before any API fetch completes.
 */
const FALLBACK_VERSES: Record<string, GitaVerse> = {
  '2:47': {
    chapter: 2,
    verse: 47,
    globalIndex: 93,
    sanskrit: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥',
    transliteration: 'karmaṇy-evādhikāras te mā phaleṣu kadācana |\nmā karma-phala-hetur bhūr mā te saṅgo ’stv akarmaṇi ||',
    english: 'Thy right is to work only, but never with its fruits; let not the fruits of action be thy motive, nor let thy attachment be to inaction.',
    cachedAt: '2026-12-20T00:00:00.000Z',
    isFallback: true,
  },
  '6:5': {
    chapter: 6,
    verse: 5,
    globalIndex: 237,
    sanskrit: 'उद्धरेदात्मनात्मानं नात्मानमवसादयेत्।\nआत्मैव ह्यात्मनो बन्धुरात्मैव रिपुरात्मनः॥',
    transliteration: 'uddhared ātmanātmānaṁ nātmānam avasādayet |\nātmaiva hy ātmano bandhur ātmaiva ripur ātmanaḥ ||',
    english: 'Let a man lift himself by his own Self alone, and let him not lower himself; for this Self alone is the friend of oneself and this Self alone is the enemy of oneself.',
    cachedAt: '2026-12-20T00:00:00.000Z',
    isFallback: true,
  },
  '18:66': {
    chapter: 18,
    verse: 66,
    globalIndex: 688,
    sanskrit: 'सर्वधर्मान्परित्यज्य मामेकं शरणं व्रज।\nअहं त्वां सर्वपापेभ्यो मोक्षयिष्यामि मा शुचः॥',
    transliteration: 'sarva-dharmān parityajya mām ekaṁ śaraṇaṁ vraja |\nahaṁ tvāṁ sarva-pāpebhyo mokṣayiṣyāmi mā śucaḥ ||',
    english: 'Abandoning all duties, take refuge in Me alone; I will liberate thee from all sins; grieve not.',
    cachedAt: '2026-12-20T00:00:00.000Z',
    isFallback: true,
  },
};

/**
 * Converts a 1-based global index (1..700) into { chapter, verse }.
 */
export function indexToChapterVerse(globalIndex: number): { chapter: number; verse: number } {
  const clamped = ((Math.floor(globalIndex) - 1) % GITA_TOTAL_VERSES + GITA_TOTAL_VERSES) % GITA_TOTAL_VERSES + 1;
  let remaining = clamped;
  for (let chIdx = 0; chIdx < GITA_CHAPTER_COUNTS.length; chIdx++) {
    const count = GITA_CHAPTER_COUNTS[chIdx];
    if (remaining <= count) {
      return { chapter: chIdx + 1, verse: remaining };
    }
    remaining -= count;
  }
  return { chapter: 18, verse: 78 };
}

/**
 * Converts a { chapter, verse } pair back into a 1-based global index (1..700).
 */
export function chapterVerseToIndex(chapter: number, verse: number): number {
  const safeCh = Math.max(1, Math.min(18, Math.floor(chapter)));
  const maxVerse = GITA_CHAPTER_COUNTS[safeCh - 1];
  const safeVerse = Math.max(1, Math.min(maxVerse, Math.floor(verse)));
  let offset = 0;
  for (let i = 0; i < safeCh - 1; i++) {
    offset += GITA_CHAPTER_COUNTS[i];
  }
  return offset + safeVerse;
}

/**
 * Picks the next unseen verse index from 1..700 deterministically with optional seed,
 * resetting cleanly once all 700 verses have been visited.
 */
export function pickNextUnseenIndex(seenIndices: number[], seed?: number): number {
  const seen = new Set(seenIndices.filter((n) => n >= 1 && n <= GITA_TOTAL_VERSES));
  if (seen.size === 0) {
    // Start on BG 2.47 for an iconic first impression
    return 93;
  }
  const unseen: number[] = [];
  for (let i = 1; i <= GITA_TOTAL_VERSES; i++) {
    if (!seen.has(i)) unseen.push(i);
  }
  if (unseen.length === 0) {
    // Completed all 700! Start a fresh cycle from verse 1.
    return 1;
  }
  if (seed !== undefined) {
    const pos = Math.abs(Math.floor(seed)) % unseen.length;
    return unseen[pos];
  }
  const randPos = Math.floor(Math.random() * unseen.length);
  return unseen[randPos];
}

export function loadGitaProgress(): GitaProgressState {
  try {
    const raw = localStorage.getItem(GITA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GitaProgressState>;
      return {
        seenIndices: Array.isArray(parsed.seenIndices) ? parsed.seenIndices : [],
        currentIndex:
          typeof parsed.currentIndex === 'number' && parsed.currentIndex >= 1 && parsed.currentIndex <= GITA_TOTAL_VERSES
            ? parsed.currentIndex
            : 93,
        cache: parsed.cache && typeof parsed.cache === 'object' ? parsed.cache : {},
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return { seenIndices: [], currentIndex: 93, cache: {} };
}

export function saveGitaProgress(progress: GitaProgressState): void {
  try {
    localStorage.setItem(GITA_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getCachedOrFallbackVerse(
  chapter: number,
  verse: number,
  cache: Record<string, GitaVerse>
): GitaVerse | null {
  const key = `${chapter}:${verse}`;
  if (cache[key]) return cache[key];
  if (FALLBACK_VERSES[key]) return FALLBACK_VERSES[key];
  return null;
}

/**
 * Fetches a Bhagavad Gita verse from the public CORS-enabled Vedic Scriptures API
 * (no API key required) and caches it in localStorage for instant offline replay.
 */
export async function fetchGitaVerse(
  chapter: number,
  verse: number,
  existingCache: Record<string, GitaVerse> = {}
): Promise<GitaVerse> {
  const key = `${chapter}:${verse}`;
  const cached = existingCache[key];
  if (cached && !cached.isFallback) {
    return cached;
  }

  const globalIndex = chapterVerseToIndex(chapter, verse);

  try {
    const res = await fetch(`https://vedicscriptures.github.io/slok/${chapter}/${verse}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const sanskrit = typeof data.slok === 'string' ? data.slok.trim() : '';
    const transliteration = typeof data.transliteration === 'string' ? data.transliteration.trim() : '';
    // Prefer Swami Sivananda's clear English translation; gracefully fall back to other English commentators
    const rawEnglish =
      data.siva?.et?.trim() ||
      data.purohit?.et?.trim() ||
      data.gambir?.et?.trim() ||
      data.prabhu?.et?.trim() ||
      data.san?.et?.trim() ||
      '';
    const english = rawEnglish.replace(/^\d+\.\d+\s+/, '');
    const commentary = data.siva?.ec?.trim() || undefined;

    if (!sanskrit && !english) {
      throw new Error('Incomplete verse payload');
    }

    return {
      chapter,
      verse,
      globalIndex,
      sanskrit,
      transliteration,
      english,
      commentary,
      cachedAt: new Date().toISOString(),
      isFallback: false,
    };
  } catch {
    // Graceful offline fallback
    if (FALLBACK_VERSES[key]) return FALLBACK_VERSES[key];
    return FALLBACK_VERSES['2:47'];
  }
}
