import type {
  CreateTodoInput,
  ThemePreference,
  TodoItem,
  UpdateTodoInput,
  UrgencyLevel,
} from '../types/todo.ts';
import { createRebalancedOrderKeys, getMidpointOrderKey, getTopOrderKey, needsOrderKeyRebalance } from '../utils/orderKey.ts';
import { createTodoId } from '../utils/id.ts';
import { isPastDeadline } from '../utils/todoForm.ts';
import type { DatabaseConnection } from './schema.ts';

interface TodoRow {
  id: string;
  title: string;
  urgency: UrgencyLevel;
  due_at: number | null;
  note_color: TodoItem['noteColor'];
  is_completed: number;
  completed_at: number | null;
  order_key: number;
  created_at: number;
  updated_at: number;
}

interface RepositoryDependencies {
  generateId: () => string;
  now: () => number;
}

export interface CreateWidgetTodoInput {
  id: string;
  title: string;
  urgency?: UrgencyLevel;
  dueAt?: number | null;
  createdAt: number;
  noteColor?: TodoItem['noteColor'];
}

export interface UpdateWidgetTodoInput {
  id: string;
  title: string;
  urgency?: UrgencyLevel;
  dueAt?: number | null;
  updatedAt: number;
  noteColor?: TodoItem['noteColor'];
}

export interface TodoRepository {
  getActiveTodos(): TodoItem[];
  getCompletedTodos(): TodoItem[];
  create(input: CreateTodoInput): TodoItem;
  createFromWidget(input: CreateWidgetTodoInput): TodoItem | null;
  updateFromWidget(input: UpdateWidgetTodoInput): TodoItem | null;
  deleteFromWidget(id: string): TodoItem | null;
  insert(todo: TodoItem): void;
  update(id: string, input: UpdateTodoInput): TodoItem;
  toggleComplete(id: string): TodoItem;
  completeTodo(id: string, completedAt?: number): TodoItem | null;
  uncompleteTodo(id: string, updatedAt?: number): TodoItem | null;
  delete(id: string): TodoItem;
  restore(todo: TodoItem): void;
  reorder(id: string, previousKey: number | null, nextKey: number | null): TodoItem[] | null;
  getTheme(): ThemePreference;
  setTheme(theme: ThemePreference): void;
}

const DEFAULT_DEPENDENCIES: RepositoryDependencies = {
  generateId: createTodoId,
  now: () => Date.now(),
};

