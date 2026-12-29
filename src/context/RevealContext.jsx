import React, { createContext, useContext, useEffect, useState } from 'react';

const RevealContext = createContext(true);

function setRevealState(ready) {
  if (typeof window !== 'undefined') window.__portfolioRevealed = ready;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.reveal = ready ? 'ready' : 'pending';
  }
}

/**
 * Holds portfolio entrance animations, ambient pulses, marquees, and auto-playing
 * stories until the Welcome modal closes (or immediately after #preloader closes
 * when the visitor previously checked "Don't show this again").
 */
export function RevealProvider({ waitForWelcome = true, children }) {
  const [isRevealed, setIsRevealed] = useState(() => {
    if (typeof window === 'undefined') return true;
    const reduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || window.__welcomeClosed || window.__portfolioRevealed || window.__skipWelcomeOnce) {
      return true;
    }
    if (!waitForWelcome && (window.__preloaderDone || !document.getElementById('preloader'))) {
      return true;
    }
    return false;
  });

  useEffect(() => {
    setRevealState(isRevealed);
  }, [isRevealed]);

  useEffect(() => {
    if (isRevealed) return undefined;

    let cancelled = false;
    let delayTimer = null;
    let failsafeTimer = null;
    let pollTimer = null;

    const unlock = (delayMs = 0) => {
      if (cancelled) return;
      clearTimeout(delayTimer);
      clearTimeout(failsafeTimer);
      clearInterval(pollTimer);
      if (delayMs > 0) {
        delayTimer = setTimeout(() => {
          if (!cancelled) {
            setRevealState(true);
            setIsRevealed(true);
          }
        }, delayMs);
      } else {
        setRevealState(true);
        setIsRevealed(true);
      }
    };

    const onWelcomeClosed = () => {
      // Short beat lets the modal backdrop exit so visitors catch frame 0 of hero motion
      unlock(110);
    };

    const startFailsafe = () => {
      if (cancelled) return;
      if (!waitForWelcome) {
        unlock(0);
        return;
      }
      // Only unlock via failsafe if neither welcome iframe nor desktop overlay exists
      failsafeTimer = setTimeout(() => {
        if (cancelled) return;
        const hasModal = () =>
          Boolean(
            document.getElementById('welcome') ||
              document.querySelector('.welcome-overlay')
          );
        if (!hasModal()) {
          unlock(0);
          return;
        }
        pollTimer = setInterval(() => {
          if (!hasModal()) unlock(0);
        }, 400);
      }, 1500);
    };

    window.addEventListener('welcome-modal-closed', onWelcomeClosed, { once: true });

    const preloaderEl = document.getElementById('preloader');
    if (window.__welcomeClosed) {
      unlock(0);
    } else if (!preloaderEl || window.__preloaderDone) {
      startFailsafe();
    } else {
      window.addEventListener('preloader-closed', startFailsafe, { once: true });
    }

    return () => {
      cancelled = true;
      clearTimeout(delayTimer);
      clearTimeout(failsafeTimer);
      clearInterval(pollTimer);
      window.removeEventListener('welcome-modal-closed', onWelcomeClosed);
      window.removeEventListener('preloader-closed', startFailsafe);
    };
  }, [isRevealed, waitForWelcome]);

  return (
    <RevealContext.Provider value={isRevealed}>
      {children}
    </RevealContext.Provider>
  );
}

/**
 * Returns `true` once the preloader and Welcome modal have closed (defaults to `true`
 * outside RevealProvider so standalone previews/tests never stall).
 */
export function useRevealReady() {
  return useContext(RevealContext);
}
