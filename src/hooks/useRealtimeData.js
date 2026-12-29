import { useState, useEffect } from 'react';
import { supabase, safeRemoveChannel } from '../lib/supabaseClient';
import { subscribeToRealtimeSync } from '../lib/broadcastSyncEngine';

/**
 * useRealtimeData
 * 
 * A custom hook to fetch initial data and subscribe to real-time changes.
 * 
 * @param {string} table - The Supabase table name.
 * @param {object} options - Options object.
 * @param {string} [options.select='*'] - Columns to select.
 * @param {boolean} [options.single=false] - Whether to expect a single object instead of an array.
 * @param {string} [options.orderColumn] - Column to order by.
 * @param {boolean} [options.ascending=true] - Sort direction.
 * @param {object} [options.filter] - Simple equality filter e.g., { column: 'id', value: 1 }
 * @returns {object} { data, setData, loading, error }
 */
export const globalDataCache = {};
export const fetchPromises = {};
export const fetchTimestamps = {};

const CACHE_FRESH_MS = 15_000;
const RESUME_STALE_MS = 10_000;
const FALLBACK_POLL_MS = 60_000;
const TABLE_CHANNEL_REGISTRY = new Map();
const RESUME_LISTENERS = new Set();
let tableChannelSeq = 0;
let resumeListenersBound = false;
let lastHiddenTimestamp = 0;

function ensureResumeListeners() {
  if (resumeListenersBound || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  resumeListenersBound = true;

  const notifyAll = () => {
    RESUME_LISTENERS.forEach((fn) => {
      try {
        fn();
      } catch (_) {}
    });
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      lastHiddenTimestamp = Date.now();
      return;
    }
    const hiddenFor = lastHiddenTimestamp ? Date.now() - lastHiddenTimestamp : 0;
    if (hiddenFor >= RESUME_STALE_MS) {
      notifyAll();
    }
  });

  window.addEventListener('online', notifyAll);
}

/**
 * Shared reference-counted Realtime subscriber per Supabase table so N consumers
 * reuse a single WebSocket channel, refetch after reconnects, and fall back to
 * light visible-only polling if Realtime drops.
 */
export function subscribeTableRealtime(table, callback, onReconnect) {
  if (!table || typeof callback !== 'function') return () => {};

  let entry = TABLE_CHANNEL_REGISTRY.get(table);
  if (!entry) {
    entry = {
      channel: null,
      subscribers: new Set(),
      reconnectSubscribers: new Set(),
      timerId: null,
      pollTimer: null,
      wasSubscribed: false,
    };
    TABLE_CHANNEL_REGISTRY.set(table, entry);
  }

  entry.subscribers.add(callback);
  if (typeof onReconnect === 'function') {
    entry.reconnectSubscribers.add(onReconnect);
  }

  const notifyReconnect = () => {
    entry.reconnectSubscribers.forEach((fn) => {
      try {
        fn();
      } catch (_) {}
    });
  };

  const stopFallbackPoll = () => {
    if (entry.pollTimer) {
      clearInterval(entry.pollTimer);
      entry.pollTimer = null;
    }
  };

  const startFallbackPoll = () => {
    if (entry.pollTimer || typeof window === 'undefined') return;
    entry.pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        notifyReconnect();
      }
    }, FALLBACK_POLL_MS);
  };

  if (!entry.channel && !entry.timerId) {
    entry.timerId = setTimeout(() => {
      entry.timerId = null;
      if (entry.subscribers.size === 0) return;
      entry.channel = supabase
        .channel(`shared_${table}_${++tableChannelSeq}`)
        .on('postgres_changes', { event: '*', schema: 'public', table }, (payload) => {
          entry.subscribers.forEach((fn) => {
            try {
              fn(payload);
            } catch (_) {}
          });
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            stopFallbackPoll();
            if (entry.wasSubscribed) {
              notifyReconnect();
            }
            entry.wasSubscribed = true;
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            startFallbackPoll();
          }
        });
    }, 50);
  }

  return () => {
    entry.subscribers.delete(callback);
    if (typeof onReconnect === 'function') {
      entry.reconnectSubscribers.delete(onReconnect);
    }
    if (entry.subscribers.size === 0) {
      if (entry.timerId) {
        clearTimeout(entry.timerId);
        entry.timerId = null;
      }
      stopFallbackPoll();
      if (entry.channel) {
        safeRemoveChannel(entry.channel);
        entry.channel = null;
      }
      TABLE_CHANNEL_REGISTRY.delete(table);
    }
  };
}

