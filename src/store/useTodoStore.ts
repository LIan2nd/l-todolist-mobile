import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';

import type { TodoRepository } from '../db/todoRepository.ts';
import type { CreateTodoInput, ThemePreference, TodoItem, UpdateTodoInput } from '../types/todo.ts';
import { getMidpointOrderKey, getTopOrderKey } from '../utils/orderKey.ts';
import { createTodoId } from '../utils/id.ts';
import { isPastDeadline } from '../utils/todoForm.ts';

const UNDO_DURATION_MS = 3000;

interface StoreDependencies {
  generateId: () => string;
  now: () => number;
  schedule: (task: () => void, delay: number) => () => void;
}

export interface TodoState {
  activeTodos: TodoItem[];
  completedTodos: TodoItem[];
  theme: ThemePreference;
  undoTodo: TodoItem | null;
  isHydrated: boolean;
  hydrate(): void;
  addTodo(input: CreateTodoInput): void;
  updateTodo(id: string, input: UpdateTodoInput): void;
  toggleTodo(id: string): void;
  deleteTodo(id: string): void;
  deleteCompletedTodo(id: string): void;
  undoDelete(): void;
  reorderTodo(id: string, targetIndex: number): void;
  setTheme(theme: ThemePreference): void;
}

export type TodoStore = StoreApi<TodoState>;

const DEFAULT_DEPENDENCIES: StoreDependencies = {
  generateId: createTodoId,
  now: () => Date.now(),
  schedule: (task, delay) => {
    const timer = setTimeout(task, delay);
    return () => clearTimeout(timer);
  },
};

function sortActive(todos: TodoItem[]): TodoItem[] {
  return [...todos].sort((left, right) => left.orderKey - right.orderKey);
}

function findTodo(state: TodoState, id: string): TodoItem | null {
  return [...state.activeTodos, ...state.completedTodos].find((todo) => todo.id === id) ?? null;
}

