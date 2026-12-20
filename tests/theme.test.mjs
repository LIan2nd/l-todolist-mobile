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
});
