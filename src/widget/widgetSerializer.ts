import type { NoteColor, ThemePreference, TodoItem, UrgencyLevel } from '../types/todo.ts';
import type { PendingWidgetAction, WidgetSnapshot, WidgetTodoItem } from '../types/widget.ts';
import { countCompletedToday } from '../utils/groupCompletedByDate.ts';

interface BuildWidgetSnapshotInput {
  activeTodos: readonly TodoItem[];
  completedTodos?: readonly TodoItem[];
  theme: ThemePreference;
}

function isUrgencyLevel(value: unknown): value is UrgencyLevel {
  return value === 'normal' || value === 'high' || value === 'urgent';
}

function isNoteColor(value: unknown): value is NoteColor {
  return value === 'yellow' || value === 'mint' || value === 'blue' || value === 'pink';
}

function toWidgetTodoItem(todo: TodoItem): WidgetTodoItem {
  return {
    id: todo.id,
    title: todo.title,
    urgency: todo.urgency,
    dueAt: todo.dueAt,
    orderKey: todo.orderKey,
    ...(todo.noteColor ? { noteColor: todo.noteColor } : {}),
  };
}

export function buildWidgetSnapshot(
  input: BuildWidgetSnapshotInput,
  now = Date.now(),
): WidgetSnapshot {
  const activeTodos = input.activeTodos
    .filter((todo) => !todo.isCompleted)
    .slice()
    .sort((left, right) => left.orderKey - right.orderKey)
    .map(toWidgetTodoItem);

  return {
    version: 1,
    theme: input.theme,
    activeTodos,
    totalActiveCount: activeTodos.length,
    completedTodayCount: countCompletedToday(input.completedTodos ?? [], new Date(now)),
    updatedAt: now,
  };
}

export function serializeWidgetSnapshot(snapshot: WidgetSnapshot): string {
  return JSON.stringify(snapshot);
}

export function parsePendingWidgetActions(rawJson: string): PendingWidgetAction[] {
  if (rawJson.trim().length === 0) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const seenIds = new Set<string>();
  const actions: PendingWidgetAction[] = [];

  for (const entry of parsed) {
    if (entry === null || typeof entry !== 'object') continue;
    const record = entry as Record<string, unknown>;
    const actionId = typeof record.actionId === 'string' ? record.actionId.trim() : '';
    if (actionId.length === 0 || seenIds.has(actionId)) continue;

    if (record.type === 'complete') {
      const todoId = typeof record.todoId === 'string' ? record.todoId.trim() : '';
      const completedAt = typeof record.completedAt === 'number' && Number.isFinite(record.completedAt)
        ? record.completedAt
        : null;
      if (todoId.length === 0 || completedAt === null) continue;
      seenIds.add(actionId);
      actions.push({ actionId, type: 'complete', todoId, completedAt });
      continue;
    }

    if (record.type === 'create') {
      const todoId = typeof record.todoId === 'string' ? record.todoId.trim() : '';
      const title = typeof record.title === 'string' ? record.title.trim() : '';
      const urgency: UrgencyLevel = isUrgencyLevel(record.urgency) ? record.urgency : 'normal';
      const dueAt = typeof record.dueAt === 'number' && Number.isFinite(record.dueAt) ? record.dueAt : null;
      const createdAt = typeof record.createdAt === 'number' && Number.isFinite(record.createdAt)
        ? record.createdAt
        : null;
      if (todoId.length === 0 || title.length === 0 || createdAt === null) continue;
      const noteColor = isNoteColor(record.noteColor) ? record.noteColor : undefined;
      seenIds.add(actionId);
      actions.push({
        actionId,
        type: 'create',
        todoId,
        title,
        urgency,
        dueAt,
        createdAt,
        ...(noteColor ? { noteColor } : {}),
      });
      continue;
    }

    if (record.type === 'update') {
      const todoId = typeof record.todoId === 'string' ? record.todoId.trim() : '';
      const title = typeof record.title === 'string' ? record.title.trim() : '';
      const urgency: UrgencyLevel = isUrgencyLevel(record.urgency) ? record.urgency : 'normal';
      const dueAt = typeof record.dueAt === 'number' && Number.isFinite(record.dueAt) ? record.dueAt : null;
      const updatedAt = typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt) && record.updatedAt > 0
        ? record.updatedAt
        : null;
      if (todoId.length === 0 || title.length === 0 || updatedAt === null) continue;
      const noteColor = isNoteColor(record.noteColor) ? record.noteColor : undefined;
      seenIds.add(actionId);
      actions.push({
        actionId,
        type: 'update',
        todoId,
        title,
        urgency,
        dueAt,
        updatedAt,
        ...(noteColor ? { noteColor } : {}),
      });
      continue;
    }

    if (record.type === 'uncomplete') {
      const todoId = typeof record.todoId === 'string' ? record.todoId.trim() : '';
      const updatedAt = typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt) && record.updatedAt > 0
        ? record.updatedAt
        : null;
      if (todoId.length === 0 || updatedAt === null) continue;
      seenIds.add(actionId);
      actions.push({ actionId, type: 'uncomplete', todoId, updatedAt });
      continue;
    }

    if (record.type === 'delete') {
      const todoId = typeof record.todoId === 'string' ? record.todoId.trim() : '';
      const deletedAt = typeof record.deletedAt === 'number' && Number.isFinite(record.deletedAt) && record.deletedAt > 0
        ? record.deletedAt
        : null;
      if (todoId.length === 0 || deletedAt === null) continue;
      seenIds.add(actionId);
      actions.push({ actionId, type: 'delete', todoId, deletedAt });
    }
  }

  return actions;
}
