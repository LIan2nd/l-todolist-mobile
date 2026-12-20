import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { getAllPlaceholders, getTimeSlot, pickTimeAwarePlaceholder } from '../src/utils/placeholderPool.ts';
import { getEmptyStateCopy } from '../src/utils/emptyStateCopy.ts';
import { groupCompletedByDate } from '../src/utils/groupCompletedByDate.ts';

const today = new Date(2026, 11, 2, 9);
test('placeholder selects an English example from each local time slot and avoids repetition', () => {
  const cases = [
    [5, 'morning', 'Start with a glass of water...'],
    [11, 'midday', 'Send that overdue reply...'],
    [15, 'afternoon', 'Close out lingering tasks...'],
    [19, 'night', 'Pack essentials for tomorrow...'],
    [4, 'night', 'Pack essentials for tomorrow...'],
  ];
  for (const [hour, slot, sample] of cases) {
    const now = new Date(2026, 11, 2, hour);
    assert.equal(getTimeSlot(now), slot);
    assert.notEqual(pickTimeAwarePlaceholder(now, sample), sample);
    const originalRandom = Math.random;
    Math.random = () => 0;
    try { assert.equal(pickTimeAwarePlaceholder(now), sample); }
    finally { Math.random = originalRandom; }
  }
});
test('placeholder pool has 20 distinct suggestions and omits perhaps', () => {
  const all = getAllPlaceholders();
  assert.equal(all.length, 20);
  assert.equal(new Set(all).size, 20);
  for (const item of all) {
    assert.equal(/perhaps/i.test(item), false);
  }
});
test('empty state uses quiet copy for all four slots without false appreciation', () => {
  assert.deepEqual([9, 12, 16, 22].map((hour) => getEmptyStateCopy(new Date(2026, 11, 2, hour), 0).headline),
    ['A serene morning.', 'An unhurried hour.', 'A composed afternoon.', 'All is quiet tonight.']);
});
test('empty state uses actual singular and plural completed counts', () => {
  assert.equal(getEmptyStateCopy(today, 1).subline, '1 matter concluded today. Do rest at ease.');
  assert.equal(getEmptyStateCopy(today, 2).subline, '2 matters concluded today. Perhaps take your repose.');
});
test('completed groups use local calendar days', () => {
  const items = [2, 1, 0].map((day) => ({ id: String(day), completedAt: new Date(2026, 11, 2 - day, 22).getTime() }));
  assert.deepEqual(groupCompletedByDate(items, today).map((group) => group.label), ['Today', 'Yesterday', '30 Nov']);
});
