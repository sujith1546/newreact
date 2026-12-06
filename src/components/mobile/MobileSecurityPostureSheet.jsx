import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useDragControls } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  Check,
  Fingerprint,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import useBottomSheetBehavior from '../../hooks/useBottomSheetBehavior';
import { useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';
import './MobileSecurityPostureSheet.css';

const HEADER_NAMES = [
  'content-security-policy',
  'strict-transport-security',
  'x-content-type-options',
  'referrer-policy',
];

function formatTime24h(date) {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/**
 * Swipe-dismissible Security Posture bottom sheet matching the Atom AI Runtime
 * Bento design system with live same-origin response header and transport checks.
 */
export default function MobileSecurityPostureSheet({ isOpen, onClose }) {
  const reducedMotion = useReducedMotion();
  const sheetRef = useRef(null);
  const dragControls = useDragControls();
  const visualId = useId().replace(/:/g, '');
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine
  );
  const [isChecking, setIsChecking] = useState(false);
  const [scanBurstKey, setScanBurstKey] = useState(0);
  const [snapshot, setSnapshot] = useState(() => ({
    secureContext: typeof window !== 'undefined' ? Boolean(window.isSecureContext) : true,
    cspPresent: false,
    hstsPresent: false,
    headersPresentCount: 0,
    headersTotal: HEADER_NAMES.length,
    appMode: 'Web app',
    serviceWorker: 'Not active',
    checkedAt: formatTime24h(new Date()),
  }));

  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: isOpen,
    onClose,
    sheetRef,
    sheetKey: 'mobile-security-posture',
    dragCloseDistance: 240,
  });

  const runSecurityCheck = useCallback(async (triggerBurst = false) => {
    if (typeof window === 'undefined') return;
    setIsChecking(true);
    if (triggerBurst) {
      setScanBurstKey((k) => k + 1);
    }

    const secureContext = Boolean(window.isSecureContext);
    const isStandalone = Boolean(
      window.matchMedia?.('(display-mode: standalone)').matches ||
        window.navigator?.standalone === true
    );

    let serviceWorker = 'Not active';
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        if (regs.length > 0) serviceWorker = 'Registered';
      }
    } catch {
      serviceWorker = 'Not active';
    }

    let cspPresent = false;
    let hstsPresent = false;
    let headersPresentCount = 0;

    if (navigator.onLine) {
      try {
        const res = await fetch(window.location.href, {
          method: 'HEAD',
          cache: 'no-store',
          credentials: 'omit',
        });
        cspPresent = Boolean(res.headers.get('content-security-policy'));
        hstsPresent = Boolean(res.headers.get('strict-transport-security'));
        const xctoPresent = Boolean(res.headers.get('x-content-type-options'));
        const referrerPresent = Boolean(res.headers.get('referrer-policy'));

        headersPresentCount = [
          cspPresent,
          hstsPresent,
          xctoPresent,
          referrerPresent,
        ].filter(Boolean).length;
      } catch {
        // Offline or blocked HEAD request — keep checked header count at 0
      }
    }

    setIsOnline(typeof navigator === 'undefined' || navigator.onLine);
    setSnapshot({
      secureContext,
      cspPresent,
      hstsPresent,
      headersPresentCount,
      headersTotal: HEADER_NAMES.length,
      appMode: isStandalone ? 'Standalone' : 'Web app',
      serviceWorker,
      checkedAt: formatTime24h(new Date()),
    });

    setTimeout(() => setIsChecking(false), 320);
  }, []);

  useEffect(() => {
    if (isOpen) {
      runSecurityCheck(false);
    }
  }, [isOpen, runSecurityCheck]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => {
      setIsOnline(true);
      if (isOpen) runSecurityCheck(false);
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [isOpen, runSecurityCheck]);

  if (typeof document === 'undefined') return null;

  const allHeadersSet =
    isOnline &&
    snapshot.secureContext &&
    snapshot.headersPresentCount === snapshot.headersTotal;

  const headerStatusTone = !isOnline
    ? 'is-rose'
    : allHeadersSet
      ? 'is-emerald'
      : 'is-amber';

  return createPortal(
    <div className="msp-portal-root">
      <AnimatePresence>
        {isOpen && (
          <React.Fragment key="security-posture-layer">
            <m.div
              className="msp-backdrop"
              style={{ opacity: backdropOpacity }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
              onClick={onClose}
              aria-hidden="true"
            />

            <m.div
              ref={sheetRef}
              className="msp-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="msp-title"
              tabIndex={-1}
              style={{ y: dragY }}
              initial={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={reducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={
                reducedMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', stiffness: 280, damping: 30 }
              }
              drag={reducedMotion ? false : 'y'}
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={handleDragEnd}
            >
              <div
                className="msp-handle-bar"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <span className="msp-handle" />
              </div>

              <header
                className="msp-header"
                onPointerDown={(e) => {
                  if (!e.target.closest('button')) dragControls.start(e);
                }}
              >
                <div className="msp-header-copy">
                  <span className="msp-header-icon" aria-hidden="true">
                    <ShieldCheck size={17} strokeWidth={2} />
                  </span>
                  <div>
                    <h2 id="msp-title">Security Posture</h2>
                    <p aria-live="polite">
                      <span className={`msp-live-dot ${headerStatusTone}`} />
                      Session headers &amp; transport
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="msp-close"
                  onClick={onClose}
                  aria-label="Close Security Posture"
                >
                  <X size={16} />
                </button>
              </header>

              <div className="msp-body">
                {/* Recessed Bento-5 Graphic Stage */}
                <div className="msp-stage">
                  <div className="msp-stage-dots" aria-hidden="true" />

                  <m.div
                    animate={
                      reducedMotion
                        ? undefined
                        : { rotate: isChecking ? 24 : 0 }
                    }
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className="msp-orbit"
                    aria-hidden="true"
                  />

                  <m.button
                    type="button"
                    className="msp-shield-button"
                    onClick={() => {
                      haptic.light();
                      runSecurityCheck(true);
                    }}
                    whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                    aria-label="Re-run security header scan"
                  >
                    <svg
                      width="148"
                      height="172"
                      viewBox="0 0 164 190"
                      fill="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <clipPath id={`${visualId}-shield-clip`}>
                          <path d="M82 24 L132 45 V94 C132 131 110 156 82 169 C54 156 32 131 32 94 V45 L82 24 Z" />
                        </clipPath>
                        <linearGradient
                          id={`${visualId}-scan-grad`}
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                          <stop offset="75%" stopColor="rgba(255,255,255,0.12)" />
                          <stop offset="100%" stopColor="rgba(255,255,255,0.45)" />
                        </linearGradient>
                      </defs>

                      {/* Outer Shield Frame */}
                      <path
                        d="M82 10 L146 37 V95 C146 139 119 169 82 184 C45 169 18 139 18 95 V37 L82 10 Z"
                        fill="#27272a"
                        stroke="rgba(255,255,255,0.14)"
                        strokeWidth="1.25"
                      />

                      {/* Inner Shield Core */}
                      <path
                        d="M82 24 L132 45 V94 C132 131 110 156 82 169 C54 156 32 131 32 94 V45 L82 24 Z"
                        fill="#0b0b0d"
                      />

                      {/* Clipped Monochrome Scanning Beam */}
                      <g clipPath={`url(#${visualId}-shield-clip)`}>
                        <m.g
                          initial={{ y: reducedMotion ? 72 : -56 }}
                          animate={{ y: reducedMotion ? 72 : 184 }}
                          transition={
                            reducedMotion
                              ? { duration: 0.01 }
                              : {
                                  duration: isChecking ? 1.1 : 2.8,
                                  repeat: Infinity,
                                  repeatDelay: 0.5,
                                  ease: 'easeInOut',
                                }
                          }
                        >
                          <rect
                            x="26"
                            y="0"
                            width="112"
                            height="42"
                            fill={`url(#${visualId}-scan-grad)`}
                          />
                          <line
                            x1="28"
                            y1="42"
                            x2="136"
                            y2="42"
                            stroke="rgba(255,255,255,0.85)"
                            strokeWidth="1.5"
                          />
                        </m.g>

                        {scanBurstKey > 0 && !reducedMotion && (
                          <m.g
                            key={`scan-burst-${scanBurstKey}`}
                            initial={{ y: -48, opacity: 1 }}
                            animate={{ y: 184, opacity: [1, 1, 0] }}
                            transition={{ duration: 0.65, ease: 'easeOut' }}
                          >
                            <rect
                              x="26"
                              y="0"
                              width="112"
                              height="48"
                              fill={`url(#${visualId}-scan-grad)`}
                            />
                            <line
                              x1="28"
                              y1="48"
                              x2="136"
                              y2="48"
                              stroke="#ffffff"
                              strokeWidth="2.2"
                            />
                          </m.g>
                        )}
                      </g>

                      {/* Center Solid White Keyhole Emblem */}
                      <g aria-hidden="true">
                        <circle cx="82" cy="84" r="11" fill="#ffffff" />
                        <path
                          d="M76.5 91 H87.5 L90.5 113 H73.5 L76.5 91 Z"
                          fill="#ffffff"
                        />
                        <circle cx="82" cy="84" r="4.2" fill="#0b0b0d" />
                      </g>
                    </svg>
                  </m.button>

                  {/* Top-Left Pill: SECURE CTX */}
                  <m.div
                    animate={reducedMotion ? undefined : { y: [-1.5, 1.5, -1.5] }}
                    transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                    className="msp-pill msp-pill--top-left"
                  >
                    <KeyRound size={12} className="msp-pill-ico" aria-hidden="true" />
                    <span>{snapshot.secureContext ? 'SECURE CTX' : 'INSECURE CTX'}</span>
                  </m.div>

                  {/* Top-Right Pill: CSP */}
                  <m.div
                    animate={reducedMotion ? undefined : { y: [1.5, -1.5, 1.5] }}
                    transition={{ duration: 4.0, repeat: Infinity, ease: 'easeInOut' }}
                    className="msp-pill msp-pill--top-right"
                  >
                    <Fingerprint size={12} className="msp-pill-ico" aria-hidden="true" />
                    <span>{snapshot.cspPresent ? 'CSP · SET' : 'CSP · NOT SET'}</span>
                  </m.div>

                  {/* Bottom-Left Pill: HSTS */}
                  <m.div
                    animate={reducedMotion ? undefined : { y: [-1.5, 1.5, -1.5] }}
                    transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="msp-pill msp-pill--bottom-left"
                  >
                    <Lock size={12} className="msp-pill-ico" aria-hidden="true" />
                    <span>{snapshot.hstsPresent ? 'HSTS · SET' : 'HSTS · NOT SET'}</span>
                  </m.div>

                  {/* Bottom-Right Circular Status Badge */}
                  <m.div
                    animate={reducedMotion ? undefined : { y: [1.5, -1.5, 1.5] }}
                    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                    className={`msp-status-badge${allHeadersSet ? ' is-complete' : ''}`}
                    role="img"
                    aria-label={
                      allHeadersSet
                        ? 'All 4 response headers present'
                        : `${snapshot.headersPresentCount} of ${snapshot.headersTotal} headers present`
                    }
                  >
                    {allHeadersSet ? (
                      <Check size={16} strokeWidth={2.75} aria-hidden="true" />
                    ) : (
                      <AlertCircle size={16} strokeWidth={2} aria-hidden="true" />
                    )}
                    <AnimatePresence>
                      {scanBurstKey > 0 && !reducedMotion && (
                        <m.span
                          key={`status-ring-${scanBurstKey}`}
                          className="msp-status-ring"
                          initial={{ scale: 1, opacity: 0.6 }}
                          animate={{ scale: 1.75, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.6, ease: 'easeOut' }}
                        />
                      )}
                    </AnimatePresence>
                  </m.div>
                </div>

                {/* 2-Column Live Status Strip (Matches Atom AI Runtime) */}
                <div className="msp-infra-grid tnum" aria-label="Browser transport telemetry">
                  <div className="msp-infra-card">
                    <span className="msp-infra-key">
                      <ShieldCheck
                        size={13}
                        className={snapshot.secureContext ? 'msp-ico-emerald' : 'msp-ico-rose'}
                        aria-hidden="true"
                      />
                      <span>Context</span>
                    </span>
                    <strong className={snapshot.secureContext ? 'is-online' : 'is-offline'}>
                      {snapshot.secureContext ? 'Available' : 'Unavailable'}
                    </strong>
                  </div>

                  <div className="msp-infra-card">
                    <span className="msp-infra-key">
                      {isOnline ? (
                        <Wifi size={13} className="msp-ico-emerald" aria-hidden="true" />
                      ) : (
                        <WifiOff size={13} className="msp-ico-rose" aria-hidden="true" />
                      )}
                      <span>Network</span>
                    </span>
                    <strong className={isOnline ? 'is-online' : 'is-offline'}>
                      {isOnline ? 'Online' : 'Offline'}
                    </strong>
                  </div>
                </div>

                {/* Snapshot Heading & Copy Block */}
                <div className="msp-copy-block">
                  <div className="msp-copy-head">
                    <h3>Security snapshot</h3>
                    <span className={`msp-checked-pill ${isOnline ? 'is-online' : 'is-offline'}`}>
                      <Activity size={11} aria-hidden="true" />
                      <span>
                        {isChecking
                          ? 'Checking...'
                          : isOnline
                            ? 'Checked'
                            : 'Offline'}
                      </span>
                    </span>
                  </div>
                  <p>
                    Checks this page&apos;s response headers and current browser
                    connection. Results are session-specific, not a compliance
                    certification.
                  </p>
                </div>

                {/* 3-Column Detail Cards (Matches Atom AI Runtime 01/02/03) */}
                <div className="msp-details-grid tnum" aria-label="Security details">
                  <div className="msp-detail-cell">
                    <span>01 · Headers</span>
                    <strong>
                      {snapshot.headersPresentCount}/{snapshot.headersTotal} present
                    </strong>
                  </div>

                  <div className="msp-detail-cell">
                    <span>02 · App mode</span>
                    <strong>{snapshot.appMode}</strong>
                  </div>

                  <div className="msp-detail-cell">
                    <span>03 · Worker</span>
                    <strong>{snapshot.serviceWorker}</strong>
                  </div>
                </div>

                {/* Footer Timestamp + Check Again Action */}
                <div className="msp-actions">
                  <span className="msp-last-checked tnum" aria-live="polite">
                    Checked {snapshot.checkedAt}
                  </span>

                  <button
                    type="button"
                    className="msp-refresh"
                    onClick={() => {
                      haptic.light();
                      runSecurityCheck(true);
                    }}
                    disabled={isChecking}
                  >
                    <RefreshCw
                      size={13}
                      className={isChecking ? 'is-spinning' : ''}
                      aria-hidden="true"
                    />
                    <span>Check again</span>
                  </button>
                </div>
              </div>
            </m.div>
          </React.Fragment>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
