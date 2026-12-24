import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyTimeToDate,
  canSubmitTodo,
  createDefaultCustomDeadline,
  createEndOfDayDeadline,
  getNextUrgency,
  isPastDeadline,
} from '../src/utils/todoForm.ts';

test('add action is enabled only when the title contains visible text and deadline is not past', () => {
  const now = new Date(2026, 11, 24, 18, 37, 0, 0).getTime();
  assert.equal(typeof canSubmitTodo, 'function');
  assert.equal(canSubmitTodo('   '), false);
  assert.equal(canSubmitTodo('Write daily notes', null, now), true);
  assert.equal(canSubmitTodo('Write daily notes', now - 60_000, now), false);
  assert.equal(canSubmitTodo('Write daily notes', now, now), false);
  assert.equal(canSubmitTodo('Write daily notes', now + 60_000, now), true);
});

test('isPastDeadline rejects timestamps at or before now while allowing null and future deadlines', () => {
  const now = 1_700_000_000_000;
  assert.equal(isPastDeadline(null, now), false);
  assert.equal(isPastDeadline(undefined, now), false);
  assert.equal(isPastDeadline(now - 1, now), true);
  assert.equal(isPastDeadline(now, now), true);
  assert.equal(isPastDeadline(now + 1, now), false);
});

test('default custom deadline rounds up to a clean future slot across day boundaries', () => {
  const morning = new Date(2026, 11, 24, 8, 5, 0, 0).getTime();
  assert.equal(
    createDefaultCustomDeadline(morning),
    new Date(2026, 11, 24, 8, 30, 0, 0).getTime(),
  );

  const evening = new Date(2026, 11, 24, 18, 37, 0, 0).getTime();
  assert.equal(
    createDefaultCustomDeadline(evening),
    new Date(2026, 11, 24, 19, 0, 0, 0).getTime(),
  );

  const lateNight = new Date(2026, 11, 24, 23, 35, 0, 0).getTime();
  assert.equal(
    createDefaultCustomDeadline(lateNight),
    new Date(2026, 11, 24, 23, 59, 0, 0).getTime(),
  );

  const finalMinute = new Date(2026, 11, 24, 23, 59, 30, 0).getTime();
  assert.equal(
    createDefaultCustomDeadline(finalMinute),
    new Date(2026, 11, 25, 9, 0, 0, 0).getTime(),
  );
});

test('urgency cycles through all three levels', () => {
  assert.equal(getNextUrgency('normal'), 'high');
  assert.equal(getNextUrgency('high'), 'urgent');
  assert.equal(getNextUrgency('urgent'), 'normal');
});

test('today preset resolves to local end of day', () => {
  const now = new Date(2026, 10, 27, 8, 30).getTime();
  const expected = new Date(2026, 10, 27, 23, 59, 0, 0).getTime();

  assert.equal(createEndOfDayDeadline(0, now), expected);
});

test('tomorrow preset resolves to next local end of day', () => {
  const now = new Date(2026, 10, 27, 23, 30).getTime();
  const expected = new Date(2026, 10, 28, 23, 59, 0, 0).getTime();

  assert.equal(createEndOfDayDeadline(1, now), expected);
});

test('time selection preserves the chosen calendar date', () => {
  const date = new Date(2026, 10, 30, 0, 0).getTime();
  const time = new Date(2020, 0, 1, 18, 45).getTime();
  const expected = new Date(2026, 10, 30, 18, 45, 0, 0).getTime();

  assert.equal(applyTimeToDate(date, time), expected);
});
