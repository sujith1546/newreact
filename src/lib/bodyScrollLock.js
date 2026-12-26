/**
 * Shared ref-counted body scroll lock so overlapping modals, drawers, bottom sheets,
 * and the mobile welcome iframe never deadlock document.body.style.overflow to 'hidden'.
 */
let activeLocks = 0;
let savedOverflow = '';

export function acquireBodyScrollLock() {
  if (typeof document === 'undefined') return () => {};
  if (activeLocks === 0) {
    const current = document.body.style.overflow;
    // Never capture 'hidden' as the unlocked baseline; prevents permanent scroll freeze.
    savedOverflow = current === 'hidden' ? '' : current;
    document.body.style.overflow = 'hidden';
  }
  activeLocks += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLocks = Math.max(0, activeLocks - 1);
    if (activeLocks === 0 && typeof document !== 'undefined') {
      document.body.style.overflow = savedOverflow;
      savedOverflow = '';
    }
  };
}

export function clearBodyScrollLockIfIdle() {
  if (typeof document === 'undefined') return;
  if (activeLocks === 0) {
    document.body.style.overflow = '';
    savedOverflow = '';
  }
}
