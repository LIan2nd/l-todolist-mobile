import type { UrgencyLevel } from '../types/todo.ts';

const URGENCY_ORDER: readonly UrgencyLevel[] = ['normal', 'high', 'urgent'];

export function isPastDeadline(dueAt: number | null | undefined, now = Date.now()): boolean {
  return dueAt !== null && dueAt !== undefined && dueAt <= now;
}

export function canSubmitTodo(title: string, dueAt: number | null = null, now = Date.now()): boolean {
  return title.trim().length > 0 && !isPastDeadline(dueAt, now);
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

export function createDefaultCustomDeadline(now = Date.now()): number {
  const todayEnd = createEndOfDayDeadline(0, now);
  if (todayEnd <= now) {
    const tomorrowMorning = new Date(now);
    tomorrowMorning.setDate(tomorrowMorning.getDate() + 1);
    tomorrowMorning.setHours(9, 0, 0, 0);
    return tomorrowMorning.getTime();
  }

  const nowDate = new Date(now);
  const buffered = new Date(now + 15 * 60_000);
  buffered.setSeconds(0, 0);
  const minutes = buffered.getMinutes();
  const remainder = minutes % 30;
  if (remainder !== 0) {
    buffered.setMinutes(minutes + (30 - remainder));
  }

  const crossedDay =
    buffered.getFullYear() !== nowDate.getFullYear() ||
    buffered.getMonth() !== nowDate.getMonth() ||
    buffered.getDate() !== nowDate.getDate();

  if (crossedDay || buffered.getTime() > todayEnd) {
    return todayEnd;
  }

  return buffered.getTime();
}

export function applyTimeToDate(dateTimestamp: number, timeTimestamp: number): number {
  const date = new Date(dateTimestamp);
  const time = new Date(timeTimestamp);
  date.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return date.getTime();
}
