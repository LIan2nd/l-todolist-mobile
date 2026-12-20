import test from 'node:test';
import assert from 'node:assert/strict';

import { formatTodoDate, isTodoOverdue } from '../src/utils/dateFormat.ts';

const NOW = new Date(2026, 10, 27, 12, 0).getTime();

test('today deadline includes its local time', () => {
  const dueAt = new Date(2026, 10, 27, 18, 5).getTime();

  assert.equal(formatTodoDate(dueAt, NOW), 'Today, 18:05');
});

test('tomorrow deadline omits end-of-day time for a quieter label', () => {
  const dueAt = new Date(2026, 10, 28, 23, 59).getTime();

  assert.equal(formatTodoDate(dueAt, NOW), 'Tomorrow');
});

test('later deadline uses day and abbreviated month', () => {
  const dueAt = new Date(2026, 11, 3, 9, 0).getTime();

  assert.equal(formatTodoDate(dueAt, NOW), '3 Dec');
});

test('overdue only applies to incomplete tasks after their deadline', () => {
  assert.equal(isTodoOverdue(NOW - 1, false, NOW), true);
  assert.equal(isTodoOverdue(NOW, false, NOW), false);
  assert.equal(isTodoOverdue(NOW - 1, true, NOW), false);
  assert.equal(isTodoOverdue(null, false, NOW), false);
});