export function createTodoStore(
  repository: TodoRepository,
  dependencyOverrides: Partial<StoreDependencies> = {},
): TodoStore {
  const dependencies = { ...DEFAULT_DEPENDENCIES, ...dependencyOverrides };
  let cancelUndoTimer: (() => void) | null = null;

  return createStore<TodoState>((set, get) => ({
    activeTodos: [],
    completedTodos: [],
    theme: 'peach-system',
    undoTodo: null,
    isHydrated: false,

    hydrate: () => set({
      activeTodos: repository.getActiveTodos(),
      completedTodos: repository.getCompletedTodos(),
      theme: repository.getTheme(),
      isHydrated: true,
    }),

    addTodo: (input) => {
      const title = input.title.trim();
      if (title.length === 0) return;
      const now = dependencies.now();
      if (isPastDeadline(input.dueAt, now)) return;
      const previous = get().activeTodos;
      const todo: TodoItem = {
        id: dependencies.generateId(), title, urgency: input.urgency ?? 'normal', dueAt: input.dueAt ?? null,
        ...(input.noteColor ? { noteColor: input.noteColor } : {}),
        isCompleted: false, completedAt: null, orderKey: getTopOrderKey(previous[0]?.orderKey ?? null),
        createdAt: now, updatedAt: now,
      };
      set({ activeTodos: [todo, ...previous] });
      try {
        repository.insert(todo);
      } catch (error) {
        set({ activeTodos: previous });
        throw error;
      }
    },

    updateTodo: (id, input) => {
      const previous = get();
      const todo = findTodo(previous, id);
      if (todo === null) return;
      const now = dependencies.now();
      if (
        input.dueAt !== undefined &&
        input.dueAt !== null &&
        input.dueAt !== todo.dueAt &&
        isPastDeadline(input.dueAt, now)
      ) {
        return;
      }
      const optimistic = {
        ...todo,
        ...(input.noteColor === undefined ? {} : { noteColor: input.noteColor }),
        ...(input.title === undefined ? {} : { title: input.title.trim() }),
        ...(input.urgency === undefined ? {} : { urgency: input.urgency }),
        ...(input.dueAt === undefined ? {} : { dueAt: input.dueAt }),
        updatedAt: now,
      };
      set({
        activeTodos: previous.activeTodos.map((item) => item.id === id ? optimistic : item),
        completedTodos: previous.completedTodos.map((item) => item.id === id ? optimistic : item),
      });
      try {
        repository.update(id, input);
      } catch (error) {
        set({ activeTodos: previous.activeTodos, completedTodos: previous.completedTodos });
        throw error;
      }
    },

    toggleTodo: (id) => {
      const previous = get();
      const todo = findTodo(previous, id);
      if (todo === null) return;
      const now = dependencies.now();
      const toggled = { ...todo, isCompleted: !todo.isCompleted, completedAt: todo.isCompleted ? null : now, updatedAt: now };
      const activeTodos = toggled.isCompleted
        ? previous.activeTodos.filter((item) => item.id !== id)
        : sortActive([...previous.activeTodos, toggled]);
      const completedTodos = toggled.isCompleted
        ? [toggled, ...previous.completedTodos]
        : previous.completedTodos.filter((item) => item.id !== id);
      set({ activeTodos, completedTodos });
      try {
        repository.toggleComplete(id);
      } catch (error) {
        set({ activeTodos: previous.activeTodos, completedTodos: previous.completedTodos });
        throw error;
      }
    },

    deleteTodo: (id) => {
      const previous = get();
      const todo = findTodo(previous, id);
      if (todo === null) return;
      cancelUndoTimer?.();
      set({
        activeTodos: previous.activeTodos.filter((item) => item.id !== id),
        completedTodos: previous.completedTodos.filter((item) => item.id !== id),
        undoTodo: todo,
      });
      try {
        repository.delete(id);
      } catch (error) {
        set({ activeTodos: previous.activeTodos, completedTodos: previous.completedTodos, undoTodo: previous.undoTodo });
        throw error;
      }
      cancelUndoTimer = dependencies.schedule(() => set({ undoTodo: null }), UNDO_DURATION_MS);
    },

    deleteCompletedTodo: (id) => {
      const previous = get().completedTodos;
      if (!previous.some((todo) => todo.id === id)) return;
      set({ completedTodos: previous.filter((todo) => todo.id !== id) });
      try {
        repository.delete(id);
      } catch (error) {
        set({ completedTodos: previous });
        throw error;
      }
    },

    undoDelete: () => {
      const todo = get().undoTodo;
      if (todo === null) return;
      cancelUndoTimer?.();
      repository.restore(todo);
      set((state) => ({
        activeTodos: todo.isCompleted ? state.activeTodos : sortActive([...state.activeTodos, todo]),
        completedTodos: todo.isCompleted ? [todo, ...state.completedTodos] : state.completedTodos,
        undoTodo: null,
      }));
    },

    reorderTodo: (id, targetIndex) => {
      const previous = get().activeTodos;
      const sourceIndex = previous.findIndex((todo) => todo.id === id);
      if (sourceIndex < 0 || targetIndex < 0 || targetIndex >= previous.length) return;
      const reordered = [...previous];
      const [moved] = reordered.splice(sourceIndex, 1);
      if (moved === undefined) return;
      reordered.splice(targetIndex, 0, moved);
      const previousKey = reordered[targetIndex - 1]?.orderKey ?? null;
      const nextKey = reordered[targetIndex + 1]?.orderKey ?? null;
      reordered[targetIndex] = { ...moved, orderKey: getMidpointOrderKey(previousKey, nextKey) };
      set({ activeTodos: reordered });
      try {
        const rebalanced = repository.reorder(id, previousKey, nextKey);
        if (rebalanced !== null) set({ activeTodos: rebalanced });
      } catch (error) {
        set({ activeTodos: previous });
        throw error;
      }
    },

    setTheme: (theme) => {
      const previous = get().theme;
      set({ theme });
      try {
        repository.setTheme(theme);
      } catch (error) {
        set({ theme: previous });
        throw error;
      }
    },
  }));
}

let applicationStore: TodoStore | null = null;

export function initializeTodoStore(repository: TodoRepository): TodoStore {
  applicationStore = createTodoStore(repository);
  return applicationStore;
}

export function useTodoStore<T>(selector: (state: TodoState) => T): T {
  if (applicationStore === null) throw new Error('Todo store has not been initialized');
  return useStore(applicationStore, selector);
}
