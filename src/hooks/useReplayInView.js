import { useEffect, useState } from 'react';
import { useRevealReady } from '../context/RevealContext';
import { useReducedMotion } from '../styles/motion';

/**
 * Bidirectional viewport-replay hook with hysteresis:
 *  - Plays when the element enters past `amount` (or fills >= 45% of viewport height for tall blocks).
 *  - Resets ONLY once the element has completely exited the viewport (`!isIntersecting`),
 *    so small scroll jitters never cause flicker.
 *  - Holds settled until `useRevealReady()` flips true (post preloader / Welcome modal).
 *  - Always returns `true` under `prefers-reduced-motion`.
 */
export default function useReplayInView(
  ref,
  { amount = 0.25, rootMargin = '0px', minReplayGapMs = 700, disabled = false } = {}
) {
  const isRevealed = useRevealReady();
  const reducedMotion = useReducedMotion();
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (disabled || reducedMotion) {
      setInView(true);
      return undefined;
    }
    const el = ref?.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }

    let lastPlayAt = 0;
    let isActive = false;
    const safeAmount = Math.max(0.05, Math.min(0.95, amount));
    const thresholds = Array.from(new Set([0, safeAmount, 0.5])).sort((a, b) => a - b);

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) {
          if (isActive) {
            isActive = false;
            setInView(false);
          }
          return;
        }
        const vh = window.innerHeight || 685;
        const rectH = entry.boundingClientRect?.height || 0;
        const visH = entry.intersectionRect?.height || 0;
        const enough =
          entry.intersectionRatio >= safeAmount ||
          (rectH > 0 && visH >= Math.min(rectH, vh) * 0.45);

        if (enough && !isActive) {
          const now = Date.now();
          if (now - lastPlayAt < minReplayGapMs) return;
          lastPlayAt = now;
          isActive = true;
          setInView(true);
        }
      },
      { root: null, rootMargin, threshold: thresholds }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, amount, rootMargin, minReplayGapMs, disabled, reducedMotion]);

  if (disabled || reducedMotion) return true;
  return Boolean(inView && isRevealed);
}
