import {
  MentalModelCard,
  MentalModelKind,
  VisionArtworkKey,
  VisionCard,
  VisionCategory,
} from '../types';

export const VISION_CATEGORIES: VisionCategory[] = [
  'Career',
  'Health',
  'Wealth',
  'Mindset',
  'Relationships',
  'Creativity',
];

export const MENTAL_MODEL_KIND_META: Record<
  MentalModelKind,
  { label: string; plural: string; textClass: string }
> = {
  'mental-model': {
    label: 'Mental Model',
    plural: 'Mental Models',
    textClass: 'text-teal-700 dark:text-teal-300',
  },
  principle: {
    label: 'Principle',
    plural: 'Principles',
    textClass: 'text-indigo-700 dark:text-indigo-300',
  },
  quote: {
    label: 'Quote',
    plural: 'Quotes',
    textClass: 'text-slate-700 dark:text-slate-300',
  },
  verse: {
    label: 'Gita Verse',
    plural: 'Verses',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
};

export function createVisionCard(input: {
  title: string;
  affirmation: string;
  category: VisionCategory;
  visualKind: 'artwork' | 'upload' | 'typographic';
  artworkKey?: VisionArtworkKey;
  customImageDataUrl?: string;
  typoTheme?: 'teal' | 'amber' | 'slate' | 'indigo' | 'emerald';
  linkedGoalId?: string;
  order: number;
}): VisionCard {
  return {
    id: `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    affirmation: input.affirmation.trim(),
    category: input.category,
    visualKind: input.visualKind,
    artworkKey: input.visualKind === 'artwork' ? input.artworkKey ?? 'sunrise-ridge' : undefined,
    customImageDataUrl:
      input.visualKind === 'upload' ? input.customImageDataUrl : undefined,
    typoTheme: input.visualKind === 'typographic' ? input.typoTheme ?? 'teal' : undefined,
    linkedGoalId: input.linkedGoalId || undefined,
    order: input.order,
    createdAt: new Date().toISOString(),
  };
}

export function createMentalModelCard(input: {
  kind: MentalModelKind;
  title: string;
  body: string;
  applyPrompt?: string;
  sourceLabel?: string;
  sourceType?: 'book' | 'gita' | 'note' | 'custom';
  sourceNoteId?: string;
  tags?: string[];
  favorite?: boolean;
}): MentalModelCard {
  const cleanTags = Array.from(
    new Set(
      (input.tags ?? [])
        .map((t) => t.replace(/^#+/, '').trim().toLowerCase())
        .filter(Boolean)
    )
  );
  return {
    id: `mm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    kind: input.kind,
    title: input.title.trim(),
    body: input.body.trim(),
    applyPrompt: input.applyPrompt?.trim() ?? '',
    sourceLabel: input.sourceLabel?.trim() ?? '',
    sourceType: input.sourceType ?? 'custom',
    sourceNoteId: input.sourceNoteId,
    tags: cleanTags,
    favorite: Boolean(input.favorite),
    reviewCount: 0,
    createdAt: new Date().toISOString(),
  };
}

export function filterMentalModels(
  cards: MentalModelCard[],
  options: {
    query?: string;
    kind?: MentalModelKind | 'all';
    favoritesOnly?: boolean;
    tag?: string | 'all';
  }
): MentalModelCard[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const kind = options.kind ?? 'all';
  const tag = options.tag ?? 'all';

  return cards.filter((card) => {
    if (kind !== 'all' && card.kind !== kind) return false;
    if (options.favoritesOnly && !card.favorite) return false;
    if (tag !== 'all' && !card.tags.includes(tag)) return false;
    if (q) {
      const hay = `${card.title} ${card.body} ${card.applyPrompt} ${card.sourceLabel} ${card.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Picks a fresh Daily Draw card prioritizing lower review counts and excluding
 * `excludeId` when multiple cards exist. Deterministic when `seed` is passed.
 */
export function pickDailyDrawCard(
  cards: MentalModelCard[],
  excludeId?: string | null,
  seed?: number
): MentalModelCard | null {
  if (cards.length === 0) return null;
  if (cards.length === 1) return cards[0];

  const candidates = excludeId ? cards.filter((c) => c.id !== excludeId) : cards;
  const pool = candidates.length > 0 ? candidates : cards;

  // Prefer cards in the lower half of reviewCount so fresh insights surface regularly
  const sorted = [...pool].sort(
    (a, b) => a.reviewCount - b.reviewCount || (a.lastReviewedAt ?? '').localeCompare(b.lastReviewedAt ?? '')
  );
  const topSliceSize = Math.max(1, Math.ceil(sorted.length * 0.6));
  const freshPool = sorted.slice(0, topSliceSize);

  const rand =
    typeof seed === 'number'
      ? Math.abs(Math.sin(seed * 9301 + 49297)) % 1
      : Math.random();
  const idx = Math.floor(rand * freshPool.length);
  return freshPool[idx] ?? freshPool[0];
}

/**
 * Formats a Mental Model / Quote card cleanly for appending to Daily Journal reflections.
 */
export function formatWisdomForJournal(card: MentalModelCard): string {
  const source = card.sourceLabel ? ` — ${card.sourceLabel}` : '';
  const prompt = card.applyPrompt ? `\n*Apply today:* ${card.applyPrompt}` : '';
  return `> **${card.title}**: “${card.body}”${source}${prompt}`;
}

/**
 * Checks whether an equivalent Wisdom Deck entry already exists (prevents duplicates from
 * repeated clicks on "Save to Wisdom Deck" inside books or Gita verses).
 */
export function findDuplicateWisdomCard(
  cards: MentalModelCard[],
  body: string,
  sourceLabel?: string
): MentalModelCard | undefined {
  const normBody = body.trim().toLowerCase();
  const normSource = (sourceLabel ?? '').trim().toLowerCase();
  return cards.find(
    (c) =>
      c.body.trim().toLowerCase() === normBody &&
      (!normSource || c.sourceLabel.trim().toLowerCase() === normSource)
  );
}

/**
 * Collects unique tags across the Wisdom Deck ordered by frequency then alpha.
 */
export function getWisdomTagsWithCounts(
  cards: MentalModelCard[]
): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const c of cards) {
    for (const tag of c.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