// Intelligent Automated Image Preloader (skipped on mobile viewports & data-saver)
function preloadImagesFromData(data) {
  if (!data || typeof window === 'undefined') return;
  const saveData = Boolean(navigator?.connection?.saveData);
  if (window.innerWidth <= 900 || saveData) return;
  const extractUrls = (obj) => {
    if (typeof obj === 'string') {
      // Catch standard images and Supabase storage URLs
      if (
        obj.startsWith('http') && 
        (obj.match(/\.(jpeg|jpg|gif|png|webp|svg)$/i) || obj.includes('/storage/v1/object/public/'))
      ) {
        const img = new Image();
        img.src = obj;
      }
    } else if (Array.isArray(obj)) {
      obj.forEach(extractUrls);
    } else if (typeof obj === 'object' && obj !== null) {
      Object.values(obj).forEach(extractUrls);
    }
  };
  
  // Run on idle callback so we don't block the main thread
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => extractUrls(data));
  } else {
    setTimeout(() => extractUrls(data), 200);
  }
}

function getStorageCache(cacheKey) {
  try {
    const raw = localStorage.getItem('swr_cache_' + cacheKey);
    return raw ? JSON.parse(raw) : undefined;
  } catch (e) {
    return undefined;
  }
}

function setStorageCache(cacheKey, data) {
  try {
    localStorage.setItem('swr_cache_' + cacheKey, JSON.stringify(data));
  } catch (e) {}
}

export async function prefetchTable(table, options = {}) {
  const {
    select = '*',
    single = false,
    orderColumn = 'id',
    ascending = true,
    filter = null,
    revalidate = true,
  } = options;

  const cacheKey = `${table}_${JSON.stringify({ select, single, orderColumn, ascending, filter })}`;

  if (globalDataCache[cacheKey] === undefined) {
    const stored = getStorageCache(cacheKey);
    if (stored !== undefined) {
      globalDataCache[cacheKey] = stored;
    }
  }

  if (globalDataCache[cacheKey] !== undefined) {
    const isFresh = Date.now() - (fetchTimestamps[cacheKey] || 0) < CACHE_FRESH_MS;
    if (!revalidate || isFresh) {
      return { data: globalDataCache[cacheKey], error: null };
    }

    // Silent background revalidation
    if (!fetchPromises[cacheKey]) {
      const t0 = performance.now();
      let query = supabase.from(table).select(select);
      if (filter) query = query.eq(filter.column, filter.value);
      if (!single && orderColumn) query = query.order(orderColumn, { ascending });
      if (single) query = query.single();

      fetchPromises[cacheKey] = query.then(({ data, error }) => {
        const pingMs = Math.round(performance.now() - t0);
        if (typeof window !== 'undefined') {
          setTimeout(() => {
            try {
              window.dispatchEvent(new CustomEvent('db-telemetry', { detail: { pingMs, table } }));
            } catch (_) {}
          }, 0);
        }
        if (!error && data) {
          globalDataCache[cacheKey] = data;
          fetchTimestamps[cacheKey] = Date.now();
          setStorageCache(cacheKey, data);
          preloadImagesFromData(data);
        }
        delete fetchPromises[cacheKey];
        return { data, error };
      }).catch(err => {
        delete fetchPromises[cacheKey];
        return { data: globalDataCache[cacheKey] || (single ? null : []), error: null };
      });
    }
    return { data: globalDataCache[cacheKey], error: null };
  }
  
  if (fetchPromises[cacheKey]) return fetchPromises[cacheKey];

  const t0 = performance.now();
  let query = supabase.from(table).select(select);
  if (filter) query = query.eq(filter.column, filter.value);
  if (!single && orderColumn) query = query.order(orderColumn, { ascending });
  if (single) query = query.single();

  fetchPromises[cacheKey] = query.then(({ data, error }) => {
    const pingMs = Math.round(performance.now() - t0);
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        try {
          window.dispatchEvent(new CustomEvent('db-telemetry', { detail: { pingMs, table } }));
        } catch (_) {}
      }, 0);
    }
    if (!error && data) {
      globalDataCache[cacheKey] = data;
      fetchTimestamps[cacheKey] = Date.now();
      setStorageCache(cacheKey, data);
      preloadImagesFromData(data);
    }
    delete fetchPromises[cacheKey];
    return { data, error };
  }).catch(err => {
    delete fetchPromises[cacheKey];
    return { data: globalDataCache[cacheKey] || (single ? null : []), error: null };
  });

  return fetchPromises[cacheKey];
}

