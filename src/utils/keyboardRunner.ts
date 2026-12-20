export interface KeyboardSubscription {
  remove(): void;
}

export interface KeyboardAdapter {
  isVisible(): boolean;
  dismiss(): void;
  addListener(eventName: 'keyboardDidHide', listener: () => void): KeyboardSubscription;
}

export interface TimerAdapter<TTimer = ReturnType<typeof setTimeout>> {
  setTimeout(task: () => void, delayMs: number): TTimer;
  clearTimeout(timerId: TTimer): void;
}

const FALLBACK_DISMISS_TIMEOUT_MS = 260;

export function createKeyboardDismissRunner<TTimer = ReturnType<typeof setTimeout>>(
  keyboard: KeyboardAdapter,
  timers: TimerAdapter<TTimer>,
  fallbackMs = FALLBACK_DISMISS_TIMEOUT_MS,
): (action: () => void) => void {
  let cancelPending: (() => void) | null = null;

  return (action: () => void) => {
    cancelPending?.();
    cancelPending = null;

    if (!keyboard.isVisible()) {
      action();
      return;
    }

    let settled = false;
    let subscription: KeyboardSubscription | null = null;
    let timerId: TTimer | null = null;

    const cleanup = () => {
      subscription?.remove();
      subscription = null;
      if (timerId !== null) {
        timers.clearTimeout(timerId);
        timerId = null;
      }
      cancelPending = null;
    };

    const complete = () => {
      if (settled) return;
      settled = true;
      cleanup();
      action();
    };

    cancelPending = () => {
      settled = true;
      cleanup();
    };

    subscription = keyboard.addListener('keyboardDidHide', complete);
    timerId = timers.setTimeout(complete, fallbackMs);
    keyboard.dismiss();
  };
}
