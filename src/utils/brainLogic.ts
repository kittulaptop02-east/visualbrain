import {
  ALL_NOTE_TYPES,
  ALL_PARA_FOLDERS,
  BrainState,
  CanvasArrow,
  CanvasCluster,
  DateFilter,
  GraphEdge,
  GraphFilter,
  GraphNode,
  InsightsData,
  Note,
  NoteType,
  ParaFolder,
} from '../types';

const WIKI_LINK_REGEX = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;

/**
 * Extracts unique trimmed wiki-link targets from note body markdown.
 */
export function extractWikiLinks(text: string): string[] {
  const seen = new Set<string>();
  const results: string[] = [];
  if (!text) return results;

  const regex = new RegExp(WIKI_LINK_REGEX.source, 'g');
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[1].trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      results.push(raw);
    }
  }
  return results;
}

/**
 * Parses comma-separated or #hashtag strings into clean lowercase unique tags.
 */
export function parseQuickCaptureTags(raw: string): string[] {
  if (!raw.trim()) return [];
  const seen = new Set<string>();
  const tags: string[] = [];
  raw
    .split(/[,\s]+/)
    .map((part) => part.replace(/^#+/, '').trim().toLowerCase())
    .filter((part) => part.length > 0 && part.length <= 32)
    .forEach((tag) => {
      if (!seen.has(tag)) {
        seen.add(tag);
        tags.push(tag);
      }
    });
  return tags;
}

/**
 * Builds a case-insensitive title -> Note lookup map.
 */
export function buildTitleMap(notes: Note[]): Map<string, Note> {
  const map = new Map<string, Note>();
  for (const note of notes) {
    map.set(note.title.trim().toLowerCase(), note);
  }
  return map;
}

/**
 * Returns outgoing linked notes referenced via [[Title]] in the target note's body.
 */
export function getOutgoingLinks(note: Note, allNotes: Note[]): {
  linked: Note[];
  unresolved: string[];
} {
  const titleMap = buildTitleMap(allNotes);
  const targets = extractWikiLinks(note.body);
  const linked: Note[] = [];
  const unresolved: string[] = [];

  for (const targetTitle of targets) {
    const found = titleMap.get(targetTitle.toLowerCase());
    if (found && found.id !== note.id) {
      linked.push(found);
    } else if (!found) {
      unresolved.push(targetTitle);
    }
  }
  return { linked, unresolved };
}

/**
 * Returns all notes that link TO the target note via [[Title]].
 */
export function getBacklinks(targetNote: Note, allNotes: Note[]): Note[] {
  const targetKey = targetNote.title.trim().toLowerCase();
  if (!targetKey) return [];
  return allNotes.filter((note) => {
    if (note.id === targetNote.id) return false;
    const links = extractWikiLinks(note.body);
    return links.some((link) => link.toLowerCase() === targetKey);
  });
}

/**
 * Finds notes that mention the target note's exact title in body text without wrapping it in [[...]].
 */
export function getUnlinkedMentions(targetNote: Note, allNotes: Note[]): Note[] {
  const title = targetNote.title.trim();
  if (title.length < 4) return [];
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i');
  const linkedBackIds = new Set(getBacklinks(targetNote, allNotes).map((n) => n.id));

  return allNotes.filter((note) => {
    if (note.id === targetNote.id) return false;
    if (linkedBackIds.has(note.id)) return false;
    return wordRegex.test(note.body);
  });
}

/**
 * Computes deduplicated bidirectional connection map (in/out counts + undirected edges).
 */
export function computeLinkIndex(notes: Note[]): {
  edges: GraphEdge[];
  inDegree: Map<string, number>;
  outDegree: Map<string, number>;
  degree: Map<string, number>;
} {
  const titleMap = buildTitleMap(notes);
  const edgeKeys = new Set<string>();
  const edges: GraphEdge[] = [];
  const inDegree = new Map<string, number>();
  const outDegree = new Map<string, number>();
  const degree = new Map<string, number>();

  for (const n of notes) {
    inDegree.set(n.id, 0);
    outDegree.set(n.id, 0);
    degree.set(n.id, 0);
  }

  for (const sourceNote of notes) {
    const targets = extractWikiLinks(sourceNote.body);
    for (const targetTitle of targets) {
      const targetNote = titleMap.get(targetTitle.toLowerCase());
      if (!targetNote || targetNote.id === sourceNote.id) continue;
      const directedKey = `${sourceNote.id}->${targetNote.id}`;
      if (edgeKeys.has(directedKey)) continue;
      edgeKeys.add(directedKey);

      edges.push({ source: sourceNote.id, target: targetNote.id, kind: 'wiki' });
      outDegree.set(sourceNote.id, (outDegree.get(sourceNote.id) ?? 0) + 1);
      inDegree.set(targetNote.id, (inDegree.get(targetNote.id) ?? 0) + 1);
    }
  }

  // Degree counts unique connected neighbors so size reflects graph richness cleanly.
  const neighbors = new Map<string, Set<string>>();
  for (const n of notes) neighbors.set(n.id, new Set<string>());
  for (const edge of edges) {
    neighbors.get(edge.source)?.add(edge.target);
    neighbors.get(edge.target)?.add(edge.source);
  }
  for (const [id, set] of neighbors.entries()) {
    degree.set(id, set.size);
  }

  return { edges, inDegree, outDegree, degree };
}

export function isWithinDateRange(isoDate: string, range: DateFilter, nowMs = Date.now()): boolean {
  if (range === 'all') return true;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const cutoff = nowMs - days * 24 * 60 * 60 * 1000;
  const time = Date.parse(isoDate);
  if (Number.isNaN(time)) return false;
  return time >= cutoff;
}

/**
 * Returns filtered GraphNodes and GraphEdges matching active type/tag/date filters.
 */
export function resolveGraphData(
  notes: Note[],
  filter: GraphFilter,
  nowMs = Date.now()
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const { edges: allEdges, inDegree, outDegree, degree } = computeLinkIndex(notes);

  const filteredNotes = notes.filter((note) => {
    if (filter.type !== 'all' && note.type !== filter.type) return false;
    if (filter.tag !== 'all' && !note.tags.includes(filter.tag)) return false;
    if (!isWithinDateRange(note.createdAt, filter.dateRange, nowMs)) return false;
    return true;
  });

  const allowedIds = new Set(filteredNotes.map((n) => n.id));
  const nodes: GraphNode[] = filteredNotes.map((n) => ({
    id: n.id,
    title: n.title,
    type: n.type,
    folder: n.folder,
    tags: n.tags,
    degree: degree.get(n.id) ?? 0,
    inDegree: inDegree.get(n.id) ?? 0,
    outDegree: outDegree.get(n.id) ?? 0,
    createdAt: n.createdAt,
  }));

  const edges = allEdges.filter((e) => allowedIds.has(e.source) && allowedIds.has(e.target));
  return { nodes, edges };
}

/**
 * Returns notes with zero incoming and zero outgoing wiki-links.
 */
export function getOrphanNotes(notes: Note[]): Note[] {
  const { degree } = computeLinkIndex(notes);
  return notes.filter((note) => (degree.get(note.id) ?? 0) === 0);
}

/**
 * Returns a deterministic selection of older notes for the Today resurfacing panel.
 */
export function getResurfacedNotes(notes: Note[], count = 3, seed = 0): Note[] {
  if (notes.length === 0) return [];
  const sortedByAge = [...notes].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
  );
  // Focus on the older two-thirds if enough notes exist
  const poolSize = Math.max(Math.min(sortedByAge.length, count), Math.ceil(sortedByAge.length * 0.7));
  const pool = sortedByAge.slice(0, poolSize);

  const picked: Note[] = [];
  const used = new Set<string>();
  let state = Math.abs(Math.floor(seed * 9301 + 49297)) % 233280 || 17;

  while (picked.length < Math.min(count, pool.length)) {
    state = (state * 9301 + 49297) % 233280;
    const idx = Math.floor((state / 233280) * pool.length);
    const candidate = pool[idx];
    if (!used.has(candidate.id)) {
      used.add(candidate.id);
      picked.push(candidate);
    } else {
      // linear probe so we always terminate
      for (const fallback of pool) {
        if (!used.has(fallback.id)) {
          used.add(fallback.id);
          picked.push(fallback);
          break;
        }
      }
    }
  }
  return picked;
}

/**
 * Instant case-insensitive search across titles, bodies, and tags.
 */
export function searchNotes(notes: Note[], query: string): Note[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return notes;
  const terms = trimmed.split(/\s+/).filter(Boolean);

  return notes
    .map((note) => {
      const titleLower = note.title.toLowerCase();
      const bodyLower = note.body.toLowerCase();
      const tagsLower = note.tags.join(' ').toLowerCase();

      let score = 0;
      for (const term of terms) {
        const inTitle = titleLower.includes(term);
        const inTags = tagsLower.includes(term);
        const inBody = bodyLower.includes(term);
        if (!inTitle && !inTags && !inBody) return null;
        if (titleLower === term) score += 100;
        else if (titleLower.startsWith(term)) score += 40;
        else if (inTitle) score += 20;
        if (inTags) score += 12;
        if (inBody) score += 4;
      }
      return { note, score };
    })
    .filter((item): item is { note: Note; score: number } => item !== null)
    .sort((a, b) => b.score - a.score || Date.parse(b.note.updatedAt) - Date.parse(a.note.updatedAt))
    .map((item) => item.note);
}

/**
 * Collects all unique tags sorted alphabetically with counts.
 */
export function getAllTagsWithCounts(notes: Note[]): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const note of notes) {
    for (const tag of note.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

function getMondayStart(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return d;
}

/**
 * Computes aggregated statistics for the Insights panel.
 */
export function computeInsights(notes: Note[], nowMs = Date.now()): InsightsData {
  const { edges, degree, inDegree, outDegree } = computeLinkIndex(notes);
  const typeCounts: Record<NoteType, number> = {
    idea: 0,
    task: 0,
    source: 0,
    person: 0,
    project: 0,
  };
  const folderCounts: Record<ParaFolder, number> = {
    inbox: 0,
    projects: 0,
    areas: 0,
    resources: 0,
    archive: 0,
  };

  let orphanCount = 0;
  for (const note of notes) {
    typeCounts[note.type] = (typeCounts[note.type] ?? 0) + 1;
    folderCounts[note.folder] = (folderCounts[note.folder] ?? 0) + 1;
    if ((degree.get(note.id) ?? 0) === 0) orphanCount++;
  }

  const mostConnected = [...notes]
    .map((note) => ({
      note,
      degree: degree.get(note.id) ?? 0,
      inDegree: inDegree.get(note.id) ?? 0,
      outDegree: outDegree.get(note.id) ?? 0,
    }))
    .sort((a, b) => b.degree - a.degree || b.inDegree - a.inDegree || a.note.title.localeCompare(b.note.title))
    .slice(0, 6);

  // Build 8 weekly buckets ending with current week
  const currentMonday = getMondayStart(new Date(nowMs));
  const weekBuckets: Array<{ weekLabel: string; weekStart: string; count: number; startMs: number; endMs: number }> = [];
  for (let i = 7; i >= 0; i--) {
    const start = new Date(currentMonday.getTime() - i * 7 * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
    const month = start.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    const day = start.getUTCDate();
    weekBuckets.push({
      weekLabel: `${month} ${day}`,
      weekStart: start.toISOString(),
      count: 0,
      startMs: start.getTime(),
      endMs: end.getTime(),
    });
  }

  for (const note of notes) {
    const createdMs = Date.parse(note.createdAt);
    if (Number.isNaN(createdMs)) continue;
    for (const bucket of weekBuckets) {
      if (createdMs >= bucket.startMs && createdMs < bucket.endMs) {
        bucket.count++;
        break;
      }
    }
  }

  return {
    totalNotes: notes.length,
    totalLinks: edges.length,
    orphanCount,
    inboxCount: folderCounts.inbox,
    mostConnected,
    notesPerWeek: weekBuckets.map(({ weekLabel, weekStart, count }) => ({ weekLabel, weekStart, count })),
    tagFrequency: getAllTagsWithCounts(notes),
    typeCounts,
    folderCounts,
  };
}

/**
 * Inserts a [[Target Title]] link neatly into a note body if not already present.
 */
export function appendWikiLink(body: string, targetTitle: string): string {
  const existing = extractWikiLinks(body).map((t) => t.toLowerCase());
  if (existing.includes(targetTitle.trim().toLowerCase())) {
    return body;
  }
  const linkToken = `[[${targetTitle.trim()}]]`;
  if (!body.trim()) return `Related: ${linkToken}`;
  const trimmedEnd = body.trimEnd();
  return `${trimmedEnd}\n\nRelated: ${linkToken}`;
}

/**
 * Exports all notes as a single clean Markdown bundle with frontmatter blocks.
 */
export function exportMarkdownBundle(notes: Note[]): string {
  const sections = notes.map((note) => {
    const frontmatter = [
      '---',
      `title: "${note.title.replace(/"/g, '\\"')}"`,
      `type: ${note.type}`,
      `folder: ${note.folder}`,
      `tags: [${note.tags.map((t) => `"${t}"`).join(', ')}]`,
      `created: ${note.createdAt}`,
      `updated: ${note.updatedAt}`,
      '---',
    ].join('\n');
    return `${frontmatter}\n\n# ${note.title}\n\n${note.body.trim()}\n`;
  });
  return sections.join('\n\n<!-- note-break -->\n\n');
}

/**
 * Exports a single note as Markdown.
 */
export function exportSingleNoteMarkdown(note: Note): string {
  return exportMarkdownBundle([note]);
}

function isValidNoteType(val: unknown): val is NoteType {
  return typeof val === 'string' && ALL_NOTE_TYPES.includes(val as NoteType);
}

function isValidFolder(val: unknown): val is ParaFolder {
  return typeof val === 'string' && ALL_PARA_FOLDERS.includes(val as ParaFolder);
}

/**
 * Validates and normalizes imported JSON payload into a BrainState.
 */
export function validateImportData(raw: unknown): { ok: true; state: BrainState } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'JSON must be an object containing a "notes" array.' };
  }

  const obj = raw as Record<string, unknown>;
  const rawNotes = Array.isArray(raw) ? raw : obj.notes;
  if (!Array.isArray(rawNotes)) {
    return { ok: false, error: 'Could not find a "notes" array in this file.' };
  }

  const nowIso = new Date().toISOString();
  const notes: Note[] = [];
  for (let i = 0; i < rawNotes.length; i++) {
    const item = rawNotes[i];
    if (!item || typeof item !== 'object') continue;
    const n = item as Record<string, unknown>;
    const title = typeof n.title === 'string' && n.title.trim() ? n.title.trim() : `Untitled Note ${i + 1}`;
    notes.push({
      id: typeof n.id === 'string' && n.id.trim() ? n.id : `imp-${Date.now()}-${i}`,
      title,
      body: typeof n.body === 'string' ? n.body : '',
      type: isValidNoteType(n.type) ? n.type : 'idea',
      folder: isValidFolder(n.folder) ? n.folder : 'inbox',
      tags: Array.isArray(n.tags)
        ? n.tags.filter((t): t is string => typeof t === 'string').map((t) => t.trim().toLowerCase()).filter(Boolean)
        : [],
      createdAt: typeof n.createdAt === 'string' && !Number.isNaN(Date.parse(n.createdAt)) ? n.createdAt : nowIso,
      updatedAt: typeof n.updatedAt === 'string' && !Number.isNaN(Date.parse(n.updatedAt)) ? n.updatedAt : nowIso,
      canvasX: typeof n.canvasX === 'number' ? n.canvasX : 120 + (i % 4) * 260,
      canvasY: typeof n.canvasY === 'number' ? n.canvasY : 120 + Math.floor(i / 4) * 180,
      isSample: Boolean(n.isSample),
    });
  }

  const noteIds = new Set(notes.map((n) => n.id));
  const clusters: CanvasCluster[] = Array.isArray(obj.clusters)
    ? obj.clusters
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
        .map((c, idx) => ({
          id: typeof c.id === 'string' ? c.id : `c-imp-${idx}`,
          label: typeof c.label === 'string' ? c.label : 'Cluster',
          x: typeof c.x === 'number' ? c.x : 80,
          y: typeof c.y === 'number' ? c.y : 80,
          width: typeof c.width === 'number' ? Math.max(200, c.width) : 360,
          height: typeof c.height === 'number' ? Math.max(140, c.height) : 260,
          color: (['teal', 'indigo', 'amber', 'rose', 'emerald', 'slate'].includes(String(c.color))
            ? c.color
            : 'slate') as CanvasCluster['color'],
        }))
    : [];

  const arrows: CanvasArrow[] = Array.isArray(obj.arrows)
    ? obj.arrows
        .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
        .filter((a) => typeof a.fromNoteId === 'string' && typeof a.toNoteId === 'string')
        .filter((a) => noteIds.has(a.fromNoteId as string) && noteIds.has(a.toNoteId as string))
        .map((a, idx) => ({
          id: typeof a.id === 'string' ? a.id : `a-imp-${idx}`,
          fromNoteId: a.fromNoteId as string,
          toNoteId: a.toNoteId as string,
          label: typeof a.label === 'string' ? a.label : undefined,
        }))
    : [];

  const books = Array.isArray(obj.books)
    ? (obj.books.filter(
        (b): b is Record<string, unknown> => Boolean(b && typeof b === 'object' && typeof (b as Record<string, unknown>).title === 'string')
      ) as unknown as BrainState['books'])
    : undefined;

  const goals = Array.isArray(obj.goals)
    ? (obj.goals.filter(
        (g): g is Record<string, unknown> =>
          Boolean(g && typeof g === 'object' && typeof (g as Record<string, unknown>).title === 'string')
      ) as unknown as BrainState['goals'])
    : undefined;

  const dailyTasks = Array.isArray(obj.dailyTasks)
    ? (obj.dailyTasks.filter(
        (t): t is Record<string, unknown> =>
          Boolean(
            t &&
              typeof t === 'object' &&
              typeof (t as Record<string, unknown>).title === 'string' &&
              typeof (t as Record<string, unknown>).dateKey === 'string'
          )
      ) as unknown as BrainState['dailyTasks'])
    : undefined;

  const customHabits = Array.isArray(obj.customHabits)
    ? (obj.customHabits.filter(
        (h): h is Record<string, unknown> =>
          Boolean(
            h &&
              typeof h === 'object' &&
              typeof (h as Record<string, unknown>).id === 'string' &&
              typeof (h as Record<string, unknown>).title === 'string'
          )
      ) as unknown as BrainState['customHabits'])
    : undefined;

  const habitLogs =
    obj.habitLogs && typeof obj.habitLogs === 'object' && !Array.isArray(obj.habitLogs)
      ? (obj.habitLogs as BrainState['habitLogs'])
      : undefined;

  const visionCards = Array.isArray(obj.visionCards)
    ? (obj.visionCards.filter(
        (v): v is Record<string, unknown> =>
          Boolean(
            v &&
              typeof v === 'object' &&
              typeof (v as Record<string, unknown>).id === 'string' &&
              typeof (v as Record<string, unknown>).title === 'string'
          )
      ) as unknown as BrainState['visionCards'])
    : undefined;

  const mentalModels = Array.isArray(obj.mentalModels)
    ? (obj.mentalModels.filter(
        (m): m is Record<string, unknown> =>
          Boolean(
            m &&
              typeof m === 'object' &&
              typeof (m as Record<string, unknown>).id === 'string' &&
              typeof (m as Record<string, unknown>).title === 'string' &&
              typeof (m as Record<string, unknown>).body === 'string'
          )
      ) as unknown as BrainState['mentalModels'])
    : undefined;

  return {
    ok: true,
    state: {
      version: 1,
      notes,
      clusters,
      arrows,
      ...(books ? { books } : {}),
      ...(goals ? { goals } : {}),
      ...(dailyTasks ? { dailyTasks } : {}),
      ...(customHabits ? { customHabits } : {}),
      ...(habitLogs ? { habitLogs } : {}),
      ...(visionCards ? { visionCards } : {}),
      ...(mentalModels ? { mentalModels } : {}),
    },
  };
}

