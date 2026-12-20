export function getTimeSlot(now: Date): 'morning' | 'midday' | 'afternoon' | 'night' {
  const hour = now.getHours();
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 15) return 'midday';
  if (hour >= 15 && hour < 19) return 'afternoon';
  return 'night';
}

export const PLACEHOLDER_POOLS = {
  morning: [
    'Start with a glass of water...',
    'Clear the morning inbox...',
    "Review today's key priorities...",
    'Tidy the desk before work...',
    'Brew a fresh cup of tea...',
  ],
  midday: [
    'Send that overdue reply...',
    'Wrap up the morning draft...',
    'Take a short break for lunch...',
    'Check in on afternoon plans...',
    'Pick up a midday coffee...',
  ],
  afternoon: [
    'Close out lingering tasks...',
    'Fit in an evening workout...',
    'Run a quick household errand...',
    'Step outside for a late walk...',
    'Tie up loose ends before dusk...',
  ],
  night: [
    'Pack essentials for tomorrow...',
    "Lay out tomorrow's outfit...",
    'Jot down a note for morning...',
    'Wind down away from screens...',
    'Set the alarm and turn in...',
  ],
} as const;

export function getAllPlaceholders(): string[] {
  return Object.values(PLACEHOLDER_POOLS).flat();
}

export function pickTimeAwarePlaceholder(now: Date, previous?: string): string {
  const pool = PLACEHOLDER_POOLS[getTimeSlot(now)];
  const choices = pool.filter((value) => value !== previous);
  return choices[Math.floor(Math.random() * choices.length)] ?? pool[0];
}
