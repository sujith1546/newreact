import { createContext, useContext, useEffect, useState } from 'react';

export const MOBILE_QUERY = '(max-width: 900px)';

export const ViewportContext = createContext(null);

function getMatches() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(MOBILE_QUERY).matches;
}

/**
 * Fallback hook used only when a component renders outside PortfolioLayout
 * (e.g., AdminDashboard). Inside PortfolioLayout, every page consumes the
 * single synchronized value provided by ViewportContext.
 */
function useStandaloneMatchMedia(enabled) {
  const [matches, setMatches] = useState(getMatches);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = (e) => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [enabled]);

  return matches;
}

/**
 * Single source of truth for the mobile (<= 900px) vs desktop (> 900px) mode.
 */
export function useIsMobile() {
  const ctx = useContext(ViewportContext);
  const fallback = useStandaloneMatchMedia(ctx === null);
  return ctx ? ctx.isMobile : fallback;
}

/**
 * Exposes the full viewport transition context when inside PortfolioLayout.
 */
export function useViewport() {
  const ctx = useContext(ViewportContext);
  const fallback = useStandaloneMatchMedia(ctx === null);
  return ctx || { isMobile: fallback, viewSwitchTarget: null };
}
