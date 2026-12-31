import test from 'node:test';
import assert from 'node:assert/strict';

import * as tokens from '../src/theme/tokens.ts';

test('each color theme follows the device scheme in system appearance', () => {
  assert.equal(typeof tokens.resolveTheme, 'function');
  assert.equal(tokens.resolveTheme('peach-system', 'light').id, 'peach-light');
  assert.equal(tokens.resolveTheme('peach-system', 'dark').id, 'peach-dark');
  assert.equal(tokens.resolveTheme('mint-system', 'light').id, 'mint-light');
  assert.equal(tokens.resolveTheme('mint-system', 'dark').id, 'mint-dark');
});

test('explicit appearance overrides the device color scheme', () => {
  assert.equal(tokens.resolveTheme('mint-light', 'dark').id, 'mint-light');
  assert.equal(tokens.resolveTheme('peach-dark', 'light').id, 'peach-dark');
});

test('theme preference helpers preserve the other preference dimension', () => {
  assert.equal(tokens.withThemeFamily('peach-system', 'mint'), 'mint-system');
  assert.equal(tokens.withThemeMode('mint-system', 'dark'), 'mint-dark');
  assert.equal(tokens.withThemeFamily('mint-dark', 'seasonal'), 'seasonal-dark');
  assert.equal(tokens.withThemeFamily('seasonal-light', 'winter'), 'winter-light');
  assert.equal(tokens.withThemeMode('autumn-system', 'light'), 'autumn-light');
});

test('getSeasonForDate follows the temperate four-season cycle across all twelve months', () => {
  const expected = [
    'winter', 'winter',
    'spring', 'spring', 'spring',
    'summer', 'summer', 'summer',
    'autumn', 'autumn', 'autumn',
    'winter',
  ];
  for (let month = 0; month < 12; month += 1) {
    assert.equal(tokens.getSeasonForDate(new Date(2026, month, 15)), expected[month]);
  }
});

test('live seasonal preference tracks real-world season while manual seasonal and classic themes stay locked', () => {
  const dec = new Date(2026, 11, 25);
  const apr = new Date(2026, 3, 10);
  const jul = new Date(2026, 6, 15);
  const oct = new Date(2026, 9, 20);

  const liveWinter = tokens.resolveTheme('seasonal-system', 'dark', dec);
  assert.equal(liveWinter.id, 'winter-dark');
  assert.equal(liveWinter.season, 'winter');
  assert.equal(liveWinter.isAutoSeason, true);

  assert.equal(tokens.resolveTheme('seasonal-light', 'dark', apr).id, 'spring-light');
  assert.equal(tokens.resolveTheme('seasonal-dark', 'light', jul).id, 'summer-dark');
  assert.equal(tokens.resolveTheme('seasonal-system', 'light', oct).id, 'autumn-light');

  const lockedAutumn = tokens.resolveTheme('autumn-light', 'dark', dec);
  assert.equal(lockedAutumn.id, 'autumn-light');
  assert.equal(lockedAutumn.season, 'autumn');
  assert.equal(lockedAutumn.isAutoSeason, false);

  const classic = tokens.resolveTheme('peach-system', 'light', dec);
  assert.equal(classic.season, null);
  assert.equal(classic.isAutoSeason, false);
});