export default function useRealtimeData(table, options = {}) {
  const {
    select = '*',
    single = false,
    orderColumn = 'id',
    ascending = true,
    filter = null,
    disableRealtime = false
  } = options;

  const cacheKey = `${table}_${JSON.stringify({ select, single, orderColumn, ascending, filter })}`;

  const [data, setData] = useState(() => {
    if (globalDataCache[cacheKey] !== undefined) return globalDataCache[cacheKey];
    const stored = getStorageCache(cacheKey);
    if (stored !== undefined) {
      globalDataCache[cacheKey] = stored;
      return stored;
    }
    return single ? null : [];
  });
  // Only show loading if cache is empty
  const [loading, setLoading] = useState(data === null || (Array.isArray(data) && data.length === 0 && globalDataCache[cacheKey] === undefined));
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchData(force = false) {
      const hasFreshCache =
        !force &&
        globalDataCache[cacheKey] !== undefined &&
        Date.now() - (fetchTimestamps[cacheKey] || 0) < CACHE_FRESH_MS;

      if (hasFreshCache) {
        if (isMounted) {
          setData(globalDataCache[cacheKey]);
          setLoading(false);
        }
        return;
      }

      // Don't trigger loading state if we already have cached data (Stale-While-Revalidate)
      if (globalDataCache[cacheKey] === undefined) {
        setLoading(true);
      }
      
      let query = supabase.from(table).select(select);

      if (filter) {
        query = query.eq(filter.column, filter.value);
      }

      if (!single && orderColumn) {
        query = query.order(orderColumn, { ascending });
      }

      if (single) {
        query = query.single();
      }

      // Deduplicate simultaneous fetches
      if (!fetchPromises[cacheKey]) {
        fetchPromises[cacheKey] = query.then(({ data, error }) => {
          if (!error) {
            globalDataCache[cacheKey] = data;
            fetchTimestamps[cacheKey] = Date.now();
            setStorageCache(cacheKey, data);
            preloadImagesFromData(data); // Automatically cache images
          } else if (error.code === '42501' || error.status === 403 || error.message?.includes('permission denied')) {
            // Silently suppress RLS permission denied errors
            delete fetchPromises[cacheKey];
            return { data: globalDataCache[cacheKey] || (single ? null : []), error: null };
          }
          delete fetchPromises[cacheKey];
          return { data, error };
        }).catch(err => {
          delete fetchPromises[cacheKey];
          return { data: globalDataCache[cacheKey] || (single ? null : []), error: null };
        });
      }

      let { data: result, error: fetchError } = await fetchPromises[cacheKey];

      // Automatic fallback for missing order column
      if (fetchError && orderColumn && orderColumn !== 'created_at' && orderColumn !== 'id' && fetchError.status !== 403) {
        try {
          let fallbackQuery = supabase.from(table).select(select);
          if (filter) fallbackQuery = fallbackQuery.eq(filter.column, filter.value);
          fallbackQuery = fallbackQuery.order('created_at', { ascending });
          if (single) fallbackQuery = fallbackQuery.single();
          const { data: fbData, error: fbError } = await fallbackQuery;
          if (!fbError) {
            result = fbData;
            fetchError = null;
            globalDataCache[cacheKey] = fbData;
            fetchTimestamps[cacheKey] = Date.now();
          }
        } catch (e) {}
      }

      if (isMounted) {
        if (fetchError) {
          setError(fetchError);
          // Fallback to cached data or local storage if 403 / RLS error occurs
          if (globalDataCache[cacheKey] !== undefined) {
            setData(globalDataCache[cacheKey]);
          } else {
            setData(single ? null : []);
          }
        } else {
          setData(result);
        }
        setLoading(false);
      }
    }

    fetchData();

    const revalidateTable = () => {
      if (!isMounted) return;
      delete fetchTimestamps[cacheKey];
      fetchData(true);
    };

    ensureResumeListeners();
    RESUME_LISTENERS.add(revalidateTable);

    const unsubscribeTableRealtime = disableRealtime
      ? () => {}
      : subscribeTableRealtime(
          table,
          (payload) => {
            if (!isMounted) return;

            const { eventType, new: newRow, old: oldRow } = payload;

            setData((currentData) => {
              let nextData = currentData;

              if (single) {
                if (filter && newRow && newRow[filter.column] !== filter.value) {
                  nextData = currentData;
                } else if (eventType === 'DELETE') {
                  nextData = null;
                } else {
                  nextData = { ...currentData, ...newRow };
                }
              } else {
                if (eventType === 'INSERT') {
                  if (currentData.some(item => item.id === newRow.id)) {
                    nextData = currentData.map(item => item.id === newRow.id ? { ...item, ...newRow } : item);
                  } else {
                    nextData = [newRow, ...currentData];
                  }
                } else if (eventType === 'UPDATE') {
                  nextData = currentData.map((item) => (item.id === newRow.id ? { ...item, ...newRow } : item));
                } else if (eventType === 'DELETE') {
                  nextData = currentData.filter((item) => item.id !== oldRow.id);
                }
              }

              // Keep globalDataCache in sync so newly-mounted components read fresh data.
              globalDataCache[cacheKey] = nextData;
              fetchTimestamps[cacheKey] = Date.now();
              // Also update the localStorage SWR cache so page refreshes are fast.
              setStorageCache(cacheKey, nextData);

              return nextData;
            });

            // Tag as source: 'realtime' so this hook does not echo-refetch its own row update
            setTimeout(() => {
              if (typeof window !== 'undefined') {
                try {
                  window.dispatchEvent(
                    new CustomEvent('pcms_data_updated', {
                      detail: { table, eventType, source: 'realtime' },
                    })
                  );
                } catch (_) {}
              }
            }, 0);
          },
          revalidateTable
        );

    const handleForceRefresh = () => {
      if (isMounted) {
        delete globalDataCache[cacheKey];
        delete fetchTimestamps[cacheKey];
        delete fetchPromises[cacheKey];
        setTimeout(() => {
          if (isMounted) fetchData(true);
        }, 0);
      }
    };

    const unsubscribeBroadcast = subscribeToRealtimeSync((msg) => {
      if (isMounted && (msg.table === table || !msg.table)) {
        delete globalDataCache[cacheKey];
        delete fetchTimestamps[cacheKey];
        delete fetchPromises[cacheKey];
        setTimeout(() => {
          if (isMounted) fetchData(true);
        }, 0);
      }
    });

    const handleDataUpdated = (e) => {
      if (!isMounted) return;
      const { table: evtTable, eventType, payload, key, value, id, source } = e.detail || {};
      // Skip self-emitted Supabase realtime notifications (state already updated above)
      if (source === 'realtime') return;
      if (evtTable === table || !evtTable) {
        setTimeout(() => {
          if (!isMounted) return;
          if (single && key === undefined && !(payload && typeof payload === 'object')) {
            delete globalDataCache[cacheKey];
            delete fetchTimestamps[cacheKey];
            delete fetchPromises[cacheKey];
            fetchData(true);
            return;
          }
          setData((prev) => {
            let next = prev;

            if (single) {
              if (key !== undefined) {
                next = prev && typeof prev === 'object' ? { ...prev, [key]: value } : prev;
              } else if (payload && typeof payload === 'object') {
                next = prev && typeof prev === 'object' ? { ...prev, ...payload } : payload;
              }
            } else if (Array.isArray(prev)) {
              if (eventType === 'INSERT' && payload) {
                const payloadId = payload.id || id;
                if (payloadId && prev.some((item) => item.id === payloadId)) {
                  next = prev.map((item) => (item.id === payloadId ? { ...item, ...payload } : item));
                } else {
                  next = [payload, ...prev];
                }
              } else if (eventType === 'UPDATE' && payload) {
                const payloadId = payload.id || id;
                next = prev.map((item) => (item.id === payloadId ? { ...item, ...payload } : item));
              } else if (eventType === 'DELETE') {
                const targetId = id || payload?.id;
                if (targetId) {
                  next = prev.filter((item) => item.id !== targetId);
                } else {
                  delete globalDataCache[cacheKey];
                  delete fetchPromises[cacheKey];
                  fetchData();
                  return prev;
                }
              } else {
                delete globalDataCache[cacheKey];
                delete fetchPromises[cacheKey];
                fetchData();
                return prev;
              }
            }

            globalDataCache[cacheKey] = next;
            setStorageCache(cacheKey, next);
            return next;
          });
        }, 0);
      }
    };

    window.addEventListener('pcms_force_refresh', handleForceRefresh);
    window.addEventListener('pcms_data_updated', handleDataUpdated);

    return () => {
      isMounted = false;
      RESUME_LISTENERS.delete(revalidateTable);
      unsubscribeTableRealtime();
      window.removeEventListener('pcms_force_refresh', handleForceRefresh);
      window.removeEventListener('pcms_data_updated', handleDataUpdated);
      if (typeof unsubscribeBroadcast === 'function') unsubscribeBroadcast();
    };
  }, [table, select, single, orderColumn, ascending, filter?.column, filter?.value]);

  return { data, setData, loading, error };
}
