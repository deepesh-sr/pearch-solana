const store = new Map<string, { expires: number; value: unknown }>();

/** Tiny in-memory TTL cache. (SQLite rate_history comes later — milestone Phase 2.) */
export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;
  const value = await fn();
  store.set(key, { expires: Date.now() + ttlMs, value });
  return value;
}
