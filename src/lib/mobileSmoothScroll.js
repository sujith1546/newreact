import Lenis from 'lenis';

/**
 * Shared, on-demand Lenis smooth-scroll helper (see TECHNOLOGIES.md).
 * Starts its requestAnimationFrame loop ONLY while gliding to a target and
 * stops immediately on arrival or user touch/wheel — zero idle CPU/battery burn
 * and 100% native touch momentum physics.
 */
let activeLenis = null;
let activeWrapper = null;
let rafId = 0;

function stopLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function getLenis(containerEl = null) {
  const nextWrapper = containerEl || null;
  if (activeLenis && activeWrapper === nextWrapper) {
    return activeLenis;
  }
  stopLoop();
  activeLenis?.destroy();
  activeWrapper = nextWrapper;
  activeLenis = new Lenis({
    ...(nextWrapper
      ? { wrapper: nextWrapper, content: nextWrapper.firstElementChild || nextWrapper }
      : {}),
    smoothWheel: false,
    syncTouch: false,
    autoRaf: false,
  });
  return activeLenis;
}

function runGlideLoop(lenis, durationMs) {
  stopLoop();
  const stopAt = performance.now() + durationMs + 180;
  const step = (time) => {
    if (!activeLenis || activeLenis !== lenis) {
      rafId = 0;
      return;
    }
    lenis.raf(time);
    if (time < stopAt && lenis.isScrolling) {
      rafId = requestAnimationFrame(step);
    } else {
      rafId = 0;
    }
  };
  rafId = requestAnimationFrame(step);
}

export function cancelSmoothGlide() {
  stopLoop();
  activeLenis?.stop?.();
  activeLenis?.start?.();
}

/**
 * Smoothly glides the window (or scroll container) to an exact Y offset using
 * Lenis easing, or jumps instantly when `instant` / reduced-motion is set.
 */
export function glideToY(targetY, { containerEl = null, duration = 0.72, instant = false } = {}) {
  const y = Math.max(0, Number(targetY) || 0);
  if (instant || typeof window === 'undefined') {
    stopLoop();
    (containerEl || window).scrollTo({ top: y, behavior: 'auto' });
    return;
  }
  const lenis = getLenis(containerEl);
  lenis.scrollTo(y, {
    duration,
    lock: false,
    easing: (t) => 1 - Math.pow(1 - t, 3), // crisp easeOutCubic
  });
  runGlideLoop(lenis, duration * 1000);
}

/**
 * Smoothly glides to a DOM element respecting its CSS `scroll-margin-top`.
 */
export function glideToElement(element, { containerEl = null, duration = 0.85, instant = false } = {}) {
  if (!element || typeof window === 'undefined') return;
  const margin = parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
  const current = containerEl
    ? containerEl.scrollTop - containerEl.getBoundingClientRect().top
    : window.scrollY;
  const targetY = element.getBoundingClientRect().top + current - margin;
  glideToY(targetY, { containerEl, duration, instant });
}
