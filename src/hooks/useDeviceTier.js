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

/**
 * Returns "high" | "low" and mirrors the active tier onto documentElement[data-tier]
 * so CSS can disable backdrop blurs and heavy textures automatically.
 */
export function useDeviceTier() {
  const [tier, setTier] = useState(detectDeviceTier);

  useEffect(() => {
    const update = () => {
      const next = detectDeviceTier();
      setTier(next);
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.tier = next;
      }
    };

    update();

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    mq?.addEventListener?.('change', update);

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    conn?.addEventListener?.('change', update);

    return () => {
      mq?.removeEventListener?.('change', update);
      conn?.removeEventListener?.('change', update);
    };
  }, []);

  return tier;
}

export default useDeviceTier;
