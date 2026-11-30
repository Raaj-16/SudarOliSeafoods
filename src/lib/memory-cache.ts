type CacheEntry = {
  expiresAt: number;
  value: Promise<unknown>;
};

const entries = new Map<string, CacheEntry>();

export function getMemoryCached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const cached = entries.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value as Promise<T>;

  const value = Promise.resolve().then(load);
  const entry = { expiresAt: Number.POSITIVE_INFINITY, value };
  entries.set(key, entry);
  void value.then(
    () => {
      if (entries.get(key) === entry) entry.expiresAt = Date.now() + ttlMs;
    },
    () => {
      if (entries.get(key) === entry) entries.delete(key);
    },
  );
  return value;
}

export function invalidateMemoryCache(...keys: string[]) {
  for (const key of keys) entries.delete(key);
}
