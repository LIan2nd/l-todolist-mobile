import test from 'node:test';
import assert from 'node:assert/strict';

import { migrateDatabase } from '../src/db/schema.ts';
import { SqliteTodoRepository } from '../src/db/todoRepository.ts';
import { createTodoStore } from '../src/store/useTodoStore.ts';
import { buildWidgetSnapshot, parsePendingWidgetActions, serializeWidgetSnapshot } from '../src/widget/widgetSerializer.ts';
import { createWidgetSyncController } from '../src/widget/widgetSyncController.ts';
import { createTestDatabase } from './support/createTestDatabase.mjs';

function createFakeBridge(initialPending = []) {
  const snapshots = [];
  let pendingActions = [...initialPending];
  let actionSubscribers = new Set();
  let captureSubscribers = new Set();

  return {
    snapshots,
    getPending() {
      return pendingActions;
    },
    pushPending(actions) {
      pendingActions = [...pendingActions, ...actions];
      for (const listener of actionSubscribers) listener();
    },
    bridge: {
      isSupported: true,
      async setSnapshot(snapshotJson) {
        snapshots.push(JSON.parse(snapshotJson));
      },
      async getPendingActionsJson() {
        return JSON.stringify(pendingActions);
      },
      async ackPendingActions(actionIds) {
        const acked = new Set(actionIds);
        pendingActions = pendingActions.filter((action) => !acked.has(action.actionId));
      },
      async consumeCaptureRequest() {
        return false;
      },
      subscribePendingActions(listener) {
        actionSubscribers.add(listener);
        return () => actionSubscribers.delete(listener);
      },
      subscribeCaptureRequests(listener) {
        captureSubscribers.add(listener);
        return () => captureSubscribers.delete(listener);
      },
    },
  };
}

function createFixture(initialPending = []) {
  const database = createTestDatabase();
  let id = 0;
  let now = 1_700_000_000_000;
  migrateDatabase(database);

  const repository = new SqliteTodoRepository(database, {
    generateId: () => `todo-${++id}`,
    now: () => ++now,
  });
  const store = createTodoStore(repository, {
    generateId: () => `store-${++id}`,
    now: () => ++now,
  });
  const fake = createFakeBridge(initialPending);
  const controller = createWidgetSyncController({
    repository,
    store,
    bridge: fake.bridge,
    now: () => 1_790_000_000_000,
  });

  return { database, repository, store, fake, controller };
}

test('buildWidgetSnapshot keeps active todos sorted by orderKey and excludes completed items', () => {
  const snapshot = buildWidgetSnapshot({
    theme: 'mint-dark',
    activeTodos: [
      {
        id: 'b',
        title: 'Second',
        urgency: 'high',
        dueAt: 1_800_000_000_000,
        isCompleted: false,
        completedAt: null,
        orderKey: 1024,
        createdAt: 10,
        updatedAt: 10,
      },
      {
        id: 'done',
        title: 'Completed should be filtered',
        urgency: 'normal',
        dueAt: null,
        isCompleted: true,
        completedAt: 50,
        orderKey: -2048,
        createdAt: 5,
        updatedAt: 50,
      },
      {
        id: 'a',
        title: 'First',
        urgency: 'urgent',
        dueAt: null,
        isCompleted: false,
        completedAt: null,
        orderKey: 0,
        createdAt: 20,
        updatedAt: 20,
      },
    ],
  }, 1_790_000_000_000);

  assert.equal(snapshot.version, 1);
  assert.equal(snapshot.theme, 'mint-dark');
  assert.equal(snapshot.totalActiveCount, 2);
  assert.equal(snapshot.updatedAt, 1_790_000_000_000);
  assert.deepEqual(snapshot.activeTodos, [
    { id: 'a', title: 'First', urgency: 'urgent', dueAt: null, orderKey: 0 },
    { id: 'b', title: 'Second', urgency: 'high', dueAt: 1_800_000_000_000, orderKey: 1024 },
  ]);
  assert.equal(JSON.parse(serializeWidgetSnapshot(snapshot)).theme, 'mint-dark');
});

