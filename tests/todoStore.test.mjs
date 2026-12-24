import test from 'node:test';
import assert from 'node:assert/strict';

import { migrateDatabase } from '../src/db/schema.ts';
import { SqliteTodoRepository } from '../src/db/todoRepository.ts';
import { createTodoStore } from '../src/store/useTodoStore.ts';
import { createTestDatabase } from './support/createTestDatabase.mjs';

function createFixture() {
  const database = createTestDatabase();
  const scheduled = [];
  let id = 0;
  let now = 1_700_000_000_000;
  migrateDatabase(database);
  const repository = new SqliteTodoRepository(database, {
    generateId: () => `repository-${++id}`,
    now: () => ++now,
  });
  const store = createTodoStore(repository, {
    generateId: () => `store-${++id}`,
    now: () => ++now,
    schedule: (task, delay) => {
      const scheduledTask = { task, delay, cancelled: false };
      scheduled.push(scheduledTask);
      return () => { scheduledTask.cancelled = true; };
    },
  });
  return { database, repository, scheduled, store };
}

test('note color survives storage, widget edit, completion, delete and undo', () => {
  const { database, repository, store } = createFixture();
  const actions = store.getState();
  actions.addTodo({ title: 'Paper', dueAt: 1_800_000_000_000, noteColor: 'blue' });
  const todo = repository.getActiveTodos()[0];
  assert.equal(todo.noteColor, 'blue');
  actions.updateTodo(todo.id, { noteColor: 'mint' });
  repository.updateFromWidget({ id: todo.id, title: 'Changed', updatedAt: todo.updatedAt + 10 });
  actions.hydrate();
  assert.equal(store.getState().activeTodos[0].noteColor, 'mint');
  actions.toggleTodo(todo.id);
  actions.deleteTodo(todo.id);
  actions.undoDelete();
  assert.equal(repository.getCompletedTodos()[0].noteColor, 'mint');
  database.close();
});

test('hydrate synchronizes todos and theme from local storage', () => {
  const { database, repository, store } = createFixture();
  repository.create({ title: 'Stored task' });
  repository.setTheme('peach-system');

  store.getState().hydrate();

  assert.equal(store.getState().activeTodos[0].title, 'Stored task');
  assert.equal(store.getState().theme, 'peach-system');
  assert.equal(store.getState().isHydrated, true);
  database.close();
});

test('addTodo updates state and persists the same optimistic item', () => {
  const { database, repository, store } = createFixture();

  store.getState().addTodo({ title: '  New task  ', urgency: 'urgent' });

  const stateTodo = store.getState().activeTodos[0];
  const persistedTodo = repository.getActiveTodos()[0];
  assert.equal(stateTodo.title, 'New task');
  assert.equal(stateTodo.id, persistedTodo.id);
  assert.equal(stateTodo.urgency, 'urgent');
  database.close();
});

test('toggleTodo immediately moves an active todo to completed', () => {
  const { database, store } = createFixture();
  store.getState().addTodo({ title: 'Complete me' });
  const id = store.getState().activeTodos[0].id;

  store.getState().toggleTodo(id);

  assert.equal(store.getState().activeTodos.length, 0);
  assert.equal(store.getState().completedTodos[0].id, id);
  database.close();
});

test('deleteCompletedTodo permanently removes an archived item without creating undo state', () => {
  const { database, repository, scheduled, store } = createFixture();
  store.getState().addTodo({ title: 'Archived task' });
  const id = store.getState().activeTodos[0].id;
  store.getState().toggleTodo(id);

  store.getState().deleteCompletedTodo(id);

  assert.equal(store.getState().completedTodos.length, 0);
  assert.equal(repository.getCompletedTodos().length, 0);
  assert.equal(store.getState().undoTodo, null);
  assert.equal(scheduled.length, 0);
  database.close();
});

test('deleteTodo exposes a three-second undo buffer and undo restores position', () => {
  const { database, repository, scheduled, store } = createFixture();
  store.getState().addTodo({ title: 'Keep me' });
  store.getState().addTodo({ title: 'Delete me' });
  const deleted = store.getState().activeTodos[0];

  store.getState().deleteTodo(deleted.id);

  assert.equal(store.getState().undoTodo?.id, deleted.id);
  assert.equal(scheduled[0].delay, 3000);
  store.getState().undoDelete();
  assert.deepEqual(store.getState().activeTodos.map(({ id }) => id), repository.getActiveTodos().map(({ id }) => id));
  assert.equal(store.getState().undoTodo, null);
  database.close();
});

test('undo buffer expires when its timer completes', () => {
  const { database, scheduled, store } = createFixture();
  store.getState().addTodo({ title: 'Temporary' });
  const id = store.getState().activeTodos[0].id;
  store.getState().deleteTodo(id);

  scheduled[0].task();

  assert.equal(store.getState().undoTodo, null);
  database.close();
});

test('reorderTodo keeps optimistic and persisted order aligned', () => {
  const { database, repository, store } = createFixture();
  store.getState().addTodo({ title: 'First' });
  store.getState().addTodo({ title: 'Second' });
  store.getState().addTodo({ title: 'Third' });
  const movedId = store.getState().activeTodos[2].id;

  store.getState().reorderTodo(movedId, 1);

  assert.deepEqual(store.getState().activeTodos.map(({ id }) => id), repository.getActiveTodos().map(({ id }) => id));
  database.close();
});

test('setTheme updates state and the persisted preference', () => {
  const { database, repository, store } = createFixture();

  store.getState().setTheme('mint-dark');

  assert.equal(store.getState().theme, 'mint-dark');
  assert.equal(repository.getTheme(), 'mint-dark');
  database.close();
});

test('optimistic add rolls state back when persistence fails', () => {
  const { database, repository, store } = createFixture();
  repository.insert = () => { throw new Error('disk full'); };

  assert.throws(() => store.getState().addTodo({ title: 'Cannot persist' }), /disk full/);
  assert.equal(store.getState().activeTodos.length, 0);
  database.close();
});

test('addTodo refuses past deadlines while updateTodo preserves edits on already-overdue tasks', () => {
  const { database, repository, store } = createFixture();

  store.getState().addTodo({ title: 'Past task', dueAt: 1_699_999_000_000 });
  assert.equal(store.getState().activeTodos.length, 0);
  assert.equal(repository.getActiveTodos().length, 0);

  // Insert an already-overdue historical todo directly into storage and hydrate.
  repository.insert({
    id: 'overdue-1',
    title: 'Old overdue task',
    urgency: 'normal',
    dueAt: 1_600_000_000_000,
    isCompleted: false,
    completedAt: null,
    orderKey: 0,
    createdAt: 1_500_000_000_000,
    updatedAt: 1_500_000_000_000,
  });
  store.getState().hydrate();

  // Editing title/urgency without changing the overdue dueAt is allowed.
  store.getState().updateTodo('overdue-1', {
    title: 'Clarified overdue task',
    urgency: 'urgent',
    dueAt: 1_600_000_000_000,
  });
  assert.equal(store.getState().activeTodos[0].title, 'Clarified overdue task');
  assert.equal(store.getState().activeTodos[0].urgency, 'urgent');

  // Assigning a new past deadline is blocked.
  store.getState().updateTodo('overdue-1', {
    title: 'Should not apply',
    dueAt: 1_650_000_000_000,
  });
  assert.equal(store.getState().activeTodos[0].title, 'Clarified overdue task');
  assert.equal(store.getState().activeTodos[0].dueAt, 1_600_000_000_000);
  database.close();
});
