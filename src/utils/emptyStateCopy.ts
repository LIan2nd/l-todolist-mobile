import { getTimeSlot } from './placeholderPool.ts';

const QUIET_COPY = {
  morning: { headline: 'A serene morning.', subline: 'Begin whenever it pleases you.' },
  midday: { headline: 'An unhurried hour.', subline: 'No matters demand your attention.' },
  afternoon: { headline: 'A composed afternoon.', subline: 'The slate remains yours.' },
  night: { headline: 'All is quiet tonight.', subline: 'Rest at ease until the morrow.' },
} as const;

const DONE_HEADLINES = [
  'All matters settled.',
  'Splendidly accomplished.',
  'Everything is in order.',
  'Well attended to.',
] as const;

export function getEmptyStateCopy(now: Date, completedTodayCount: number) {
  if (completedTodayCount <= 0) return QUIET_COPY[getTimeSlot(now)];
  return {
    headline: DONE_HEADLINES[now.getDate() % DONE_HEADLINES.length],
    subline: completedTodayCount === 1
      ? '1 matter concluded today. Do rest at ease.'
      : `${completedTodayCount} matters concluded today. Perhaps take your repose.`,
  };
}