test('parsePendingWidgetActions deduplicates actionIds and ignores malformed records', () => {
  assert.deepEqual(parsePendingWidgetActions('not json'), []);
  assert.deepEqual(parsePendingWidgetActions('{"bad":true}'), []);

  const parsed = parsePendingWidgetActions(JSON.stringify([
    { actionId: 'a1', type: 'complete', todoId: 't1', completedAt: 1000 },
    { actionId: 'a1', type: 'complete', todoId: 't1', completedAt: 1001 },
    { actionId: '', type: 'complete', todoId: 't2', completedAt: 1002 },
    { actionId: 'a2', type: 'create', todoId: 'w1', title: 'Buy milk', urgency: 'high', createdAt: 1003 },
    { actionId: 'a2-missing-id', type: 'create', title: 'Missing id', createdAt: 1004 },
    { actionId: 'a3', type: 'unknown', todoId: 't3' },
    { actionId: 'u1', type: 'update', todoId: 'w1', title: '  Buy oat milk  ', urgency: 'urgent', dueAt: 2000, updatedAt: 1005 },
    { actionId: 'u1', type: 'update', todoId: 'w1', title: 'Duplicate update', updatedAt: 1006 },
    { actionId: 'u-bad', type: 'update', todoId: 'w1', title: '   ', updatedAt: 1007 },
    { actionId: 'd1', type: 'delete', todoId: 'w2', deletedAt: 1008 },
    { actionId: 'd-bad', type: 'delete', todoId: 'w3', deletedAt: 0 },
  ]));

  assert.deepEqual(parsed, [
    { actionId: 'a1', type: 'complete', todoId: 't1', completedAt: 1000 },
    { actionId: 'a2', type: 'create', todoId: 'w1', title: 'Buy milk', urgency: 'high', dueAt: null, createdAt: 1003 },
    { actionId: 'u1', type: 'update', todoId: 'w1', title: 'Buy oat milk', urgency: 'urgent', dueAt: 2000, updatedAt: 1005 },
    { actionId: 'd1', type: 'delete', todoId: 'w2', deletedAt: 1008 },
  ]);
});

test('controller start reconciles pending widget completions before pushing snapshot', async () => {
  const { database, repository, store, fake, controller } = createFixture([
    { actionId: 'act-1', type: 'complete', todoId: 'missing-never-mind', completedAt: 1_750_000_000_000 },
  ]);
  const first = repository.create({ title: 'First task', urgency: 'high', dueAt: 1_800_000_000_000 });
  const second = repository.create({ title: 'Second task' });
  fake.pushPending([
    { actionId: 'act-2', type: 'complete', todoId: second.id, completedAt: 1_750_000_001_000 },
  ]);
  store.getState().hydrate();

  await controller.start();

  assert.deepEqual(store.getState().activeTodos.map((item) => item.id), [first.id]);
  assert.equal(store.getState().completedTodos[0].id, second.id);
  assert.equal(store.getState().completedTodos[0].completedAt, 1_750_000_001_000);
  assert.equal(fake.getPending().length, 0);
  assert.equal(fake.snapshots.at(-1)?.activeTodos.map((item) => item.id).join(','), first.id);
  controller.dispose();
  database.close();
});

test('controller pushes snapshot updates on store mutations without losing order or metadata', async () => {
  const { database, store, fake, controller } = createFixture();
  store.getState().hydrate();
  await controller.start();

  store.getState().addTodo({ title: 'Alpha', urgency: 'normal' });
  store.getState().addTodo({ title: 'Beta', urgency: 'urgent', dueAt: 1_850_000_000_000 });
  const alphaId = store.getState().activeTodos[1].id;
  store.getState().reorderTodo(alphaId, 0);
  store.getState().setTheme('mint-light');
  await new Promise((resolve) => setTimeout(resolve, 10));

  const latest = fake.snapshots.at(-1);
  assert.equal(latest?.theme, 'mint-light');
  assert.deepEqual(latest?.activeTodos.map((item) => item.title), ['Alpha', 'Beta']);
  assert.equal(latest?.activeTodos[1].urgency, 'urgent');
  assert.equal(latest?.activeTodos[1].dueAt, 1_850_000_000_000);
  controller.dispose();
  database.close();
});

