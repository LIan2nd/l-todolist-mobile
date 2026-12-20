const TIME_FORMATTER = new Intl.DateTimeFormat('en', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
});

function getDayStart(timestamp: number): number {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function formatTodoDate(dueAt: number, now = Date.now()): string {
  const dayDifference = Math.round((getDayStart(dueAt) - getDayStart(now)) / 86_400_000);
  const time = TIME_FORMATTER.format(dueAt);

  if (dayDifference === 0) return `Today, ${time}`;
  if (dayDifference === 1) return 'Tomorrow';
  return DATE_FORMATTER.format(dueAt);
}

export function isTodoOverdue(dueAt: number | null, isCompleted: boolean, now = Date.now()): boolean {
  return dueAt !== null && !isCompleted && now > dueAt;
}
