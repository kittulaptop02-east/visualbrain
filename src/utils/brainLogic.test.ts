import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendWikiLink,
  buildDailyJournalTemplate,
  computeInsights,
  createDailyJournalNote,
  exportMarkdownBundle,
  extractWikiLinks,
  findJournalEntryByDate,
  getBacklinks,
  getJournalDateKey,
  getJournalEntryDates,
  getOrphanNotes,
  getUnlinkedMentions,
  parseJournalSections,
  parseKeepTakeoutJson,
  parseQuickCaptureTags,
  resolveGraphData,
  searchNotes,
  serializeJournalSections,
  shiftJournalDateKey,
  validateImportData,
} from './brainLogic';
import { SAMPLE_BRAIN_STATE } from '../data/sampleData';

test('extractWikiLinks parses unique trimmed wiki-links and handles aliases', () => {
  const body = 'See [[Alpha]] and [[Beta Note|alias]] plus [[alpha]] and [[]] and [[  Gamma  ]].';
  assert.deepEqual(extractWikiLinks(body), ['Alpha', 'Beta Note', 'Gamma']);
});

test('parseQuickCaptureTags parses hashtags and comma-separated tags cleanly', () => {
  assert.deepEqual(parseQuickCaptureTags('#Philosophy, health  #READING, philosophy'), [
    'philosophy',
    'health',
    'reading',
  ]);
});

test('sample dataset resolves links, backlinks, and intentional orphans', () => {
  const notes = SAMPLE_BRAIN_STATE.notes;
  const newsletter = notes.find((n) => n.id === 'n-1')!;
  const backlinks = getBacklinks(newsletter, notes);
  assert.ok(backlinks.length >= 2, 'Calm Design Newsletter should have at least 2 backlinks');

  const orphans = getOrphanNotes(notes);
  assert.equal(orphans.length, 2, 'Expected 2 intentional orphan notes in sample data');
});

test('getUnlinkedMentions detects plain text references without [[brackets]]', () => {
  const notes = [
    {
      id: '1',
      title: 'Stoic Philosophy',
      body: 'Core ideas.',
      type: 'idea' as const,
      folder: 'resources' as const,
      tags: [],
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
    {
      id: '2',
      title: 'Evening Walk',
      body: 'Reflected on Stoic Philosophy while walking.',
      type: 'idea' as const,
      folder: 'areas' as const,
      tags: [],
      createdAt: '2026-12-02T00:00:00Z',
      updatedAt: '2026-12-02T00:00:00Z',
    },
    {
      id: '3',
      title: 'Linked Note',
      body: 'Already links to [[Stoic Philosophy]].',
      type: 'idea' as const,
      folder: 'areas' as const,
      tags: [],
      createdAt: '2026-12-03T00:00:00Z',
      updatedAt: '2026-12-03T00:00:00Z',
    },
  ];
  const mentions = getUnlinkedMentions(notes[0], notes);
  assert.equal(mentions.length, 1);
  assert.equal(mentions[0].id, '2');
});

test('resolveGraphData filters by type, tag, and date range', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');
  const filtered = resolveGraphData(
    SAMPLE_BRAIN_STATE.notes,
    { type: 'project', tag: 'all', dateRange: 'all' },
    now
  );
  assert.ok(filtered.nodes.length >= 3);
  assert.ok(filtered.nodes.every((n) => n.type === 'project'));

  const recent = resolveGraphData(
    SAMPLE_BRAIN_STATE.notes,
    { type: 'all', tag: 'all', dateRange: '7d' },
    now
  );
  assert.ok(recent.nodes.length < SAMPLE_BRAIN_STATE.notes.length);
});

test('searchNotes ranks title matches above body matches', () => {
  const results = searchNotes(SAMPLE_BRAIN_STATE.notes, 'meditations');
  assert.ok(results.length >= 1);
  assert.equal(results[0].title, 'Meditations by Marcus Aurelius');
});

test('computeInsights computes counts, weekly buckets, and ranked tags', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');
  const insights = computeInsights(SAMPLE_BRAIN_STATE.notes, now);
  assert.equal(insights.totalNotes, 16);
  assert.equal(insights.orphanCount, 2);
  assert.equal(insights.notesPerWeek.length, 8);
  assert.ok(insights.mostConnected[0].degree >= 3);
  assert.ok(insights.tagFrequency.length >= 5);
});

test('appendWikiLink avoids duplicate links', () => {
  const once = appendWikiLink('Hello world', 'Target Note');
  assert.equal(once, 'Hello world\n\nRelated: [[Target Note]]');
  const twice = appendWikiLink(once, 'target note');
  assert.equal(twice, once);
});

