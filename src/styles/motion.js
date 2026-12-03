import { useEffect, useState } from 'react';
import { useReducedMotion as useFramerReducedMotion } from 'framer-motion';

/**
 * Motion Design System Tokens
 * Transform & opacity only (plus SVG strokeDashoffset / pathLength).
 */
export const SPRINGS = {
  snappy: { type: 'spring', stiffness: 440, damping: 32, mass: 0.75 },
  smooth: { type: 'spring', stiffness: 320, damping: 30, mass: 0.9 },
  gentle: { type: 'spring', stiffness: 220, damping: 28, mass: 1.0 },
};

export const DURATIONS = {
  fast: 0.18,
  base: 0.34,
};

export const EASE_OUT = [0.22, 1, 0.36, 1];

export const VIEWPORT_ONCE = { once: true, amount: 0.15 };

export const PRESS_TAP = { scale: 0.97 };

export const VARIANTS = {
  fadeUp: {
    hidden: { opacity: 0, y: 16 },
    visible: (i = 0) => ({
      opacity: 1,
      y: 0,
      transition: {
        ...SPRINGS.smooth,
        delay: Math.min(i * 0.045, 0.24),
      },
    }),
  },
  stagger: {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.055,
        delayChildren: 0.03,
      },
    },
  },
  maskReveal: {
    hidden: { opacity: 0, y: '108%' },
    visible: (i = 0) => ({
      opacity: 1,
      y: '0%',
      transition: {
        duration: DURATIONS.base,
        ease: EASE_OUT,
        delay: Math.min(i * 0.05, 0.25),
      },
    }),
  },
};

export function useReducedMotion() {
  const framerReduced = useFramerReducedMotion();
  const [osReduced, setOsReduced] = useState(() =>
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = (e) => setOsReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return Boolean(framerReduced || osReduced);
}
