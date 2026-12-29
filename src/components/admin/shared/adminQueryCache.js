/**
 * Lightweight SWR-style in-memory cache for Admin CMS queries.
 * - Deduplicates concurrent inflight fetches for the same key.
 * - Returns cached data immediately on tab switches (stale-while-revalidate).
 * - Automatically invalidates on `pcms_data_updated` / `pcms_force_refresh`.
 */

const cache = new Map();
const inflight = new Map();
const listeners = new Map();

export const DEFAULT_TTL_MS = 30_000;

export function getCached(key) {
  const entry = cache.get(key);
  return entry ? entry.data : undefined;
}

export function isFresh(key, ttlMs = DEFAULT_TTL_MS) {
  const entry = cache.get(key);
  if (!entry) return false;
  return Date.now() - entry.ts < ttlMs;
}

export function setCached(key, data) {
  cache.set(key, { data, ts: Date.now() });
  const subs = listeners.get(key);
  if (subs) {
    subs.forEach((fn) => {
      try { fn(data); } catch {}
    });
  }
  return data;
}

export function invalidateCache(prefix = '') {
  if (!prefix) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}

export function subscribeCache(key, fn) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key).add(fn);
  return () => {
    listeners.get(key)?.delete(fn);
  };
}

/**
 * Fetches via cache with inflight deduplication.
 * Set `force: true` to bypass freshness check while still deduping inflight calls.
 */
export async function fetchCached(key, fetcher, { ttlMs = DEFAULT_TTL_MS, force = false } = {}) {
  if (!force && isFresh(key, ttlMs)) {
    return cache.get(key).data;
  }
  if (inflight.has(key)) {
    return inflight.get(key);
  }
  const promise = Promise.resolve()
    .then(fetcher)
    .then((result) => {
      setCached(key, result);
      return result;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, promise);
  return promise;
}

// Automatically invalidate relevant keys when CMS mutations fire
if (typeof window !== 'undefined' && !window.__pcmsQueryCacheBound) {
  window.__pcmsQueryCacheBound = true;
  window.addEventListener('pcms_force_refresh', () => invalidateCache());
  window.addEventListener('pcms_data_updated', (e) => {
    const table = e?.detail?.table;
    if (!table) {
      invalidateCache();
      return;
    }
    invalidateCache('stats:');
    invalidateCache(`table:${table}`);
    if (table === 'contact_messages') {
      invalidateCache('inbox:');
      invalidateCache('notifications:');
    }
    if (table === 'portfolio_analytics' || table === 'recruiter_events') {
      invalidateCache('analytics:');
      invalidateCache('notifications:');
    }
    if (table === 'chat_sessions' || table === 'chat_messages' || table === 'kb_gaps') {
      invalidateCache('chats:');
    }
  });
}
