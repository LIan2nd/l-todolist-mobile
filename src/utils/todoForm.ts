import type { UrgencyLevel } from '../types/todo.ts';

const URGENCY_ORDER: readonly UrgencyLevel[] = ['normal', 'high', 'urgent'];

export function canSubmitTodo(title: string): boolean {
  return title.trim().length > 0;
}

export function getNextUrgency(current: UrgencyLevel): UrgencyLevel {
  const currentIndex = URGENCY_ORDER.indexOf(current);
  return URGENCY_ORDER[(currentIndex + 1) % URGENCY_ORDER.length] ?? 'normal';
}

export function createEndOfDayDeadline(daysFromToday: number, now = Date.now()): number {
  const deadline = new Date(now);
  deadline.setDate(deadline.getDate() + daysFromToday);
  deadline.setHours(23, 59, 0, 0);
  return deadline.getTime();
}

export function applyTimeToDate(dateTimestamp: number, timeTimestamp: number): number {
  const date = new Date(dateTimestamp);
  const time = new Date(timeTimestamp);
  date.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return date.getTime();
}