test('controller reconciles live widget events while app is running', async () => {
  const { database, store, fake, controller } = createFixture();
  store.getState().hydrate();
  await controller.start();
  store.getState().addTodo({ title: 'Tap in widget' });
  const todoId = store.getState().activeTodos[0].id;

  fake.pushPending([
    { actionId: 'live-1', type: 'complete', todoId, completedAt: 1_760_000_000_000 },
  ]);
  await new Promise((resolve) => setTimeout(resolve, 10));

  assert.equal(store.getState().activeTodos.length, 0);
  assert.equal(store.getState().completedTodos[0].id, todoId);
  assert.equal(fake.getPending().length, 0);
  assert.equal(fake.snapshots.at(-1)?.activeTodos.length, 0);
  controller.dispose();
  database.close();
});

test('controller reconciles widget create followed by widget complete with exact todoId', async () => {
  const { database, repository, store, fake, controller } = createFixture([
    { actionId: 'act-create-1', type: 'create', todoId: 'widget-id-1', title: 'Buy matcha', urgency: 'normal', dueAt: null, createdAt: 1_770_000_000_000 },
    { actionId: 'act-create-2', type: 'create', todoId: 'widget-id-2', title: 'Walk dog', urgency: 'normal', dueAt: null, createdAt: 1_770_000_001_000 },
    { actionId: 'act-complete-1', type: 'complete', todoId: 'widget-id-1', completedAt: 1_770_000_002_000 },
  ]);
  const existing = repository.create({ title: 'Existing task' });
  store.getState().hydrate();

  await controller.start();

  assert.deepEqual(store.getState().activeTodos.map((item) => item.id), ['widget-id-2', existing.id]);
  assert.equal(store.getState().completedTodos[0].id, 'widget-id-1');
  assert.equal(store.getState().completedTodos[0].title, 'Buy matcha');
  assert.equal(store.getState().completedTodos[0].completedAt, 1_770_000_002_000);
  assert.equal(fake.getPending().length, 0);
  assert.deepEqual(fake.snapshots.at(-1)?.activeTodos.map((item) => item.id), ['widget-id-2', existing.id]);
  controller.dispose();
  database.close();
});

test('controller reconciles widget create with urgency and deadline metadata into store and snapshot', async () => {
  const dueAt = 1_880_000_000_000;
  const { database, store, fake, controller } = createFixture([
    {
      actionId: 'act-create-meta-1',
      type: 'create',
      todoId: 'widget-meta-1',
      title: 'Pay electricity bill',
      urgency: 'urgent',
      dueAt,
      createdAt: 1_775_000_000_000,
    },
  ]);
  store.getState().hydrate();

  await controller.start();

  const active = store.getState().activeTodos[0];
  assert.equal(active.id, 'widget-meta-1');
  assert.equal(active.title, 'Pay electricity bill');
  assert.equal(active.urgency, 'urgent');
  assert.equal(active.dueAt, dueAt);
  assert.equal(fake.getPending().length, 0);
  const snapshotItem = fake.snapshots.at(-1)?.activeTodos[0];
  assert.equal(snapshotItem?.urgency, 'urgent');
  assert.equal(snapshotItem?.dueAt, dueAt);
  controller.dispose();
  database.close();
});

test('native bridge commit refreshes hydrated JS state even without pending widget actions', async () => {
  const { database, repository, store, fake, controller } = createFixture();
  store.getState().hydrate();
  await controller.start();
  const created = repository.create({ title: 'Committed by native bridge' });
  await controller.reconcileFromWidget();
  assert.deepEqual(store.getState().activeTodos.map(todo => todo.id), [created.id]);
  assert.deepEqual(fake.snapshots.at(-1).activeTodos.map(todo => todo.id), [created.id]);
  repository.delete(created.id);
  await controller.reconcileFromWidget();
  assert.equal(store.getState().activeTodos.length, 0);
  controller.dispose();
  database.close();
});

