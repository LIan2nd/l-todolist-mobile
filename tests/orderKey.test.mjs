import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createRebalancedOrderKeys,
  getMidpointOrderKey,
  getTopOrderKey,
  needsOrderKeyRebalance,
} from '../src/utils/orderKey.ts';

test('new top key stays one full interval before the current first item', () => {
  assert.equal(getTopOrderKey(0), -1024);
  assert.equal(getTopOrderKey(null), 0);
});

test('midpoint key places a reordered item between its neighbours', () => {
  assert.equal(getMidpointOrderKey(1024, 2048), 1536);
  assert.equal(getMidpointOrderKey(null, 0), -1024);
  assert.equal(getMidpointOrderKey(2048, null), 3072);
});

test('narrow midpoint gap requests automatic rebalance', () => {
  assert.equal(needsOrderKeyRebalance(1, 1.00009), true);
  assert.equal(needsOrderKeyRebalance(1, 1.0001), false);
});

test('rebalance restores stable 1024-point intervals', () => {
  assert.deepEqual(createRebalancedOrderKeys(4), [0, 1024, 2048, 3072]);
});
