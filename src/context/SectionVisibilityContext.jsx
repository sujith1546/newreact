import React, { createContext, useContext } from 'react';

const SectionVisibilityContext = createContext(true);

/**
 * Provides viewport-proximity state (`true` when nearby/visible, `false` when scrolled offscreen)
 * so embedded sections can pause timers, rAF loops, and SVG animations automatically.
 */
export function SectionVisibilityProvider({ isInView = true, children }) {
  return (
    <SectionVisibilityContext.Provider value={isInView}>
      {children}
    </SectionVisibilityContext.Provider>
  );
}

/**
 * Defaults to `true` when rendered standalone (desktop/routes outside MobileContinuousFeed).
 */
export function useSectionInView() {
  return useContext(SectionVisibilityContext);
}