test('controller reconciles widget edit and delete actions into SQLite, store, and snapshot without stale cache', async () => {
  const { database, repository, store, fake, controller } = createFixture([
    { actionId: 'act-create-w', type: 'create', todoId: 'widget-edit-1', title: 'Draft note', urgency: 'normal', dueAt: null, createdAt: 1_780_000_000_000 },
    { actionId: 'act-update-w', type: 'update', todoId: 'widget-edit-1', title: 'Final note', urgency: 'urgent', dueAt: 1_890_000_000_000, updatedAt: 1_780_000_010_000 },
  ]);
  const existing = repository.create({ title: 'Existing item', urgency: 'normal' });
  const toDelete = repository.create({ title: 'Remove via widget' });
  store.getState().hydrate();

  await controller.start();

  assert.deepEqual(store.getState().activeTodos.map((t) => t.id), ['widget-edit-1', toDelete.id, existing.id]);
  assert.equal(store.getState().activeTodos[0].title, 'Final note');
  assert.equal(store.getState().activeTodos[0].urgency, 'urgent');
  assert.equal(store.getState().activeTodos[0].dueAt, 1_890_000_000_000);
  assert.equal(fake.getPending().length, 0);

  // Simulate backgrounded app where user edits one item and deletes another from widget, then app resumes.
  fake.pushPending([
    { actionId: 'live-upd', type: 'update', todoId: existing.id, title: 'Updated in widget', urgency: 'high', dueAt: 1_895_000_000_000, updatedAt: 1_780_000_020_000 },
    { actionId: 'live-del', type: 'delete', todoId: toDelete.id, deletedAt: 1_780_000_030_000 },
    { actionId: 'live-del-missing', type: 'delete', todoId: 'missing-id', deletedAt: 1_780_000_040_000 },
  ]);
  await controller.reconcileFromWidget();

  assert.deepEqual(store.getState().activeTodos.map((t) => t.id), ['widget-edit-1', existing.id]);
  assert.equal(store.getState().activeTodos[1].title, 'Updated in widget');
  assert.equal(store.getState().activeTodos[1].urgency, 'high');
  assert.equal(store.getState().activeTodos[1].dueAt, 1_895_000_000_000);
  assert.equal(repository.getActiveTodos().length, 2);
  assert.equal(fake.getPending().length, 0);
  assert.deepEqual(fake.snapshots.at(-1)?.activeTodos.map((t) => t.title), ['Final note', 'Updated in widget']);

  // Chained create -> update -> delete while app is idle leaves no ghost todo in SQLite or store.
  fake.pushPending([
    { actionId: 'chain-c', type: 'create', todoId: 'ephemeral-w', title: 'Ephemeral', urgency: 'normal', dueAt: null, createdAt: 1_780_000_050_000 },
    { actionId: 'chain-u', type: 'update', todoId: 'ephemeral-w', title: 'Ephemeral edited', urgency: 'urgent', dueAt: null, updatedAt: 1_780_000_060_000 },
    { actionId: 'chain-d', type: 'delete', todoId: 'ephemeral-w', deletedAt: 1_780_000_070_000 },
  ]);
  await controller.reconcileFromWidget();

  assert.deepEqual(store.getState().activeTodos.map((t) => t.id), ['widget-edit-1', existing.id]);
  assert.equal(repository.getActiveTodos().length, 2);
  assert.equal(repository.getCompletedTodos().length, 0);
  controller.dispose();
  database.close();
});

test('uncomplete widget action parses and reopens a completed todo through replay', async () => {
  const parsed = parsePendingWidgetActions(JSON.stringify([
    { actionId: 'u1', type: 'uncomplete', todoId: 'todo-1', updatedAt: 1_790_000_000_000 },
    { actionId: 'u2', type: 'uncomplete', todoId: '', updatedAt: 1_790_000_000_000 },
    { actionId: 'u3', type: 'uncomplete', todoId: 'todo-1', updatedAt: 0 },
  ]));
  assert.deepEqual(parsed, [
    { actionId: 'u1', type: 'uncomplete', todoId: 'todo-1', updatedAt: 1_790_000_000_000 },
  ]);

  const { database, repository, fake, controller } = createFixture();
  const todo = repository.create({ title: 'Done then reopened', dueAt: 1_800_000_000_000 });
  repository.completeTodo(todo.id, 1_700_000_100_000);
  assert.equal(repository.getActiveTodos().length, 0);

  fake.pushPending([{ actionId: 'reopen', type: 'uncomplete', todoId: todo.id, updatedAt: 1_700_000_200_000 }]);
  await controller.start();

  assert.equal(repository.getActiveTodos().length, 1);
  assert.equal(repository.getCompletedTodos().length, 0);
  assert.equal(fake.getPending().length, 0);
  controller.dispose();
  database.close();
});
