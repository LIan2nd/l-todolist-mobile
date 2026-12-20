import test from 'node:test';
import assert from 'node:assert/strict';

import { createKeyboardDismissRunner } from '../src/utils/keyboardRunner.ts';

function createFakeKeyboard(initiallyVisible) {
  let visible = initiallyVisible;
  let dismissCalls = 0;
  let nextId = 0;
  const listeners = new Map();

  return {
    getDismissCalls: () => dismissCalls,
    getListenerCount: () => listeners.size,
    emitHide() {
      visible = false;
      for (const listener of [...listeners.values()]) {
        listener();
      }
    },
    api: {
      isVisible: () => visible,
      dismiss() {
        dismissCalls += 1;
      },
      addListener(eventName, listener) {
        assert.equal(eventName, 'keyboardDidHide');
        const id = ++nextId;
        listeners.set(id, listener);
        return {
          remove() {
            listeners.delete(id);
          },
        };
      },
    },
  };
}

function createFakeTimers() {
  let nextTimerId = 0;
  const timers = new Map();

  return {
    getActiveCount: () => timers.size,
    flush() {
      for (const [id, task] of [...timers.entries()]) {
        timers.delete(id);
        task();
      }
    },
    setTimeout(task) {
      const id = ++nextTimerId;
      timers.set(id, task);
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
  };
}

test('runs action immediately without dismissing when keyboard is already hidden', () => {
  const keyboard = createFakeKeyboard(false);
  const timers = createFakeTimers();
  const runAfterKeyboardDismiss = createKeyboardDismissRunner(keyboard.api, timers);
  let ran = 0;

  runAfterKeyboardDismiss(() => { ran += 1; });

  assert.equal(ran, 1);
  assert.equal(keyboard.getDismissCalls(), 0);
  assert.equal(keyboard.getListenerCount(), 0);
  assert.equal(timers.getActiveCount(), 0);
});

test('dismisses visible keyboard and waits for keyboardDidHide before running action', () => {
  const keyboard = createFakeKeyboard(true);
  const timers = createFakeTimers();
  const runAfterKeyboardDismiss = createKeyboardDismissRunner(keyboard.api, timers);
  let ran = 0;

  runAfterKeyboardDismiss(() => { ran += 1; });

  assert.equal(ran, 0);
  assert.equal(keyboard.getDismissCalls(), 1);
  assert.equal(keyboard.getListenerCount(), 1);
  assert.equal(timers.getActiveCount(), 1);

  keyboard.emitHide();

  assert.equal(ran, 1);
  assert.equal(keyboard.getListenerCount(), 0);
  assert.equal(timers.getActiveCount(), 0);
});

test('supersedes an earlier pending action when triggered again before keyboard hides', () => {
  const keyboard = createFakeKeyboard(true);
  const timers = createFakeTimers();
  const runAfterKeyboardDismiss = createKeyboardDismissRunner(keyboard.api, timers);
  const log = [];

  runAfterKeyboardDismiss(() => log.push('first'));
  runAfterKeyboardDismiss(() => log.push('second'));
  keyboard.emitHide();

  assert.deepEqual(log, ['second']);
  assert.equal(keyboard.getListenerCount(), 0);
  assert.equal(timers.getActiveCount(), 0);
});

test('runs action once via fallback timeout and cleans up listener when keyboardDidHide never fires', () => {
  const keyboard = createFakeKeyboard(true);
  const timers = createFakeTimers();
  const runAfterKeyboardDismiss = createKeyboardDismissRunner(keyboard.api, timers);
  let ran = 0;

  runAfterKeyboardDismiss(() => { ran += 1; });
  assert.equal(ran, 0);

  timers.flush();
  assert.equal(ran, 1);
  assert.equal(keyboard.getListenerCount(), 0);

  keyboard.emitHide();
  assert.equal(ran, 1);
});
