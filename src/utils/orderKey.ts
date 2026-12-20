export const ORDER_KEY_INTERVAL = 1024;
export const ORDER_KEY_REBALANCE_THRESHOLD = 0.0001;

export function getTopOrderKey(firstOrderKey: number | null): number {
  return firstOrderKey === null ? 0 : firstOrderKey - ORDER_KEY_INTERVAL;
}

export function getMidpointOrderKey(previousKey: number | null, nextKey: number | null): number {
  if (previousKey === null) return getTopOrderKey(nextKey);
  if (nextKey === null) return previousKey + ORDER_KEY_INTERVAL;
  return (previousKey + nextKey) / 2;
}

export function needsOrderKeyRebalance(previousKey: number, nextKey: number): boolean {
  return Math.abs(nextKey - previousKey) + Number.EPSILON < ORDER_KEY_REBALANCE_THRESHOLD;
}

export function createRebalancedOrderKeys(itemCount: number): number[] {
  return Array.from({ length: itemCount }, (_, index) => index * ORDER_KEY_INTERVAL);
}
