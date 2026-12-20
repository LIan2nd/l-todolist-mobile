import { Keyboard } from 'react-native';

import { createKeyboardDismissRunner } from './keyboardRunner.ts';

export const runAfterKeyboardDismiss = createKeyboardDismissRunner(
  {
    isVisible: () => Keyboard.isVisible(),
    dismiss: () => Keyboard.dismiss(),
    addListener: (eventName, listener) => Keyboard.addListener(eventName, listener),
  },
  {
    setTimeout: (task, delayMs) => setTimeout(task, delayMs),
    clearTimeout: (timerId) => clearTimeout(timerId),
  },
);
