import { useEffect, useState } from 'react';

/**
 * Compute hardware/preference tier synchronously when possible so initial mount
 * avoids flashing expensive blur or canvas effects on constrained devices.
 */
export function detectDeviceTier() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'high';
  }

  try {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced) return 'low';

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
      if (conn.saveData) return 'low';
      const type = String(conn.effectiveType || '').toLowerCase();
      if (type === 'slow-2g' || type === '2g') return 'low';
    }

    const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 8;
    const mem = typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : 8;

    if (cores <= 4 || mem <= 2) return 'low';
  } catch {
    return 'high';
  }

  return 'high';
}

let currentTier = detectDeviceTier();
if (typeof document !== 'undefined') {
  document.documentElement.dataset.tier = currentTier;
}

const listeners = new Set();
let attachedOsListeners = false;

function refreshTier() {
  const next = detectDeviceTier();
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.tier = next;
  }
  if (next !== currentTier) {
    currentTier = next;
    listeners.forEach((fn) => fn(next));
  }
}

function attachOnce() {
  if (attachedOsListeners || typeof window === 'undefined') return;
  attachedOsListeners = true;
  const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  mq?.addEventListener?.('change', refreshTier);
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  conn?.addEventListener?.('change', refreshTier);
}

/**
 * Shared singleton hardware/preference tier hook ("high" | "low") that keeps
 * documentElement[data-tier] synchronized without per-component listener leaks.
 */
export function useDeviceTier() {
  const [tier, setTier] = useState(currentTier);

  useEffect(() => {
    attachOnce();
    refreshTier();
    listeners.add(setTier);
    return () => {
      listeners.delete(setTier);
    };
  }, []);

  return tier;
}

export default useDeviceTier;
