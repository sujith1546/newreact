import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { X } from 'lucide-react';

export default function BottomSheet({ isOpen, onClose, title, children }) {
  const sheetRef = useRef(null);
  const previousFocusRef = useRef(null);
  const dragControls = useDragControls();
  const onCloseRef = useRef(onClose);

  // Keep onClose callback ref fresh without triggering re-effects
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Focus management & Escape key handling
  useEffect(() => {
    if (!isOpen) return;

    // 1. Capture previous focus
    previousFocusRef.current = document.activeElement;

    // 2. Focus first interactive element or sheet container
    const focusTimer = setTimeout(() => {
      if (sheetRef.current) {
        const focusable = sheetRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length > 0) {
          focusable[0].focus();
        } else {
          sheetRef.current.focus();
        }
      }
    }, 50);

    // 3. Trap focus & handle Escape key
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current?.();
        return;
      }
      if (e.key === 'Tab' && sheetRef.current) {
        const focusable = sheetRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const firstElement = focusable[0];
        const lastElement = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            lastElement.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === lastElement) {
            firstElement.focus();
            e.preventDefault();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);

      // Restore focus
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="admin-sheet-backdrop"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.48)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              zIndex: 10000,
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Sheet Container */}
          <motion.div
            ref={sheetRef}
            className="admin-bottom-sheet"
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0, bottom: 0.35 }}
            onDragEnd={(e, { offset, velocity }) => {
              if (offset.y > 160 || (velocity.y > 500 && offset.y > 40)) {
                onClose();
              }
            }}
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              zIndex: 10001,
              background: 'var(--pcms-panel)',
              borderTop: '1px solid var(--pcms-line)',
              borderRadius: '20px 20px 0 0',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 -12px 36px rgba(0, 0, 0, 0.24)',
              overflow: 'hidden',
              paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 12px))',
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? "sheet-title" : undefined}
            tabIndex={-1}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
          >
            {/* Handle Bar */}
            <div
              className="admin-sheet-handle-bar"
              onPointerDown={(e) => dragControls.start(e)}
              style={{
                padding: '12px 0 6px',
                display: 'flex',
                justifyContent: 'center',
                cursor: 'grab',
                touchAction: 'none',
                flexShrink: 0
              }}
            >
              <div className="admin-sheet-handle" style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--pcms-line)', opacity: 0.9 }} />
            </div>

            {/* Header */}
            <div className="admin-sheet-header" style={{ padding: '6px 16px 12px', borderBottom: '1px solid var(--pcms-line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              {title ? (
                <h3 id="sheet-title" className="admin-sheet-title" style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: 'var(--pcms-text)', letterSpacing: '-0.015em' }}>{title}</h3>
              ) : <div />}
              <button
                className="admin-sheet-close-btn"
                onClick={onClose}
                aria-label="Close dialog"
                style={{ background: 'var(--pcms-panel-2)', border: '1px solid var(--pcms-line)', borderRadius: '50%', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pcms-muted)', cursor: 'pointer' }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Content */}
            <div className="admin-sheet-content" style={{ padding: '16px 20px 36px', overflowY: 'auto', WebkitOverflowScrolling: 'touch', flex: 1 }}>
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
