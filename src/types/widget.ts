import type { NoteColor, ThemePreference, UrgencyLevel } from './todo.ts';

export interface WidgetTodoItem {
  id: string;
  title: string;
  urgency: UrgencyLevel;
  dueAt: number | null;
  orderKey: number;
  noteColor?: NoteColor;
}

export interface WidgetSnapshot {
  version: 1;
  theme: ThemePreference;
  activeTodos: WidgetTodoItem[];
  totalActiveCount: number;
  completedTodayCount: number;
  updatedAt: number;
}

export type PendingWidgetAction =
  | {
      actionId: string;
      type: 'complete';
      todoId: string;
      completedAt: number;
    }
  | {
      actionId: string;
      type: 'create';
      todoId: string;
      title: string;
      urgency: UrgencyLevel;
      dueAt: number | null;
      createdAt: number;
      noteColor?: NoteColor;
    }
  | {
      actionId: string;
      type: 'update';
      todoId: string;
      title: string;
      urgency: UrgencyLevel;
      dueAt: number | null;
      updatedAt: number;
      noteColor?: NoteColor;
    }
  | {
      actionId: string;
      type: 'uncomplete';
      todoId: string;
      updatedAt: number;
    }
  | {
      actionId: string;
      type: 'delete';
      todoId: string;
      deletedAt: number;
    };

export interface WidgetNativeBridge {
  readonly isSupported: boolean;
  setSnapshot(snapshotJson: string): Promise<void>;
  getPendingActionsJson(): Promise<string>;
  ackPendingActions(actionIds: string[]): Promise<void>;
  consumeCaptureRequest(): Promise<boolean>;
  subscribePendingActions(listener: () => void): () => void;
  subscribeCaptureRequests(listener: () => void): () => void;
}

export interface ReminderSettings {
  enabled: boolean;
  offsetsMinutes: number[];
  urgentPopupEnabled: boolean;
}

export type ReminderPermissionKind = 'notifications' | 'exact_alarm' | 'full_screen';

export interface ReminderPermissionStatus {
  notificationsGranted: boolean;
  exactAlarmGranted: boolean;
  fullScreenIntentGranted: boolean;
  apiLevel: number;
}