/**
 * Parses a Google Keep Takeout JSON note (or array of notes) into VisualBrain Note objects.
 */
export function parseKeepTakeoutJson(raw: unknown): { ok: true; notes: Note[] } | { ok: false; error: string } {
  const items = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : null;
  if (!items || items.length === 0) {
    return { ok: false, error: 'Upload one or more Google Keep JSON files from Google Takeout.' };
  }

  const nowIso = new Date().toISOString();
  const imported: Note[] = [];

  for (let i = 0; i < items.length; i++) {
    const entry = items[i];
    if (!entry || typeof entry !== 'object') continue;
    const k = entry as Record<string, unknown>;
    if (k.isTrashed === true) continue;

    const rawTitle = typeof k.title === 'string' ? k.title.trim() : '';
    let body = '';
    let noteType: NoteType = 'idea';

    if (typeof k.textContent === 'string' && k.textContent.trim()) {
      body = k.textContent.trim();
    } else if (Array.isArray(k.listContent)) {
      noteType = 'task';
      body = k.listContent
        .filter((li): li is Record<string, unknown> => Boolean(li && typeof li === 'object'))
        .map((li) => `- [${li.isChecked ? 'x' : ' '}] ${String(li.text ?? '').trim()}`)
        .join('\n');
    }

    if (!rawTitle && !body) continue;

    const createdUsec = typeof k.createdTimestampUsec === 'number' ? k.createdTimestampUsec : null;
    const editedUsec = typeof k.userEditedTimestampUsec === 'number' ? k.userEditedTimestampUsec : createdUsec;
    const createdAt = createdUsec ? new Date(createdUsec / 1000).toISOString() : nowIso;
    const updatedAt = editedUsec ? new Date(editedUsec / 1000).toISOString() : createdAt;

    const labels = Array.isArray(k.labels)
      ? k.labels
          .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object' && typeof l.name === 'string'))
          .map((l) => String(l.name).trim().toLowerCase().replace(/\s+/g, '-'))
          .filter(Boolean)
      : [];

    const tags = Array.from(new Set([...labels, 'google-keep']));
    const folder: ParaFolder = k.isArchived === true ? 'archive' : 'inbox';

    imported.push({
      id: `keep-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      title: rawTitle || body.split('\n')[0].slice(0, 48).trim() || `Keep Note ${i + 1}`,
      body,
      type: noteType,
      folder,
      tags,
      createdAt,
      updatedAt,
      canvasX: 140 + (i % 4) * 260,
      canvasY: 140 + Math.floor(i / 4) * 180,
    });
  }

  if (imported.length === 0) {
    return { ok: false, error: 'No active Google Keep notes found in the selected file(s).' };
  }

  return { ok: true, notes: imported };
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function generateNoteId(): string {
  return `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Formats a Date object (or ISO string) into a local YYYY-MM-DD key.
 */
export function getJournalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Shifts a YYYY-MM-DD key by deltaDays cleanly without timezone drift.
 */
export function shiftJournalDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return getJournalDateKey(dt);
}

/**
 * Formats a YYYY-MM-DD key into a readable journal title (e.g. "Daily Journal — Dec 20, 2026").
 */
export function getJournalEntryTitle(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `Daily Journal — ${label}`;
}

/**
 * Formats a YYYY-MM-DD key into a friendly long date label (e.g. "Sunday, December 20, 2026").
 */
export function formatJournalLongDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Generates the default markdown body template for a daily journal entry.
 */
export function buildDailyJournalTemplate(): string {
  return [
    '## Gratitude',
    '- ',
    '- ',
    '- ',
    '',
    '## Daily Highlights',
    '- ',
    '- ',
    '',
    '## Quick Task Check-ins',
    '- [ ] Top priority for today',
    '- [ ] Midday reset or walk',
    '- [ ] Review Inbox notes',
    '',
    '## Notes & Reflections',
    '',
  ].join('\n');
}

/**
 * Creates a complete Note object for a given journal date key.
 */
export function createDailyJournalNote(dateKey: string): Note {
  const [y, m, d] = dateKey.split('-').map(Number);
  const nowIso = new Date().toISOString();
  const entryDateIso =
    y && m && d ? new Date(Date.UTC(y, m - 1, d, 9, 0, 0)).toISOString() : nowIso;
  return {
    id: `journal-${dateKey}`,
    title: getJournalEntryTitle(dateKey),
    body: buildDailyJournalTemplate(),
    type: 'idea',
    folder: 'areas',
    tags: ['journal', `date-${dateKey}`],
    createdAt: entryDateIso,
    updatedAt: nowIso,
    canvasX: 200,
    canvasY: 200,
  };
}

/**
 * Finds an existing journal note matching a YYYY-MM-DD key.
 */
export function findJournalEntryByDate(notes: Note[], dateKey: string): Note | undefined {
  const expectedTitle = getJournalEntryTitle(dateKey).toLowerCase();
  const expectedTag = `date-${dateKey}`;
  return notes.find(
    (n) =>
      n.id === `journal-${dateKey}` ||
      n.tags.includes(expectedTag) ||
      n.title.trim().toLowerCase() === expectedTitle
  );
}

export interface JournalSections {
  gratitude: string[];
  highlights: string[];
  tasks: Array<{ text: string; done: boolean }>;
  reflections: string;
}

/**
 * Parses a journal note's markdown body into structured Gratitude, Daily Highlights,
 * Quick Task Check-ins, and Notes & Reflections sections.
 */
export function parseJournalSections(body: string): JournalSections {
  const sections: JournalSections = {
    gratitude: [],
    highlights: [],
    tasks: [],
    reflections: '',
  };

  let active: 'none' | 'gratitude' | 'highlights' | 'tasks' | 'reflections' = 'none';
  const reflectionLines: string[] = [];

  for (const rawLine of body.split('\n')) {
    const trimmed = rawLine.trim();
    const headingMatch = trimmed.match(/^##\s+(.+)$/);
    if (headingMatch) {
      const h = headingMatch[1].toLowerCase();
      if (h.includes('gratitude')) active = 'gratitude';
      else if (h.includes('highlight')) active = 'highlights';
      else if (h.includes('task') || h.includes('check-in')) active = 'tasks';
      else if (h.includes('reflection') || h.includes('note')) active = 'reflections';
      else active = 'reflections';
      continue;
    }

    if (active === 'gratitude') {
      if (trimmed.startsWith('- ') || trimmed === '-') {
        sections.gratitude.push(trimmed.replace(/^-\s?/, ''));
      } else if (trimmed.length > 0) {
        sections.gratitude.push(trimmed);
      }
    } else if (active === 'highlights') {
      if (trimmed.startsWith('- ') || trimmed === '-') {
        sections.highlights.push(trimmed.replace(/^-\s?/, ''));
      } else if (trimmed.length > 0) {
        sections.highlights.push(trimmed);
      }
    } else if (active === 'tasks') {
      const taskMatch = trimmed.match(/^-\s*\[([ xX])\]\s*(.*)$/);
      if (taskMatch) {
        sections.tasks.push({
          done: taskMatch[1].toLowerCase() === 'x',
          text: taskMatch[2],
        });
      } else if (trimmed.startsWith('- ') && trimmed.length > 2) {
        sections.tasks.push({ done: false, text: trimmed.slice(2) });
      }
    } else if (active === 'reflections') {
      reflectionLines.push(rawLine);
    } else if (trimmed.length > 0) {
      reflectionLines.push(rawLine);
    }
  }

  sections.reflections = reflectionLines.join('\n').trim();
  return sections;
}

/**
 * Serializes structured Daily Journal sections cleanly back into markdown.
 */
export function serializeJournalSections(sections: JournalSections): string {
  const gratitudeLines = (sections.gratitude.length > 0 ? sections.gratitude : ['']).map(
    (item) => `- ${item}`
  );
  const highlightLines = (sections.highlights.length > 0 ? sections.highlights : ['']).map(
    (item) => `- ${item}`
  );
  const taskLines = sections.tasks.map((t) => `- [${t.done ? 'x' : ' '}] ${t.text}`);

  return [
    '## Gratitude',
    ...gratitudeLines,
    '',
    '## Daily Highlights',
    ...highlightLines,
    '',
    '## Quick Task Check-ins',
    ...(taskLines.length > 0 ? taskLines : ['- [ ] ']),
    '',
    '## Notes & Reflections',
    sections.reflections.trim(),
  ].join('\n');
}

/**
 * Extracts all YYYY-MM-DD keys that currently have journal entries, newest first.
 */
export function getJournalEntryDates(notes: Note[]): string[] {
  const dateSet = new Set<string>();
  for (const note of notes) {
    const idMatch = note.id.match(/^journal-(\d{4}-\d{2}-\d{2})$/);
    if (idMatch) {
      dateSet.add(idMatch[1]);
      continue;
    }
    const tag = note.tags.find((t) => /^date-\d{4}-\d{2}-\d{2}$/.test(t));
    if (tag) {
      dateSet.add(tag.slice(5));
    }
  }
  return Array.from(dateSet).sort((a, b) => b.localeCompare(a));
}

/**
 * Builds an undirected adjacency map across all valid [[wiki-link]] edges.
 */
export function buildUndirectedAdjacency(notes: Note[]): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>();
  for (const note of notes) {
    adj.set(note.id, new Set<string>());
  }
  const { edges } = computeLinkIndex(notes);
  for (const edge of edges) {
    adj.get(edge.source)?.add(edge.target);
    adj.get(edge.target)?.add(edge.source);
  }
  return adj;
}

/**
 * Returns a canonical undirected edge key matching two note IDs regardless of direction.
 */
export function undirectedEdgeKey(a: string, b: string): string {
  return a < b ? `${a}<->${b}` : `${b}<->${a}`;
}

/**
 * Returns note IDs reachable within `hops` (1 or 2) from centerId using BFS.
 */
export function getLocalNeighborhood(
  notes: Note[],
  centerId: string,
  hops: 1 | 2
): { nodeIds: Set<string>; distances: Map<string, number> } {
  const adj = buildUndirectedAdjacency(notes);
  const nodeIds = new Set<string>();
  const distances = new Map<string, number>();

  if (!adj.has(centerId)) {
    return { nodeIds, distances };
  }

  const queue: Array<{ id: string; dist: number }> = [{ id: centerId, dist: 0 }];
  nodeIds.add(centerId);
  distances.set(centerId, 0);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.dist >= hops) continue;
    const neighbors = adj.get(current.id);
    if (!neighbors) continue;
    for (const next of neighbors) {
      if (!nodeIds.has(next)) {
        nodeIds.add(next);
        distances.set(next, current.dist + 1);
        queue.push({ id: next, dist: current.dist + 1 });
      }
    }
  }

  return { nodeIds, distances };
}

/**
 * Finds the shortest undirected wiki-link path between two notes via BFS.
 * Returns ordered noteIds and undirected edge keys, or null if disconnected.
 */
export function findShortestPath(
  notes: Note[],
  startId: string,
  endId: string
): { nodeIds: string[]; edgeKeys: Set<string> } | null {
  const adj = buildUndirectedAdjacency(notes);
  if (!adj.has(startId) || !adj.has(endId)) return null;
  if (startId === endId) {
    return { nodeIds: [startId], edgeKeys: new Set<string>() };
  }

  const visited = new Set<string>([startId]);
  const parent = new Map<string, string>();
  const queue: string[] = [startId];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const neighbors = adj.get(curr);
    if (!neighbors) continue;
    for (const next of neighbors) {
      if (visited.has(next)) continue;
      visited.add(next);
      parent.set(next, curr);
      if (next === endId) {
        const nodeIds: string[] = [];
        let walker: string | undefined = endId;
        while (walker !== undefined) {
          nodeIds.unshift(walker);
          walker = parent.get(walker);
        }
        const edgeKeys = new Set<string>();
        for (let i = 0; i < nodeIds.length - 1; i++) {
          edgeKeys.add(undirectedEdgeKey(nodeIds[i], nodeIds[i + 1]));
        }
        return { nodeIds, edgeKeys };
      }
      queue.push(next);
    }
  }

  return null;
}
