import test from 'node:test';
import assert from 'node:assert/strict';

import { migrateDatabase } from '../src/db/schema.ts';
import { SqliteTodoRepository } from '../src/db/todoRepository.ts';
import { createTestDatabase } from './support/createTestDatabase.mjs';

function createRepository() {
  const database = createTestDatabase();
  let id = 0;
  let now = 1_700_000_000_000;
  migrateDatabase(database);

  const repository = new SqliteTodoRepository(database, {
    generateId: () => `todo-${++id}`,
    now: () => ++now,
  });

  return { database, repository };
}

test('migration preserves v1 tasks, order, completion and prefs', () => {
  const database = createTestDatabase();
  database.execSync(`
    CREATE TABLE todos (id TEXT PRIMARY KEY, title TEXT, urgency TEXT, due_at INTEGER,
      is_completed INTEGER, completed_at INTEGER, order_key REAL, created_at INTEGER, updated_at INTEGER);
    CREATE TABLE app_prefs (key TEXT PRIMARY KEY, value TEXT);
    INSERT INTO app_prefs VALUES ('theme', 'mint-dark');
    INSERT INTO todos VALUES ('one', 'Old', 'urgent', 1234, 1, 5678, -1024, 10, 20);
    PRAGMA user_version = 1;
  `);
  migrateDatabase(database);
  migrateDatabase(database);
  const repository = new SqliteTodoRepository(database);
  assert.equal(repository.getTheme(), 'mint-dark');
  assert.deepEqual(repository.getCompletedTodos(), [{
    id: 'one', title: 'Old', urgency: 'urgent', dueAt: 1234, isCompleted: true,
    completedAt: 5678, orderKey: -1024, createdAt: 10, updatedAt: 20,
  }]);
  assert.equal(database.getFirstSync('SELECT note_color FROM todos').note_color, null);
  database.close();
});

test('migration creates schema once and advances user_version', () => {
  const { database } = createRepository();

  assert.equal(database.getFirstSync('PRAGMA user_version').user_version, 2);
  assert.equal(database.getFirstSync("SELECT name FROM sqlite_master WHERE name = 'todos'").name, 'todos');
  database.close();
});

test('create trims title and inserts each new todo at the top', () => {
  const { database, repository } = createRepository();

  const first = repository.create({ title: '  First  ' });
  const second = repository.create({ title: 'Second', urgency: 'high' });

  assert.equal(first.title, 'First');
  assert.deepEqual(repository.getActiveTodos().map(({ id }) => id), [second.id, first.id]);
  assert.equal(second.orderKey, first.orderKey - 1024);
  database.close();
});

test('create rejects a blank title', () => {
  const { database, repository } = createRepository();

  assert.throws(() => repository.create({ title: '   ' }), /title/i);
  database.close();
});

test('repository rejects past deadlines on create, widget replay, and deadline updates', () => {
  const { database, repository } = createRepository();

  assert.throws(
    () => repository.create({ title: 'Yesterday task', dueAt: 1_699_999_000_000 }),
    /past/i,
  );
  assert.equal(
    repository.createFromWidget({
      id: 'past-widget-todo',
      title: 'Past widget task',
      dueAt: 1_750_000_000_000,
      createdAt: 1_750_000_000_000,
    }),
    null,
  );

  // Valid future deadline relative to createdAt succeeds even if replayed later.
  const validWidget = repository.createFromWidget({
    id: 'valid-widget-todo',
    title: 'Valid widget task',
    dueAt: 1_750_000_060_000,
    createdAt: 1_750_000_000_000,
    noteColor: 'mint',
  });
  assert.ok(validWidget !== null);
  assert.equal(validWidget.dueAt, 1_750_000_060_000);
  assert.equal(validWidget.noteColor, 'mint');

  const updatedColor = repository.updateFromWidget({
    id: 'valid-widget-todo',
    title: 'Valid widget task edited',
    dueAt: 1_750_000_060_000,
    updatedAt: 1_750_000_010_000,
    noteColor: 'pink',
  });
  assert.equal(updatedColor?.noteColor, 'pink');

  const preservedColor = repository.updateFromWidget({
    id: 'valid-widget-todo',
    title: 'Valid widget task kept color',
    dueAt: 1_750_000_060_000,
    updatedAt: 1_750_000_020_000,
  });
  assert.equal(preservedColor?.noteColor, 'pink');

  const created = repository.create({ title: 'Upcoming', dueAt: 1_800_000_000_000 });
  assert.throws(
    () => repository.update(created.id, { dueAt: 1_600_000_000_000 }),
    /past/i,
  );
  assert.equal(
    repository.updateFromWidget({
      id: created.id,
      title: 'Past edit',
      dueAt: 1_750_000_000_000,
      updatedAt: 1_760_000_000_000,
    }),
    null,
  );
  database.close();
});

