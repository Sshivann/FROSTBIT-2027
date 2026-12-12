import test from 'node:test';
import assert from 'node:assert/strict';
import { getChristmasCountdown, getNewYearCountdown, pad2 } from './countdown';
import {
  SEED_WISHES,
  validateWishInput,
  createWish,
  filterWishes,
  removeWishById,
  sanitizeStoredWishes,
  sanitizeWishStamp,
  sanitizeWishCategory,
  MAX_STORED_WISHES,
} from './wishes';
import {
  isInsideTreeCanopy,
  toggleOrnamentAt,
  createAutoDecoratedOrnaments,
  sanitizeStoredOrnaments,
  MAX_STORED_ORNAMENTS,
} from './treeState';

test('Christmas countdown calculates exact days/hours before Dec 25', () => {
  const dec12 = new Date(2026, 11, 12, 12, 0, 0);
  const cd = getChristmasCountdown(dec12);
  assert.equal(cd.isToday, false);
  assert.equal(cd.targetYear, 2026);
  assert.equal(cd.days, 12);
  assert.equal(cd.hours, 12);
  assert.equal(cd.minutes, 0);
});

test('Christmas countdown recognizes Christmas Day and rolls over on Dec 26', () => {
  const xmas = new Date(2026, 11, 25, 10, 30, 0);
  assert.equal(getChristmasCountdown(xmas).isToday, true);

  const dec26 = new Date(2026, 11, 26, 0, 0, 0);
  const next = getChristmasCountdown(dec26);
  assert.equal(next.isToday, false);
  assert.equal(next.targetYear, 2027);
  assert.equal(next.days, 364);
});

test('New Year countdown calculates exact time to Jan 1 next year', () => {
  const dec31 = new Date(2026, 11, 31, 23, 59, 0);
  const cd = getNewYearCountdown(dec31);
  assert.equal(cd.isToday, false);
  assert.equal(cd.targetYear, 2027);
  assert.equal(cd.days, 0);
  assert.equal(cd.hours, 0);
  assert.equal(cd.minutes, 1);
  assert.equal(pad2(cd.minutes), '01');
});

test('Wish validation rejects empty author or short message', () => {
  const emptyRes = validateWishInput({
    author: ' ',
    location: '',
    message: 'hi',
    category: 'christmas',
    stamp: 'sleigh',
  });
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.author);
  assert.ok(emptyRes.errors.message);

  const validRes = validateWishInput({
    author: 'Clara',
    location: 'Oslo',
    message: 'Warmest pixels for 2027!',
    category: 'newyear',
    stamp: 'fireworks',
  });
  assert.equal(validRes.valid, true);
});

test('Wish creation, filtering, and removal work cleanly', () => {
  const wish = createWish(
    {
      author: 'Clara',
      location: '',
      message: 'Happy New Year to everyone!',
      category: 'newyear',
      stamp: 'fireworks',
    },
    new Date(2026, 11, 12)
  );
  assert.equal(wish.location, 'North Pole');
  assert.equal(wish.createdAt, 'Dec 12');

  const combined = [wish, ...SEED_WISHES];
  const onlyNewYear = filterWishes(combined, 'newyear');
  assert.ok(onlyNewYear.every((w) => w.category === 'newyear'));
  assert.equal(onlyNewYear[0].id, wish.id);

  const removed = removeWishById(combined, wish.id);
  assert.equal(removed.length, SEED_WISHES.length);
});

test('Tree ornament placement enforces canopy bounds and toggles existing ornaments', () => {
  assert.equal(isInsideTreeCanopy(32, 35), true);
  assert.equal(isInsideTreeCanopy(4, 15), false);

  const added = toggleOrnamentAt([], 32, 35, 'red');
  assert.equal(added.action, 'added');
  assert.equal(added.ornaments.length, 1);

  const removed = toggleOrnamentAt(added.ornaments, 33, 35, 'gold');
  assert.equal(removed.action, 'removed');
  assert.equal(removed.ornaments.length, 0);

  const outside = toggleOrnamentAt([], 2, 2, 'star');
  assert.equal(outside.action, 'outside');

  const auto = createAutoDecoratedOrnaments();
  assert.ok(auto.length >= 15);
  assert.ok(auto.every((o) => isInsideTreeCanopy(o.gx, o.gy)));
});

test('Security: stamp and category sanitizers reject prototype keys and invalid strings', () => {
  assert.equal(sanitizeWishStamp('constructor'), 'sleigh');
  assert.equal(sanitizeWishStamp('__proto__'), 'sleigh');
  assert.equal(sanitizeWishStamp('toString'), 'sleigh');
  assert.equal(sanitizeWishStamp('fireworks'), 'fireworks');
  assert.equal(sanitizeWishCategory('<script>alert(1)</script>'), 'christmas');
});

test('Security: stored wishes sanitizer filters malformed entries and enforces caps', () => {
  const malicious = [
    null,
    { id: 123, author: 'Bad', message: 'Not valid id' },
    {
      id: 'ok-1',
      author: 'Clara',
      location: 'A'.repeat(100),
      message: '<img src=x onerror=alert(1)>',
      category: 'injected',
      stamp: 'constructor',
      createdAt: 'Dec 12',
      isUserCreated: true,
    },
  ];
  const cleaned = sanitizeStoredWishes(malicious);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].stamp, 'sleigh');
  assert.equal(cleaned[0].category, 'christmas');
  assert.equal(cleaned[0].location.length, 32);

  const huge = Array.from({ length: 120 }, (_, i) => ({
    id: `w-${i}`,
    author: 'Tester',
    location: 'Oslo',
    message: 'Happy holiday season!',
    category: 'christmas',
    stamp: 'tree',
    createdAt: 'Dec 12',
  }));
  assert.equal(sanitizeStoredWishes(huge).length, MAX_STORED_WISHES);
});

test('Security: stored ornaments sanitizer rejects out-of-bounds, NaN, invalid types, and oversized arrays', () => {
  const badOrnaments = [
    { gx: NaN, gy: 30, type: 'red' },
    { gx: 2, gy: 2, type: 'red' }, // outside canopy
    { gx: 32, gy: 35, type: 'constructor' }, // invalid type
    { gx: 32, gy: 35, type: 'star' }, // valid
  ];
  const cleaned = sanitizeStoredOrnaments(badOrnaments);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].type, 'star');

  const huge = Array.from({ length: 300 }, () => ({ gx: 32, gy: 35, type: 'red' }));
  assert.equal(sanitizeStoredOrnaments(huge).length, MAX_STORED_ORNAMENTS);
});
