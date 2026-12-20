import type { TodoItem } from '../types/todo.ts';

const DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

export function countCompletedToday(items: readonly Pick<TodoItem, 'completedAt'>[], now: Date): number {
  const today = dayKey(now);
  return items.filter((item) => item.completedAt !== null && dayKey(new Date(item.completedAt)) === today).length;
}

export function groupCompletedByDate<T extends Pick<TodoItem, 'completedAt'>>(items: readonly T[], now: Date) {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const groups: { key: string; label: string; data: T[] }[] = [];
  for (const item of items) {
    if (item.completedAt === null) continue;
    const date = new Date(item.completedAt);
    const key = dayKey(date);
    const last = groups.find((group) => group.key === key);
    if (last) last.data.push(item);
    else groups.push({ key, label: key === dayKey(now) ? 'Today' : key === dayKey(yesterday) ? 'Yesterday' : DATE_FORMATTER.format(date), data: [item] });
  }
  return groups.sort((a, b) => (b.data[0]?.completedAt ?? 0) - (a.data[0]?.completedAt ?? 0));
}
