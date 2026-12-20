import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMentalModelCard,
  filterMentalModels,
  findDuplicateWisdomCard,
  formatWisdomForJournal,
  getWisdomTagsWithCounts,
  pickDailyDrawCard,
} from './visionAndWisdomLogic';

test('Mental model creation, filtering, deduplication, and tag counts', () => {
  const c1 = createMentalModelCard({
    kind: 'mental-model',
    title: 'First Principles',
    body: 'Break complex problems down to fundamental truths.',
    applyPrompt: 'Ask what must be true rather than what is conventional.',
    sourceLabel: 'Reasoning Playbook',
    tags: ['#Strategy', 'decisions', 'strategy'],
    favorite: true,
  });

  const c2 = createMentalModelCard({
    kind: 'verse',
    title: 'Equanimity in Action',
    body: 'Perform your duty with an even mind.',
    sourceLabel: 'Bhagavad Gita 2.48',
    sourceType: 'gita',
    tags: ['philosophy', 'strategy'],
  });

  assert.deepEqual(c1.tags, ['strategy', 'decisions']);
  assert.equal(filterMentalModels([c1, c2], { kind: 'verse' }).length, 1);
  assert.equal(filterMentalModels([c1, c2], { favoritesOnly: true }).length, 1);
  assert.equal(filterMentalModels([c1, c2], { query: 'fundamental' }).length, 1);
  assert.equal(filterMentalModels([c1, c2], { tag: 'strategy' }).length, 2);

  assert.equal(
    findDuplicateWisdomCard([c1, c2], 'perform your duty with an even mind.', 'Bhagavad Gita 2.48')?.id,
    c2.id
  );
  assert.equal(findDuplicateWisdomCard([c1, c2], 'Brand new insight'), undefined);

  const tags = getWisdomTagsWithCounts([c1, c2]);
  assert.equal(tags[0].tag, 'strategy');
  assert.equal(tags[0].count, 2);

  const md = formatWisdomForJournal(c1);
  assert.ok(md.includes('**First Principles**'));
  assert.ok(md.includes('Reasoning Playbook'));
  assert.ok(md.includes('*Apply today:*'));
});

test('pickDailyDrawCard prioritizes under-reviewed cards and respects excludeId', () => {
  const low = { ...createMentalModelCard({ kind: 'quote', title: 'Low', body: 'A' }), id: 'low', reviewCount: 0 };
  const high = { ...createMentalModelCard({ kind: 'quote', title: 'High', body: 'B' }), id: 'high', reviewCount: 5 };

  const picked = pickDailyDrawCard([low, high], null, 42);
  assert.equal(picked?.id, 'low');

  const alternate = pickDailyDrawCard([low, high], 'low', 42);
  assert.equal(alternate?.id, 'high');

  assert.equal(pickDailyDrawCard([], null), null);
});