test('toggle complete moves an item between active and completed queries', () => {
  const { database, repository } = createRepository();
  const todo = repository.create({ title: 'Ship it' });

  const completed = repository.toggleComplete(todo.id);
  const restored = repository.toggleComplete(todo.id);

  assert.equal(completed.isCompleted, true);
  assert.equal(typeof completed.completedAt, 'number');
  assert.equal(repository.getCompletedTodos().length, 0);
  assert.equal(restored.isCompleted, false);
  assert.equal(restored.completedAt, null);
  database.close();
});

test('update persists trimmed content and optional metadata', () => {
  const { database, repository } = createRepository();
  const todo = repository.create({ title: 'Draft' });

  const updated = repository.update(todo.id, {
    title: '  Published  ',
    urgency: 'urgent',
    dueAt: 1_800_000_000_000,
  });

  assert.equal(updated.title, 'Published');
  assert.equal(repository.getActiveTodos()[0].urgency, 'urgent');
  assert.equal(repository.getActiveTodos()[0].dueAt, 1_800_000_000_000);
  database.close();
});

test('delete returns a restorable snapshot with its original order', () => {
  const { database, repository } = createRepository();
  const todo = repository.create({ title: 'Recoverable' });

  const snapshot = repository.delete(todo.id);
  repository.restore(snapshot);

  assert.deepEqual(repository.getActiveTodos(), [todo]);
  database.close();
});

test('reorder updates only the moved item to the neighbour midpoint', () => {
  const { database, repository } = createRepository();
  const first = repository.create({ title: 'First' });
  const second = repository.create({ title: 'Second' });
  const third = repository.create({ title: 'Third' });

  repository.reorder(first.id, third.orderKey, second.orderKey);

  const active = repository.getActiveTodos();
  assert.deepEqual(active.map(({ id }) => id), [third.id, first.id, second.id]);
  assert.equal(active[1].orderKey, (third.orderKey + second.orderKey) / 2);
  database.close();
});

test('reorder automatically rebalances a gap below precision threshold', () => {
  const { database, repository } = createRepository();
  const first = repository.create({ title: 'First' });
  const second = repository.create({ title: 'Second' });
  const third = repository.create({ title: 'Third' });
  database.runSync('UPDATE todos SET order_key = ? WHERE id = ?', 0, third.id);
  database.runSync('UPDATE todos SET order_key = ? WHERE id = ?', 0.00005, second.id);
  database.runSync('UPDATE todos SET order_key = ? WHERE id = ?', 0.0001, first.id);

  repository.reorder(first.id, 0, 0.00005);

  const active = repository.getActiveTodos();
  assert.deepEqual(active.map(({ id }) => id), [third.id, first.id, second.id]);
  assert.deepEqual(active.map(({ orderKey }) => orderKey), [0, 1024, 2048]);
  database.close();
});

test('theme preference persists through the repository boundary', () => {
  const { database, repository } = createRepository();

  assert.equal(repository.getTheme(), 'peach-system');
  repository.setTheme('mint-dark');
  assert.equal(repository.getTheme(), 'mint-dark');
  repository.setTheme('seasonal-system');
  assert.equal(repository.getTheme(), 'seasonal-system');
  repository.setTheme('winter-dark');
  assert.equal(repository.getTheme(), 'winter-dark');
  database.close();
});

test('legacy theme preferences migrate to color family plus appearance', () => {
  const { database, repository } = createRepository();
  database.runSync("INSERT INTO app_prefs (key, value) VALUES ('theme', 'dark')");

  assert.equal(repository.getTheme(), 'peach-dark');
  database.close();
});

test('completeTodo marks an active todo completed while preserving metadata and order', () => {
  const { database, repository } = createRepository();
  const created = repository.create({
    title: 'Pay electricity bill',
    urgency: 'urgent',
    dueAt: 1_800_000_000_000,
  });

  const completed = repository.completeTodo(created.id, 1_750_000_000_000);

  assert.ok(completed !== null);
  assert.equal(completed.isCompleted, true);
  assert.equal(completed.completedAt, 1_750_000_000_000);
  assert.equal(completed.title, 'Pay electricity bill');
  assert.equal(completed.urgency, 'urgent');
  assert.equal(completed.dueAt, 1_800_000_000_000);
  assert.equal(completed.orderKey, created.orderKey);
  assert.equal(completed.createdAt, created.createdAt);
  assert.equal(repository.getActiveTodos().length, 0);
  assert.equal(repository.getCompletedTodos()[0].id, created.id);
  database.close();
});

