import { useEffect, useRef } from 'react';
import { useMotionValue, useTransform } from 'framer-motion';

/**
 * Shared accessibility & drag physics controller for mobile bottom sheets.
 * Handles Escape key, Tab/Shift+Tab focus trap, return-focus restoration,
 * mobile back-gesture dismissal via popstate, and drag-distance backdrop fade.
 */
/* Ref-counted body scroll lock so overlapping bottom sheets never leave scroll stuck */
let activeSheetLockCount = 0;
let savedBodyOverflow = '';

function acquireBodyScrollLock() {
  if (activeSheetLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  activeSheetLockCount += 1;
}

function releaseBodyScrollLock() {
  activeSheetLockCount = Math.max(0, activeSheetLockCount - 1);
  if (activeSheetLockCount === 0) {
    document.body.style.overflow = savedBodyOverflow;
    savedBodyOverflow = '';
  }
}

export default function useBottomSheetBehavior({
  open,
  onClose,
  sheetRef,
  sheetKey = 'sheet',
  enableBackGesture = true,
  dragCloseDistance = 240,
}) {
  const returnFocusRef = useRef(null);
  const pushedHistoryRef = useRef(false);
  const pendingBackTimerRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const dragY = useMotionValue(0);
  const backdropOpacity = useTransform(dragY, [0, dragCloseDistance], [1, 0.12]);

  useEffect(() => {
    if (!open) {
      dragY.set(0);
    }
  }, [open, dragY]);

  useEffect(() => {
    if (!open) return undefined;

    returnFocusRef.current = document.activeElement;
    acquireBodyScrollLock();

    const focusTimer = setTimeout(() => {
      const container = sheetRef?.current;
      if (!container) return;
      const firstFocusable = container.querySelector(
        'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (firstFocusable) {
        firstFocusable.focus({ preventScroll: true });
      } else {
        container.focus?.({ preventScroll: true });
      }
    }, 30);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (e.key === 'Tab' && sheetRef?.current) {
        const focusables = sheetRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    clearTimeout(pendingBackTimerRef.current);
    pendingBackTimerRef.current = null;

    const existingSheet = window.history.state?.__sheet;
    const token = (typeof existingSheet === 'string' && existingSheet.startsWith(`${sheetKey}-`))
      ? existingSheet
      : `${sheetKey}-${Date.now()}`;
    let handlePopState = null;

    if (enableBackGesture && typeof window !== 'undefined' && window.innerWidth <= 900) {
      if (existingSheet !== token) {
        try {
          window.history.pushState({ ...(window.history.state || {}), __sheet: token }, '', window.location.href);
          pushedHistoryRef.current = true;
        } catch {
          pushedHistoryRef.current = false;
        }
      } else {
        pushedHistoryRef.current = true;
      }

      handlePopState = () => {
        if (pushedHistoryRef.current) {
          pushedHistoryRef.current = false;
          window.__mcfIgnorePopUntil = Date.now() + 300;
          onCloseRef.current?.();
        }
      };
      window.addEventListener('popstate', handlePopState);
    }

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown, true);
      releaseBodyScrollLock();

      if (handlePopState) {
        window.removeEventListener('popstate', handlePopState);
      }

      if (pushedHistoryRef.current && window.history.state?.__sheet === token) {
        const savedToken = token;
        pushedHistoryRef.current = false;
        clearTimeout(pendingBackTimerRef.current);
        // Defer history.back() so React StrictMode remounts reuse the entry instead of self-closing via popstate
        pendingBackTimerRef.current = setTimeout(() => {
          pendingBackTimerRef.current = null;
          if (window.history.state?.__sheet === savedToken) {
            window.__mcfIgnorePopUntil = Date.now() + 300;
            try {
              window.history.back();
            } catch {
              // Ignore sandbox history restrictions
            }
          }
        }, 60);
      }

      const targetToFocus = returnFocusRef.current;
      if (targetToFocus && typeof targetToFocus.focus === 'function' && targetToFocus.isConnected) {
        setTimeout(() => {
          try {
            targetToFocus.focus({ preventScroll: true });
          } catch {
            // Focus restore best-effort
          }
        }, 0);
      }
    };
  }, [open, sheetRef, sheetKey, enableBackGesture]);

  const handleDragEnd = (_, info) => {
    const offset = info?.offset?.y || 0;
    const velocity = info?.velocity?.y || 0;
    if (offset > 85 || velocity > 420) {
      onCloseRef.current?.();
    } else {
      dragY.set(0);
    }
  };

  return {
    dragY,
    backdropOpacity,
    handleDragEnd,
  };
}