test('validateImportData and exportMarkdownBundle preserve note structure', () => {
  const validated = validateImportData(SAMPLE_BRAIN_STATE);
  assert.equal(validated.ok, true);
  if (validated.ok) {
    assert.equal(validated.state.notes.length, SAMPLE_BRAIN_STATE.notes.length);
  }
  const md = exportMarkdownBundle(SAMPLE_BRAIN_STATE.notes.slice(0, 2));
  assert.ok(md.includes('title: "Calm Design Newsletter"'));
  assert.ok(md.includes('<!-- note-break -->'));
});

test('parseKeepTakeoutJson converts text notes and checklist notes', () => {
  const sampleKeep = [
    {
      title: 'Book Ideas',
      textContent: 'Read Meditations again.',
      labels: [{ name: 'Reading List' }],
      isArchived: false,
      isTrashed: false,
      createdTimestampUsec: 1730000000000000,
    },
    {
      title: 'Errands',
      listContent: [
        { text: 'Buy notebook', isChecked: false },
        { text: 'Stretch', isChecked: true },
      ],
      isArchived: true,
      isTrashed: false,
    },
    {
      title: 'Deleted note',
      textContent: 'Should skip',
      isTrashed: true,
    },
  ];
  const parsed = parseKeepTakeoutJson(sampleKeep);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.notes.length, 2);
    assert.equal(parsed.notes[0].folder, 'inbox');
    assert.ok(parsed.notes[0].tags.includes('reading-list'));
    assert.ok(parsed.notes[0].tags.includes('google-keep'));
    assert.equal(parsed.notes[1].type, 'task');
    assert.equal(parsed.notes[1].folder, 'archive');
    assert.ok(parsed.notes[1].body.includes('- [x] Stretch'));
  }
});

test('Daily Journal helpers create, parse, serialize, and locate entries by date', () => {
  const key = '2026-12-20';
  assert.equal(shiftJournalDateKey(key, -1), '2026-12-19');
  assert.equal(shiftJournalDateKey(key, 1), '2026-12-21');
  assert.match(getJournalDateKey(new Date(2026, 11, 20)), /^2026-12-20$/);

  const template = buildDailyJournalTemplate();
  assert.ok(template.includes('## Gratitude'));
  assert.ok(template.includes('## Daily Highlights'));
  assert.ok(template.includes('## Quick Task Check-ins'));

  const note = createDailyJournalNote(key);
  assert.equal(findJournalEntryByDate([note], key)?.id, note.id);
  assert.deepEqual(getJournalEntryDates([note]), [key]);

  const parsed = parseJournalSections(note.body);
  assert.equal(parsed.gratitude.length, 3);
  assert.equal(parsed.highlights.length, 2);
  assert.equal(parsed.tasks.length, 3);

  parsed.gratitude[0] = 'Morning coffee';
  parsed.tasks[0].done = true;
  const serialized = serializeJournalSections(parsed);
  const reparsed = parseJournalSections(serialized);
  assert.equal(reparsed.gratitude[0], 'Morning coffee');
  assert.equal(reparsed.tasks[0].done, true);
});

test('getLocalNeighborhood and findShortestPath compute exact hops and shortest bridges', async () => {
  const { getLocalNeighborhood, findShortestPath, undirectedEdgeKey } = await import('./brainLogic');
  const notes = SAMPLE_BRAIN_STATE.notes;

  // Center on Dr. Arun Patel (n-13): only linked to Zone 2 Running Routine (n-8)
  const oneHop = getLocalNeighborhood(notes, 'n-13', 1);
  assert.equal(oneHop.nodeIds.has('n-13'), true);
  assert.equal(oneHop.nodeIds.has('n-8'), true);
  assert.equal(oneHop.nodeIds.size, 2);

  const twoHop = getLocalNeighborhood(notes, 'n-13', 2);
  assert.ok(twoHop.nodeIds.size > 2);
  assert.equal(twoHop.nodeIds.has('n-1'), true); // via Zone 2 Running Routine -> Calm Design Newsletter

  // Multi-hop shortest path from Dr. Arun Patel to Daniel Brooks
  const path = findShortestPath(notes, 'n-13', 'n-12');
  assert.ok(path !== null, 'Expected a connected path across interests');
  assert.equal(path!.nodeIds[0], 'n-13');
  assert.equal(path!.nodeIds[path!.nodeIds.length - 1], 'n-12');
  assert.ok(path!.edgeKeys.has(undirectedEdgeKey(path!.nodeIds[0], path!.nodeIds[1])));

  // Orphan node (n-15) has no path to Calm Design Newsletter (n-1)
  const none = findShortestPath(notes, 'n-15', 'n-1');
  assert.equal(none, null);
});
