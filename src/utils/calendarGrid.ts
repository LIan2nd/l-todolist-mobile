import type { NoteColor, TodoItem } from '../types/todo.ts';

export const months = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'] as const;
export const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const noteColors: readonly NoteColor[] = ['yellow', 'mint', 'blue', 'pink'];

export type PinTopperVariant = 0 | 1 | 2 | 3;

export function getPinTopperVariant(key: string): PinTopperVariant {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bucket = (hash >>> 0) % 10;
  if (bucket < 3) return 0;
  if (bucket < 6) return 1;
  if (bucket < 8) return 2;
  return 3;
}

export function colorFor(todo: TodoItem): NoteColor {
  if (todo.noteColor && noteColors.includes(todo.noteColor)) return todo.noteColor;
  return noteColors[todo.id.charCodeAt(todo.id.length - 1) % noteColors.length] ?? 'yellow';
}

export function twoDigits(value: number) {
  return String(value).padStart(2, '0');
}

export function dateKey(date: Date) {
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

export function isPastCalendarDay(date: Date, now = new Date()): boolean {
  return dateKey(date) < dateKey(now);
}

// Anchor at local noon. Civil days can span 23 or 25 hours.
export function shiftMonth(date: Date, delta: number) {
  const month = date.getMonth() + delta;
  const last = new Date(date.getFullYear(), month + 1, 0).getDate();
  return new Date(date.getFullYear(), month, Math.min(last, date.getDate()), 12);
}

export function setMonthYear(date: Date, month: number, year: number): Date {
  const last = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(last, date.getDate()), 12);
}

export function yearPageStart(year: number): number {
  return year - 4;
}

export function monthGrid(date: Date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1, 12).getDay();
  return Array.from({ length: 42 }, (_, index) => new Date(year, month, 1 - first + index, 12));
}

export function groupDeadlines(todos: readonly TodoItem[]) {
  const days = new Map<string, TodoItem[]>();
  for (const todo of todos) {
    if (todo.dueAt === null) continue;
    const key = dateKey(new Date(todo.dueAt));
    const entries = days.get(key);
    if (entries) entries.push(todo);
    else days.set(key, [todo]);
  }
  return days;
}

export function pinnedCount(days: Map<string, TodoItem[]>, date: Date, scope: 'day' | 'month') {
  const prefix = dateKey(date).slice(0, scope === 'day' ? 10 : 7);
  let count = 0;
  for (const [key, tasks] of days) {
    if (key.startsWith(prefix)) count += tasks.filter(task => !task.isCompleted).length;
  }
  return count;
}

export interface CalendarRequest {
  date: Date;
  overlay: 'day' | 'compose' | null;
}

export function parseCalendarRequest(input: unknown): CalendarRequest | null {
  if (!input || typeof input !== 'object') return null;
  const { openMode, focusDate, autoCompose, monthOnly } = input as Record<string, unknown>;
  if (openMode !== 'calendar' || typeof focusDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(focusDate)) return null;
  const date = new Date(Number(focusDate.slice(0, 4)), Number(focusDate.slice(5, 7)) - 1, Number(focusDate.slice(8)), 12);
  if (dateKey(date) !== focusDate) return null;
  return { date, overlay: monthOnly === true ? null : autoCompose === true ? 'compose' : 'day' };
}
