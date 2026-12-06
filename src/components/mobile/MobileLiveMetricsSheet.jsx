import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  ArrowUpRight,
  Monitor,
  Moon,
  Sun,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AnimatePresence,
  m,
  useAnimationFrame,
  useDragControls,
} from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import useBottomSheetBehavior from '../../hooks/useBottomSheetBehavior';
import { useSupabasePresence } from '../../hooks/useSupabasePresence';
import { useReducedMotion } from '../../styles/motion';
import './MobileLiveMetricsSheet.css';

const METRIC_TABS = [
  { id: 'presence', label: 'Presence' },
  { id: 'session', label: 'Session' },
  { id: 'viewport', label: 'Viewport' },
];

function getViewport() {
  if (typeof window === 'undefined') return { width: 0, height: 0 };
  return { width: window.innerWidth, height: window.innerHeight };
}

function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return hours > 0
    ? [hours, minutes, remainingSeconds].map((part) => String(part).padStart(2, '0')).join(':')
    : [minutes, remainingSeconds].map((part) => String(part).padStart(2, '0')).join(':');
}

function StatusCell({ Icon, label, value, tone = 'neutral' }) {
  return (
    <div className="mlm-status-cell">
      <Icon className={`mlm-status-icon is-${tone}`} size={14} aria-hidden="true" />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default function MobileLiveMetricsSheet({ isOpen, onClose }) {
  const reducedMotion = useReducedMotion();
  const { theme } = useTheme();
  const location = useLocation();
  const { visitorCount, isConnected: isPresenceConnected } = useSupabasePresence();
  const sheetRef = useRef(null);
  const dragControls = useDragControls();
  const startedAtRef = useRef(Date.now());
  const trackRef = useRef(null);
  const tickerOffsetRef = useRef(0);
  const [activeMetricId, setActiveMetricId] = useState('presence');
  const [isHovered, setIsHovered] = useState(false);
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine
  );
  const [viewport, setViewport] = useState(getViewport);
  const [now, setNow] = useState(Date.now());

  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: isOpen,
    onClose,
    sheetRef,
    sheetKey: 'mobile-live-metrics',
    dragCloseDistance: 240,
  });

  useEffect(() => {
    if (!isOpen) return undefined;

    const updateNetwork = () => setIsOnline(navigator.onLine);
    const updateViewport = () => setViewport(getViewport());
    updateNetwork();
    updateViewport();
    setNow(Date.now());

    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    window.addEventListener('online', updateNetwork);
    window.addEventListener('offline', updateNetwork);
    window.addEventListener('resize', updateViewport);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', updateNetwork);
      window.removeEventListener('offline', updateNetwork);
      window.removeEventListener('resize', updateViewport);
    };
  }, [isOpen]);

  const elapsedSeconds = Math.max(0, Math.floor((now - startedAtRef.current) / 1000));
  const routeName = location.pathname.split('/').filter(Boolean).pop() || 'home';
  const normalizedRoute = routeName.charAt(0).toUpperCase() + routeName.slice(1);
  const durationLabel = formatDuration(elapsedSeconds);
  const presenceLabel = isPresenceConnected ? `${Math.max(visitorCount || 1, 1)}` : '—';
  const presenceStatus = isPresenceConnected
    ? 'Connected'
    : isOnline
      ? 'Syncing'
      : 'Offline';

  const metrics = useMemo(() => ({
    presence: {
      value: presenceLabel,
      suffix: isPresenceConnected ? 'LIVE SESSIONS' : 'SYNCING',
      context: isPresenceConnected
        ? 'Supabase presence channel · Connected'
        : 'Supabase presence channel · Not connected',
    },
    session: {
      value: durationLabel,
      suffix: 'THIS TAB',
      context: 'Elapsed time since this portfolio tab opened',
    },
    viewport: {
      value: String(viewport.width),
      suffix: `× ${viewport.height} PX`,
      context: 'Browser viewport · Updates when resized',
    },
  }), [
    durationLabel,
    isPresenceConnected,
    presenceLabel,
    viewport.height,
    viewport.width,
  ]);

  const activeMetric = metrics[activeMetricId];
  const tickerItems = [
    `Network · ${isOnline ? 'Online' : 'Offline'}`,
    `Presence · ${isPresenceConnected ? 'Connected' : 'Not connected'}`,
    `Theme · ${theme === 'dark' ? 'Dark' : 'Light'}`,
    `Route · ${normalizedRoute}`,
    `Viewport · ${viewport.width} × ${viewport.height}px`,
    `Motion · ${reducedMotion ? 'Reduced' : 'Standard'}`,
    `Session · ${durationLabel}`,
  ];

  useAnimationFrame((_, delta) => {
    if (!isOpen || reducedMotion) return;
    const track = trackRef.current;
    if (!track) return;

    const halfWidth = track.scrollWidth / 2;
    if (!halfWidth) return;

    const speed = isHovered ? 12 : 34;
    tickerOffsetRef.current -= (speed * delta) / 1000;
    if (Math.abs(tickerOffsetRef.current) >= halfWidth) {
      tickerOffsetRef.current += halfWidth;
    }
    track.style.transform = `translate3d(${tickerOffsetRef.current}px, 0, 0)`;
  });

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="mlm-portal-root">
      <AnimatePresence>
        {isOpen && (
          <React.Fragment key="live-metrics-layer">
            <m.div
              className="mlm-backdrop"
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
              className="mlm-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Live portfolio metrics"
              tabIndex={-1}
              style={{ y: dragY }}
              initial={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={reducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={{ duration: reducedMotion ? 0.01 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              drag={reducedMotion ? false : 'y'}
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={handleDragEnd}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              <div
                className="mlm-handle-bar"
                onPointerDown={(event) => dragControls.start(event)}
              >
                <span className="mlm-handle" />
              </div>

              <div
                className="mlm-head"
                onPointerDown={(event) => {
                  if (!event.target.closest('button')) dragControls.start(event);
                }}
              >
                <div className="mlm-head-left">
                  <span className="mlm-head-icon" aria-hidden="true">
                    <Activity size={16} />
                  </span>
                  <div>
                    <h2>Live Metrics</h2>
                    <p>
                      <span className={`mlm-live-dot${isOnline ? '' : ' is-offline'}`} />
                      Browser signals · {isOnline ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="mlm-close"
                  onClick={onClose}
                  aria-label="Close live metrics"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mlm-body">
                <section className="mlm-card" aria-label="Live portfolio signals">
                  <div className="mlm-dot-grid" aria-hidden="true" />
                  <div className="mlm-context-pill">
                    <Activity size={13} aria-hidden="true" />
                    <AnimatePresence mode="wait" initial={false}>
                      <m.span
                        key={`${activeMetricId}-${activeMetric.context}`}
                        initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: reducedMotion ? 0.01 : 0.18 }}
                      >
                        {activeMetric.context}
                      </m.span>
                    </AnimatePresence>
                  </div>

                  <div className={`mlm-hero-value${activeMetricId === 'session' ? ' is-time' : ''}`}>
                    <AnimatePresence mode="wait" initial={false}>
                      <m.span
                        key={`${activeMetricId}-${activeMetric.value}`}
                        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: reducedMotion ? 0.01 : 0.22 }}
                      >
                        {activeMetric.value}
                      </m.span>
                    </AnimatePresence>
                    <span className="mlm-hero-suffix">{activeMetric.suffix}</span>
                  </div>

                  <div className="mlm-tabs" role="group" aria-label="Choose a live metric">
                    {METRIC_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        className={activeMetricId === tab.id ? 'is-active' : ''}
                        aria-pressed={activeMetricId === tab.id}
                        onClick={() => setActiveMetricId(tab.id)}
                      >
                        {activeMetricId === tab.id && (
                          <m.span
                            layoutId="live-metrics-active-tab"
                            className="mlm-tab-highlight"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          />
                        )}
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="mlm-ticker-mask" aria-hidden="true">
                    <div className="mlm-ticker-track" ref={trackRef}>
                      {[...tickerItems, ...tickerItems].map((item, index) => (
                        <span className="mlm-ticker-item" key={`${item}-${index}`}>
                          <ArrowUpRight size={12} />
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mlm-card-copy">
                    <h3>Signals from this session</h3>
                    <p>Presence comes from the live Supabase channel; browser values are measured locally.</p>
                  </div>
                </section>

                <section className="mlm-status-grid" aria-label="Current runtime status">
                  <StatusCell
                    Icon={isOnline ? Wifi : WifiOff}
                    label="Network"
                    value={isOnline ? 'Online' : 'Offline'}
                    tone={isOnline ? 'good' : 'bad'}
                  />
                  <StatusCell
                    Icon={Users}
                    label="Presence"
                    value={presenceStatus}
                    tone={isPresenceConnected ? 'good' : isOnline ? 'pending' : 'bad'}
                  />
                  <StatusCell
                    Icon={theme === 'dark' ? Moon : Sun}
                    label="Theme"
                    value={theme === 'dark' ? 'Dark' : 'Light'}
                  />
                  <StatusCell
                    Icon={Monitor}
                    label="Current page"
                    value={normalizedRoute}
                  />
                </section>
              </div>
            </m.div>
          </React.Fragment>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
