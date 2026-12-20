import test from 'node:test';
import assert from 'node:assert/strict';

import { createTodoId } from '../src/utils/id.ts';

test('id generation falls back safely when Web Crypto is unavailable', () => {
  const id = createTodoId({
    randomUUID: undefined,
    now: () => 1_700_000_000_000,
    random: () => 0.5,
  });

  assert.match(id, /^todo-[a-z0-9]+-[a-z0-9]+-[a-z0-9]+$/);
});

test('id generation prefers a platform UUID when available', () => {
  const id = createTodoId({
    randomUUID: () => 'platform-uuid',
    now: () => 0,
    random: () => 0,
  });

  assert.equal(id, 'platform-uuid');
});
