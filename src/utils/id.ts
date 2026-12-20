interface IdDependencies {
  randomUUID: (() => string) | undefined;
  now: () => number;
  random: () => number;
}

let sequence = 0;

function getPlatformUuidFactory(): (() => string) | undefined {
  const platformCrypto = globalThis.crypto as Crypto | undefined;
  if (typeof platformCrypto?.randomUUID !== 'function') return undefined;
  return () => platformCrypto.randomUUID();
}

export function createTodoId(overrides: Partial<IdDependencies> = {}): string {
  const dependencies: IdDependencies = {
    randomUUID: getPlatformUuidFactory(),
    now: Date.now,
    random: Math.random,
    ...overrides,
  };
  if (dependencies.randomUUID !== undefined) return dependencies.randomUUID();

  sequence = (sequence + 1) % Number.MAX_SAFE_INTEGER;
  const timestamp = dependencies.now().toString(36);
  const counter = sequence.toString(36);
  const entropy = Math.floor(dependencies.random() * Number.MAX_SAFE_INTEGER).toString(36);
  return `todo-${timestamp}-${counter}-${entropy}`;
}
