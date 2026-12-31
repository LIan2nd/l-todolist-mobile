import test from 'node:test';
import assert from 'node:assert/strict';
import {
  colorFor,
  dateKey,
  getPinTopperVariant,
  groupDeadlines,
  isPastCalendarDay,
  monthGrid,
  parseCalendarRequest,
  pinnedCount,
  setMonthYear,
  shiftMonth,
  yearPageStart,
} from '../src/utils/calendarGrid.ts';

test('42 Sunday-first dates include adjacent months and leap days', () => {
  const december = monthGrid(new Date(2026, 11, 24));
  assert.equal(december.length, 42);
  assert.equal(dateKey(december[0]), '2026-11-29');
  assert.equal(dateKey(december.at(-1)), '2027-01-09');
  assert.equal(monthGrid(new Date(2024, 1, 1)).filter(date => date.getMonth() === 1).length, 29);
  for (let month = 0; month < 12; month++) {
    const grid = monthGrid(new Date(2026, month, 1));
    assert.equal(grid[0].getDay(), 0);
    assert.equal(grid[41].getDay(), 6);
    assert.equal(new Set(grid.map(dateKey)).size, 42);
  }
});

test('month navigation clamps to month end and crosses years both ways', () => {
  const january = shiftMonth(new Date(2026, 11, 31), 1);
  assert.equal(dateKey(january), '2027-01-31');
  assert.equal(dateKey(shiftMonth(january, -1)), '2026-12-31');
  assert.equal(dateKey(shiftMonth(january, 1)), '2027-02-28');
});

test('local civil dates and active counts across UTC midnight', t => {
  const previous = process.env.TZ;
  t.after(() => {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  });
  process.env.TZ = 'Asia/Jakarta';
  const dueAt = Date.parse('2026-12-31T17:01:00Z');
  const tasks = [{ dueAt }, { dueAt }, { dueAt, isCompleted: true }, { dueAt: null },
    { dueAt: dueAt - 120000 }, { dueAt: dueAt + 86400000 }];
  const days = groupDeadlines(tasks);
  assert.equal(days.size, 3);
  assert.equal(days.get('2027-01-01').length, 3);
  assert.equal(pinnedCount(days, new Date(dueAt), 'day'), 2);
  assert.equal(pinnedCount(days, new Date(dueAt), 'month'), 3);
  process.env.TZ = 'America/New_York';
  assert.equal(dateKey(new Date(dueAt)), '2026-12-31');
  assert.equal(new Set(monthGrid(new Date(2026, 2, 1)).map(dateKey)).size, 42);
});

test('widget launch validates real local dates and chooses day, composer or sheet', () => {
  const request = { openMode: 'calendar', focusDate: '2027-01-01' };
  assert.equal(dateKey(parseCalendarRequest(request).date), request.focusDate);
  assert.equal(parseCalendarRequest(request).overlay, 'day');
  assert.equal(parseCalendarRequest({ ...request, autoCompose: true }).overlay, 'compose');
  assert.equal(parseCalendarRequest({ ...request, monthOnly: true }).overlay, null);
  assert.equal(parseCalendarRequest({ ...request, focusDate: '2026-02-29' }), null);
  assert.equal(parseCalendarRequest({ ...request, openMode: 'home' }), null);
  assert.equal(parseCalendarRequest(null), null);
});

test('legacy tasks have stable colors until assigned explicitly', () => {
  assert.equal(colorFor({ id: 'abc1' }), 'mint');
  assert.equal(colorFor({ id: 'abc1', noteColor: 'pink' }), 'pink');
});

test('past calendar day comparison uses local civil dates', () => {
  const now = new Date(2026, 11, 24, 18, 30);
  assert.equal(isPastCalendarDay(new Date(2026, 11, 23, 23, 59), now), true);
  assert.equal(isPastCalendarDay(new Date(2026, 11, 24, 0, 1), now), false);
  assert.equal(isPastCalendarDay(new Date(2026, 11, 25, 0, 0), now), false);
});

test('setMonthYear jumps directly to chosen month and year with safe day clamping', () => {
  assert.equal(dateKey(setMonthYear(new Date(2027, 0, 31, 12), 1, 2027)), '2027-02-28');
  assert.equal(dateKey(setMonthYear(new Date(2028, 1, 29, 12), 1, 2027)), '2027-02-28');
  assert.equal(dateKey(setMonthYear(new Date(2028, 1, 29, 12), 1, 2032)), '2032-02-29');
  assert.equal(dateKey(setMonthYear(new Date(2027, 0, 31, 12), 3, 2029)), '2029-04-30');
  assert.equal(yearPageStart(2027), 2023);
});

test('getPinTopperVariant is deterministic and mixes bare pins with organic topper styles', () => {
  const counts = [0, 0, 0, 0];
  for (let day = 1; day <= 31; day++) {
    const key = `2026-12-${String(day).padStart(2, '0')}`;
    const first = getPinTopperVariant(key);
    const second = getPinTopperVariant(key);
    assert.equal(first, second);
    assert.ok(first >= 0 && first <= 3);
    counts[first] += 1;
  }
  const topped = counts[1] + counts[2] + counts[3];
  assert.ok(counts[0] > 0, 'some days stay bare so toppers look organic');
  assert.ok(counts[1] > 0 && counts[2] > 0 && counts[3] > 0, 'all three organic topper variants appear');
  assert.ok(topped >= 16 && topped <= 27, `expected organic topper ratio, got ${topped}/31`);
});