test('completeTodo is idempotent on already-completed todos and returns null when missing', () => {
  const { database, repository } = createRepository();
  const created = repository.create({ title: 'Already done' });
  const firstCompletion = repository.completeTodo(created.id, 1_750_000_000_000);
  const secondCompletion = repository.completeTodo(created.id, 1_760_000_000_000);
  const missing = repository.completeTodo('non-existent-id', 1_760_000_000_000);

  assert.ok(firstCompletion !== null);
  assert.deepEqual(secondCompletion, firstCompletion);
  assert.equal(secondCompletion?.completedAt, 1_750_000_000_000);
  assert.equal(missing, null);
  database.close();
});

test('createFromWidget inserts at top with preserved id and is idempotent on duplicate id', () => {
  const { database, repository } = createRepository();
  const existing = repository.create({ title: 'Existing item' });

  const created = repository.createFromWidget({
    id: 'widget-todo-1',
    title: '  Quick from widget  ',
    createdAt: 1_755_000_000_000,
  });
  const duplicate = repository.createFromWidget({
    id: 'widget-todo-1',
    title: 'Different title should not overwrite',
    createdAt: 1_755_000_001_000,
  });
  const blank = repository.createFromWidget({
    id: 'widget-todo-blank',
    title: '   ',
    createdAt: 1_755_000_002_000,
  });

  assert.ok(created !== null);
  assert.equal(created.id, 'widget-todo-1');
  assert.equal(created.title, 'Quick from widget');
  assert.equal(created.orderKey, existing.orderKey - 1024);
  assert.equal(created.createdAt, 1_755_000_000_000);
  assert.deepEqual(duplicate, created);
  assert.equal(blank, null);
  assert.deepEqual(repository.getActiveTodos().map(({ id }) => id), ['widget-todo-1', existing.id]);
  database.close();
});

test('updateFromWidget updates active task metadata and returns null for blank missing or completed items', () => {
  const { database, repository } = createRepository();
  const active = repository.create({ title: 'Original title', urgency: 'normal', dueAt: 1_800_000_000_000 });
  const done = repository.create({ title: 'Done title' });
  repository.completeTodo(done.id, 1_750_000_000_000);

  const updated = repository.updateFromWidget({
    id: active.id,
    title: '  Refined title  ',
    urgency: 'urgent',
    dueAt: null,
    updatedAt: 1_760_000_000_000,
  });

  assert.ok(updated !== null);
  assert.equal(updated.title, 'Refined title');
  assert.equal(updated.urgency, 'urgent');
  assert.equal(updated.dueAt, null);
  assert.equal(updated.orderKey, active.orderKey);
  assert.equal(updated.updatedAt, 1_760_000_000_000);

  assert.equal(repository.updateFromWidget({ id: active.id, title: '   ', updatedAt: 1_760_000_001_000 }), null);
  assert.equal(repository.updateFromWidget({ id: 'missing-id', title: 'Nope', updatedAt: 1_760_000_001_000 }), null);
  assert.equal(repository.updateFromWidget({ id: done.id, title: 'Completed', updatedAt: 1_760_000_001_000 }), null);
  assert.equal(repository.getActiveTodos()[0].title, 'Refined title');
  database.close();
});

test('deleteFromWidget removes an existing todo and returns null idempotently when absent', () => {
  const { database, repository } = createRepository();
  const target = repository.create({ title: 'Remove me' });
  const keep = repository.create({ title: 'Keep me' });

  const deleted = repository.deleteFromWidget(target.id);
  const secondDelete = repository.deleteFromWidget(target.id);
  const blankDelete = repository.deleteFromWidget('   ');

  assert.equal(deleted?.id, target.id);
  assert.equal(secondDelete, null);
  assert.equal(blankDelete, null);
  assert.deepEqual(repository.getActiveTodos().map(({ id }) => id), [keep.id]);
  database.close();
});

test('uncompleteTodo reopens a completed todo idempotently and keeps its deadline and color', () => {
  const { database, repository } = createRepository();
  const todo = repository.create({ title: 'Reopen me', dueAt: 1_800_000_000_000, noteColor: 'blue' });

  repository.completeTodo(todo.id, 1_700_000_050_000);
  assert.equal(repository.getCompletedTodos().length, 1);

  const reopened = repository.uncompleteTodo(todo.id, 1_700_000_060_000);
  assert.equal(reopened?.isCompleted, false);
  assert.equal(reopened?.completedAt, null);
  assert.equal(reopened?.dueAt, 1_800_000_000_000);
  assert.equal(reopened?.noteColor, 'blue');
  assert.equal(repository.getActiveTodos().length, 1);

  // Idempotent on an already-active todo and null when missing.
  assert.equal(repository.uncompleteTodo(todo.id)?.isCompleted, false);
  assert.equal(repository.uncompleteTodo('missing'), null);
  database.close();
});
