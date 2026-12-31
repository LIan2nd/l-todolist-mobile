import type { TodoRepository } from '../db/todoRepository.ts';
import type { TodoStore } from '../store/useTodoStore.ts';
import type { PendingWidgetAction, WidgetNativeBridge } from '../types/widget.ts';
import {
  buildWidgetSnapshot,
  parsePendingWidgetActions,
  serializeWidgetSnapshot,
} from './widgetSerializer.ts';

interface WidgetSyncControllerOptions {
  repository: TodoRepository;
  store: TodoStore;
  bridge: WidgetNativeBridge;
  now?: () => number;
}

export interface WidgetSyncController {
  start(): Promise<void>;
  reconcileFromWidget(): Promise<void>;
  pushSnapshotToWidget(): Promise<void>;
  dispose(): void;
}

function applyPendingAction(repository: TodoRepository, action: PendingWidgetAction): void {
  if (action.type === 'complete') {
    repository.completeTodo(action.todoId, action.completedAt);
    return;
  }

  if (action.type === 'uncomplete') {
    repository.uncompleteTodo(action.todoId, action.updatedAt);
    return;
  }

  if (action.type === 'update') {
    repository.updateFromWidget({
      id: action.todoId,
      title: action.title,
      urgency: action.urgency,
      dueAt: action.dueAt,
      updatedAt: action.updatedAt,
      ...(action.noteColor ? { noteColor: action.noteColor } : {}),
    });
    return;
  }

  if (action.type === 'delete') {
    repository.deleteFromWidget(action.todoId);
    return;
  }

  if (action.title.trim().length > 0) {
    repository.createFromWidget({
      id: action.todoId,
      title: action.title,
      urgency: action.urgency,
      dueAt: action.dueAt,
      createdAt: action.createdAt,
      ...(action.noteColor ? { noteColor: action.noteColor } : {}),
    });
  }
}

export function createWidgetSyncController({
  repository,
  store,
  bridge,
  now = () => Date.now(),
}: WidgetSyncControllerOptions): WidgetSyncController {
  let disposed = false;
  let started = false;
  let isReconciling = false;
  let queue: Promise<void> = Promise.resolve();
  let unsubscribeStore: (() => void) | null = null;
  let unsubscribeBridge: (() => void) | null = null;

  const enqueue = (task: () => Promise<void>): Promise<void> => {
    const next = queue.then(task, task);
    queue = next.catch(() => {});
    return next;
  };

  const pushSnapshotNow = async (): Promise<void> => {
    if (disposed || !bridge.isSupported) return;
    const state = store.getState();
    const activeTodos = state.isHydrated ? state.activeTodos : repository.getActiveTodos();
    const completedTodos = state.isHydrated ? state.completedTodos : repository.getCompletedTodos();
    const theme = state.isHydrated ? state.theme : repository.getTheme();
    const snapshot = buildWidgetSnapshot({ activeTodos, completedTodos, theme }, now());
    await bridge.setSnapshot(serializeWidgetSnapshot(snapshot));
  };

  const reconcileNow = async (): Promise<void> => {
    if (disposed || !bridge.isSupported) return;
    const rawActions = await bridge.getPendingActionsJson();
    const actions = parsePendingWidgetActions(rawActions);

    isReconciling = true;
    try {
      for (const action of actions) {
        applyPendingAction(repository, action);
      }
      // Native bridge mutations commit directly to the same SQLite database.
      // Refresh even when no widget action needs replaying.
      store.getState().hydrate();
    } finally {
      isReconciling = false;
    }

    if (actions.length > 0) {
      await bridge.ackPendingActions(actions.map((action) => action.actionId));
    }

    await pushSnapshotNow();
  };

  const reconcileFromWidget = (): Promise<void> => enqueue(reconcileNow);
  const pushSnapshotToWidget = (): Promise<void> => enqueue(pushSnapshotNow);

  const start = async (): Promise<void> => {
    if (disposed || !bridge.isSupported) return;
    if (!started) {
      started = true;
      unsubscribeStore = store.subscribe((state, previousState) => {
        if (disposed || isReconciling || !state.isHydrated) return;
        if (
          state.activeTodos === previousState.activeTodos &&
          state.completedTodos === previousState.completedTodos &&
          state.theme === previousState.theme
        ) {
          return;
        }
        void pushSnapshotToWidget();
      });

      unsubscribeBridge = bridge.subscribePendingActions(() => {
        if (!disposed) void reconcileFromWidget();
      });
    }

    await reconcileFromWidget();
  };

  const dispose = (): void => {
    disposed = true;
    unsubscribeStore?.();
    unsubscribeStore = null;
    unsubscribeBridge?.();
    unsubscribeBridge = null;
  };

  return {
    start,
    reconcileFromWidget,
    pushSnapshotToWidget,
    dispose,
  };
}
