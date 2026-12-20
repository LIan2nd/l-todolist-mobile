import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyTimeToDate,
  createEndOfDayDeadline,
  getNextUrgency,
} from '../src/utils/todoForm.ts';
import * as todoForm from '../src/utils/todoForm.ts';

test('add action is enabled only when the title contains visible text', () => {
  assert.equal(typeof todoForm.canSubmitTodo, 'function');
  assert.equal(todoForm.canSubmitTodo('   '), false);
  assert.equal(todoForm.canSubmitTodo('Write daily notes'), true);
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