function mapTodoRow(row: TodoRow): TodoItem {
  return {
    id: row.id,
    title: row.title,
    urgency: row.urgency,
    dueAt: row.due_at,
    ...(row.note_color ? { noteColor: row.note_color } : {}),
    isCompleted: row.is_completed === 1,
    completedAt: row.completed_at,
    orderKey: row.order_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SqliteTodoRepository implements TodoRepository {
  private readonly database: DatabaseConnection;
  private readonly dependencies: RepositoryDependencies;

  constructor(
    database: DatabaseConnection,
    dependencies: Partial<RepositoryDependencies> = {},
  ) {
    this.database = database;
    this.dependencies = { ...DEFAULT_DEPENDENCIES, ...dependencies };
  }

  getActiveTodos(): TodoItem[] {
    return this.getTodos('is_completed = 0 ORDER BY order_key ASC');
  }

  getCompletedTodos(): TodoItem[] {
    return this.getTodos('is_completed = 1 ORDER BY completed_at DESC');
  }

  create(input: CreateTodoInput): TodoItem {
    const title = this.requireTitle(input.title);
    const now = this.dependencies.now();
    if (isPastDeadline(input.dueAt, now)) {
      throw new Error('Todo deadline cannot be in the past');
    }
    const first = this.database.getFirstSync<{ order_key: number }>(
      'SELECT order_key FROM todos WHERE is_completed = 0 ORDER BY order_key ASC LIMIT 1',
    );
    const todo: TodoItem = {
      id: this.dependencies.generateId(), title, urgency: input.urgency ?? 'normal', dueAt: input.dueAt ?? null,
      ...(input.noteColor ? { noteColor: input.noteColor } : {}),
      isCompleted: false, completedAt: null, orderKey: getTopOrderKey(first?.order_key ?? null), createdAt: now, updatedAt: now,
    };
    this.insert(todo);
    return todo;
  }

  createFromWidget(input: CreateWidgetTodoInput): TodoItem | null {
    const id = input.id.trim();
    const title = input.title.trim();
    if (id.length === 0 || title.length === 0) return null;
    if (input.dueAt !== undefined && input.dueAt !== null && input.dueAt <= input.createdAt) {
      return null;
    }

    const existing = this.getTodo(id);
    if (existing !== null) return existing;

    const first = this.database.getFirstSync<{ order_key: number }>(
      'SELECT order_key FROM todos WHERE is_completed = 0 ORDER BY order_key ASC LIMIT 1',
    );
    const todo: TodoItem = {
      id,
      title,
      urgency: input.urgency ?? 'normal',
      dueAt: input.dueAt ?? null,
      ...(input.noteColor ? { noteColor: input.noteColor } : {}),
      isCompleted: false,
      completedAt: null,
      orderKey: getTopOrderKey(first?.order_key ?? null),
      createdAt: input.createdAt,
      updatedAt: input.createdAt,
    };
    this.insert(todo);
    return todo;
  }

  update(id: string, input: UpdateTodoInput): TodoItem {
    const current = this.requireTodo(id);
    const now = this.dependencies.now();
    if (
      input.dueAt !== undefined &&
      input.dueAt !== null &&
      input.dueAt !== current.dueAt &&
      isPastDeadline(input.dueAt, now)
    ) {
      throw new Error('Todo deadline cannot be in the past');
    }
    const updated = {
      ...current,
      ...(input.noteColor === undefined ? {} : { noteColor: input.noteColor }),
      ...(input.title === undefined ? {} : { title: this.requireTitle(input.title) }),
      ...(input.urgency === undefined ? {} : { urgency: input.urgency }),
      ...(input.dueAt === undefined ? {} : { dueAt: input.dueAt }),
      updatedAt: now,
    };
    this.database.runSync(
      'UPDATE todos SET title = ?, urgency = ?, due_at = ?, note_color = ?, updated_at = ? WHERE id = ?',
      updated.title, updated.urgency, updated.dueAt, updated.noteColor ?? null, updated.updatedAt, id,
    );
    return updated;
  }

  updateFromWidget(input: UpdateWidgetTodoInput): TodoItem | null {
    const id = input.id.trim();
    const title = input.title.trim();
    if (id.length === 0 || title.length === 0) return null;

    const current = this.getTodo(id);
    if (current === null || current.isCompleted) return null;
    if (
      input.dueAt !== undefined &&
      input.dueAt !== null &&
      input.dueAt !== current.dueAt &&
      input.dueAt <= input.updatedAt
    ) {
      return null;
    }

    const updated: TodoItem = {
      ...current,
      title,
      urgency: input.urgency ?? current.urgency,
      dueAt: input.dueAt === undefined ? current.dueAt : input.dueAt,
      ...(input.noteColor === undefined ? {} : { noteColor: input.noteColor }),
      updatedAt: Math.max(current.updatedAt, input.updatedAt),
    };
    this.database.runSync(
      'UPDATE todos SET title = ?, urgency = ?, due_at = ?, note_color = ?, updated_at = ? WHERE id = ?',
      updated.title,
      updated.urgency,
      updated.dueAt,
      updated.noteColor ?? null,
      updated.updatedAt,
      id,
    );
    return updated;
  }

  deleteFromWidget(id: string): TodoItem | null {
    const normalizedId = id.trim();
    if (normalizedId.length === 0) return null;

    const current = this.getTodo(normalizedId);
    if (current === null) return null;

    this.database.runSync('DELETE FROM todos WHERE id = ?', normalizedId);
    return current;
  }

  toggleComplete(id: string): TodoItem {
    const current = this.requireTodo(id);
    const now = this.dependencies.now();
    const isCompleted = !current.isCompleted;
    const completedAt = isCompleted ? now : null;
    this.database.runSync(
      'UPDATE todos SET is_completed = ?, completed_at = ?, updated_at = ? WHERE id = ?',
      isCompleted ? 1 : 0, completedAt, now, id,
    );
    return { ...current, isCompleted, completedAt, updatedAt: now };
  }

  completeTodo(id: string, completedAt?: number): TodoItem | null {
    const current = this.getTodo(id);
    if (current === null) return null;
    if (current.isCompleted) return current;

    const timestamp = completedAt ?? this.dependencies.now();
    const updatedAt = Math.max(current.updatedAt, timestamp);
    this.database.runSync(
      'UPDATE todos SET is_completed = 1, completed_at = ?, updated_at = ? WHERE id = ?',
      timestamp,
      updatedAt,
      id,
    );
    return {
      ...current,
      isCompleted: true,
      completedAt: timestamp,
      updatedAt,
    };
  }

  uncompleteTodo(id: string, updatedAt?: number): TodoItem | null {
    const current = this.getTodo(id);
    if (current === null) return null;
    if (!current.isCompleted) return current;

    const timestamp = updatedAt ?? this.dependencies.now();
    const nextUpdatedAt = Math.max(current.updatedAt, timestamp);
    this.database.runSync(
      'UPDATE todos SET is_completed = 0, completed_at = NULL, updated_at = ? WHERE id = ?',
      nextUpdatedAt,
      id,
    );
    return { ...current, isCompleted: false, completedAt: null, updatedAt: nextUpdatedAt };
  }

  delete(id: string): TodoItem {
    const todo = this.requireTodo(id);
    this.database.runSync('DELETE FROM todos WHERE id = ?', id);
    return todo;
  }

  restore(todo: TodoItem): void {
    this.insert(todo);
  }

  insert(todo: TodoItem): void {
    this.database.runSync(
      `INSERT INTO todos
        (id, title, urgency, due_at, is_completed, completed_at, order_key, created_at, updated_at, note_color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      todo.id, todo.title, todo.urgency, todo.dueAt, todo.isCompleted ? 1 : 0, todo.completedAt,
      todo.orderKey, todo.createdAt, todo.updatedAt, todo.noteColor ?? null,
    );
  }

  reorder(id: string, previousKey: number | null, nextKey: number | null): TodoItem[] | null {
    const orderKey = getMidpointOrderKey(previousKey, nextKey);
    this.database.runSync(
      'UPDATE todos SET order_key = ?, updated_at = ? WHERE id = ? AND is_completed = 0',
      orderKey, this.dependencies.now(), id,
    );
    if (previousKey === null || nextKey === null || !needsOrderKeyRebalance(previousKey, nextKey)) return null;
    return this.rebalanceActive();
  }

  getTheme(): ThemePreference {
    const preference = this.database.getFirstSync<{ value: string }>(
      "SELECT value FROM app_prefs WHERE key = 'theme'",
    )?.value;
    if (preference === 'dark' || preference === 'night') return 'peach-dark';
    if (preference === 'light') return 'peach-light';
    if (preference === 'system' || preference === 'peach') return 'peach-system';
    if (preference === 'mint') return 'mint-system';
    if (
      preference !== undefined &&
      /^(peach|mint|seasonal|spring|summer|autumn|winter)-(system|light|dark)$/.test(preference)
    ) {
      return preference as ThemePreference;
    }
    return 'peach-system';
  }

  setTheme(theme: ThemePreference): void {
    this.database.runSync(
      "INSERT INTO app_prefs (key, value) VALUES ('theme', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      theme,
    );
  }

  private getTodos(clause: string): TodoItem[] {
    return this.database.getAllSync<TodoRow>(`SELECT * FROM todos WHERE ${clause}`).map(mapTodoRow);
  }

  private getTodo(id: string): TodoItem | null {
    const row = this.database.getFirstSync<TodoRow>('SELECT * FROM todos WHERE id = ?', id);
    return row === null ? null : mapTodoRow(row);
  }

  private requireTodo(id: string): TodoItem {
    const todo = this.getTodo(id);
    if (todo === null) throw new Error(`Todo not found: ${id}`);
    return todo;
  }

  private requireTitle(title: string): string {
    const trimmed = title.trim();
    if (trimmed.length === 0) throw new Error('Todo title cannot be blank');
    return trimmed;
  }

  private rebalanceActive(): TodoItem[] {
    const todos = this.getActiveTodos();
    const orderKeys = createRebalancedOrderKeys(todos.length);
    this.database.withTransactionSync(() => {
      todos.forEach((todo, index) => {
        this.database.runSync('UPDATE todos SET order_key = ? WHERE id = ?', orderKeys[index] ?? 0, todo.id);
      });
    });
    return todos.map((todo, index) => ({ ...todo, orderKey: orderKeys[index] ?? 0 }));
  }
}
