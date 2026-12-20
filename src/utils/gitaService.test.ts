import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GITA_CHAPTER_COUNTS,
  GITA_TOTAL_VERSES,
  chapterVerseToIndex,
  indexToChapterVerse,
  pickNextUnseenIndex,
} from './gitaService';

test('Gita chapter verse counts sum exactly to 700', () => {
  assert.equal(GITA_CHAPTER_COUNTS.length, 18);
  const total = GITA_CHAPTER_COUNTS.reduce((acc, c) => acc + c, 0);
  assert.equal(total, GITA_TOTAL_VERSES);
  assert.equal(total, 700);
});

test('indexToChapterVerse and chapterVerseToIndex round-trip accurately at boundaries', () => {
  assert.deepEqual(indexToChapterVerse(1), { chapter: 1, verse: 1 });
  assert.deepEqual(indexToChapterVerse(46), { chapter: 1, verse: 46 });
  assert.deepEqual(indexToChapterVerse(47), { chapter: 2, verse: 1 });
  assert.deepEqual(indexToChapterVerse(93), { chapter: 2, verse: 47 });
  assert.deepEqual(indexToChapterVerse(118), { chapter: 2, verse: 72 });
  assert.deepEqual(indexToChapterVerse(700), { chapter: 18, verse: 78 });

  for (let i = 1; i <= 700; i++) {
    const cv = indexToChapterVerse(i);
    assert.equal(chapterVerseToIndex(cv.chapter, cv.verse), i);
  }
});

test('pickNextUnseenIndex never repeats until all 700 verses are seen', () => {
  assert.equal(pickNextUnseenIndex([]), 93); // BG 2.47 on first ever open

  const seen: number[] = [];
  for (let i = 1; i <= 699; i++) {
    seen.push(i);
  }
  assert.equal(pickNextUnseenIndex(seen, 0), 700);

  seen.push(700);
  // Wraps cleanly to verse 1 when full cycle finishes
  assert.equal(pickNextUnseenIndex(seen, 0), 1);
});
