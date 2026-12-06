import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useDragControls } from 'framer-motion';
import {
  Atom,
  Cpu,
  Layers,
  Radio,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useIsland } from '../../context/IslandContext';
import { useTheme } from '../../context/ThemeContext';
import useBottomSheetBehavior from '../../hooks/useBottomSheetBehavior';
import { useSupabasePresence } from '../../hooks/useSupabasePresence';
import { useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';
import './MobileAIRuntimeSheet.css';

/**
 * 7 orthogonal 90-degree PCB traces originating inside the center silicon chip
 * bounds (x: 160..240, y: 110..190) and routing cleanly around all three pills.
 */
const RUNTIME_TRACES = [
  {
    id: 'top-center',
    d: 'M 200 130 L 200 26',
    via: [200, 26],
    duration: 2.3,
    delay: 0.1,
    pulseLength: 0.24,
    stage: 'inference',
  },
  {
    id: 'top-left',
    d: 'M 176 126 L 176 92 L 96 92 L 96 76',
    via: [96, 76],
    duration: 2.7,
    delay: 0.5,
    pulseLength: 0.2,
    stage: 'retrieval',
  },
  {
    id: 'top-right',
    d: 'M 224 126 L 224 92 L 304 92 L 304 76',
    via: [304, 76],
    duration: 2.6,
    delay: 0.9,
    pulseLength: 0.2,
    stage: 'inference',
  },
  {
    id: 'mid-left',
    d: 'M 160 150 L 56 150',
    via: [56, 150],
    duration: 2.1,
    delay: 0.35,
    pulseLength: 0.25,
    stage: 'retrieval',
  },
  {
    id: 'mid-right',
    d: 'M 240 150 L 344 150',
    via: [344, 150],
    duration: 2.1,
    delay: 1.25,
    pulseLength: 0.25,
    stage: 'inference',
  },
  {
    id: 'bottom-left',
    d: 'M 172 176 L 172 212 L 88 212 L 88 242',
    via: [88, 242],
    duration: 2.8,
    delay: 0.75,
    pulseLength: 0.2,
    stage: 'presence',
  },
  {
    id: 'bottom-right',
    d: 'M 228 176 L 228 212 L 312 212 L 312 242',
    via: [312, 242],
    duration: 2.7,
    delay: 1.5,
    pulseLength: 0.2,
    stage: 'presence',
  },
];

const PIPELINE_STEPS = [
  { step: '01 · Retrieve', value: 'Voyage AI RAG' },
  { step: '02 · Generate', value: 'Llama 3.3 70B' },
  { step: '03 · Deliver', value: 'Streamed SSE' },
];

const STATUS_META = {
  idle: { label: 'Waiting for a request', tone: 'emerald', ping: false },
  thinking: { label: 'Retrieving via Voyage AI', tone: 'blue', ping: true },
  retrieving: { label: 'Retrieving via Voyage AI', tone: 'blue', ping: true },
  responding: { label: 'Generating via Groq', tone: 'emerald', ping: true },
  streaming: { label: 'Generating via Groq', tone: 'emerald', ping: true },
  error: { label: 'Assistant unavailable', tone: 'rose', ping: false },
};

/**
 * Swipe-dismissible Atom AI Runtime bottom sheet featuring the Bento-31 PCB stage,
 * live request pipeline states, browser network telemetry, and Supabase presence count.
 */
export default function MobileAIRuntimeSheet({ isOpen, onClose }) {
  const reducedMotion = useReducedMotion();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const island = useIsland();
  const rawStatus = island?.aiStatus || 'idle';
  const { visitorCount, isConnected: isPresenceConnected } = useSupabasePresence();
  const sheetRef = useRef(null);
  const dragControls = useDragControls();
  const glowFilterId = useId();
  const [burstKey, setBurstKey] = useState(0);
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine
  );

  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: isOpen,
    onClose,
    sheetRef,
    sheetKey: 'mobile-ai-runtime',
    dragCloseDistance: 240,
  });

  useEffect(() => {
    const updateNetwork = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateNetwork);
    window.addEventListener('offline', updateNetwork);
    updateNetwork();
    return () => {
      window.removeEventListener('online', updateNetwork);
      window.removeEventListener('offline', updateNetwork);
    };
  }, []);

  const isRetrieving =
    isOnline && (rawStatus === 'thinking' || rawStatus === 'retrieving');
  const isStreaming =
    isOnline && (rawStatus === 'responding' || rawStatus === 'streaming');
  const isBusy = isRetrieving || isStreaming;

  const statusInfo = !isOnline
    ? { label: 'Browser offline', tone: 'rose', ping: false }
    : STATUS_META[rawStatus] || STATUS_META.idle;

  const presenceState = !isOnline
    ? 'offline'
    : isPresenceConnected
      ? 'connected'
      : 'connecting';

  const presenceLabel =
    presenceState === 'connected'
      ? `${Math.max(visitorCount || 1, 1)} live`
      : presenceState === 'connecting'
        ? 'Syncing'
        : 'Offline';

  const handleChipClick = () => {
    haptic.light();
    setBurstKey((k) => k + 1);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="mar-portal-root">
      <AnimatePresence>
        {isOpen && (
          <React.Fragment key="ai-runtime-layer">
            <m.div
              className="mar-backdrop"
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
              className="mar-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Atom AI runtime status"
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
                className="mar-handle-bar"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <span className="mar-handle" />
              </div>

              <header
                className="mar-header"
                onPointerDown={(e) => {
                  if (!e.target.closest('button')) dragControls.start(e);
                }}
              >
                <div className="mar-header-copy">
                  <span className="mar-header-icon" aria-hidden="true">
                    <Atom size={17} />
                  </span>
                  <div>
                    <h2>Atom AI Runtime</h2>
                    <p>
                      <span
                        className={`mar-live-dot is-${
                          isOnline ? 'emerald' : 'rose'
                        }`}
                      />
                      Live pipeline &amp; telemetry
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="mar-close"
                  onClick={onClose}
                  aria-label="Close AI runtime"
                >
                  <X size={16} />
                </button>
              </header>

              <div className="mar-body">
                {/* Bento-31 Top Graphic Stage */}
                <div className="mar-stage">
                  {/* Radial-masked subtle dot backdrop (strictly separate from pills & traces) */}
                  <div className="mar-stage-dots" aria-hidden="true" />

                  {/* 7 Orthogonal 90° PCB Traces & Pulses */}
                  <svg
                    className="mar-traces"
                    viewBox="0 0 400 288"
                    fill="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <filter
                        id={`${glowFilterId}-glow`}
                        x="-40%"
                        y="-40%"
                        width="180%"
                        height="180%"
                      >
                        <feGaussianBlur
                          stdDeviation={isDark ? '2.2' : '1.2'}
                          result="blur"
                        />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {RUNTIME_TRACES.map((trace) => {
                      const stageActive =
                        (isRetrieving && trace.stage === 'retrieval') ||
                        (isStreaming && trace.stage === 'inference');
                      const duration = stageActive
                        ? trace.duration * 0.55
                        : isBusy
                          ? trace.duration * 0.8
                          : trace.duration;

                      let pulseColor = isDark ? '#f8fafc' : '#1e293b';
                      if (isRetrieving && trace.stage === 'retrieval') {
                        pulseColor = isDark ? '#60a5fa' : '#2563eb';
                      } else if (isStreaming && trace.stage === 'inference') {
                        pulseColor = isDark ? '#34d399' : '#059669';
                      }

                      return (
                        <g key={trace.id}>
                          <path className="mar-trace-base" d={trace.d} />
                          <circle
                            className="mar-trace-end"
                            cx={trace.via[0]}
                            cy={trace.via[1]}
                            r="3"
                          />
                          {isOnline && (
                            <m.path
                              d={trace.d}
                              stroke={pulseColor}
                              strokeWidth={stageActive ? 2.1 : 1.65}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              filter={`url(#${glowFilterId}-glow)`}
                              initial={{
                                pathLength: trace.pulseLength,
                                pathOffset: -0.25,
                                opacity: 0,
                              }}
                              animate={
                                reducedMotion
                                  ? { pathOffset: 0.25, opacity: 0.5 }
                                  : {
                                      pathOffset: [-0.25, 1.15],
                                      opacity: [0, 1, 1, 0],
                                    }
                              }
                              transition={
                                reducedMotion
                                  ? { duration: 0.01 }
                                  : {
                                      duration,
                                      repeat: Infinity,
                                      repeatDelay: stageActive ? 0.25 : 0.85,
                                      delay: trace.delay,
                                      ease: 'linear',
                                    }
                              }
                            />
                          )}
                          {burstKey > 0 && isOnline && !reducedMotion && (
                            <m.path
                              key={`${trace.id}-burst-${burstKey}`}
                              d={trace.d}
                              stroke={isDark ? '#ffffff' : '#2563eb'}
                              strokeWidth={2.3}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              filter={`url(#${glowFilterId}-glow)`}
                              initial={{
                                pathLength: 0.28,
                                pathOffset: -0.2,
                                opacity: 1,
                              }}
                              animate={{ pathOffset: 1.2, opacity: [1, 1, 0] }}
                              transition={{ duration: 0.6, ease: 'easeOut' }}
                            />
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Top-Left Pill: Voyage AI · RAG */}
                  <div
                    className={`mar-pill mar-pill--top-left${
                      isRetrieving ? ' is-retrieval' : ''
                    }`}
                  >
                    <Layers size={13} className="mar-pill-ico" aria-hidden="true" />
                    <span>Voyage AI · RAG</span>
                  </div>

                  {/* Top-Right Pill: Groq · Llama 3.3 */}
                  <div
                    className={`mar-pill mar-pill--top-right${
                      isStreaming ? ' is-inference' : ''
                    }`}
                  >
                    <Cpu size={13} className="mar-pill-ico" aria-hidden="true" />
                    <span>Groq · Llama 3.3</span>
                  </div>

                  {/* Center Silicon Chip Die */}
                  <m.button
                    type="button"
                    className="mar-core"
                    onClick={handleChipClick}
                    whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                    aria-label="Trigger AI Runtime signal burst"
                  >
                    <span className="mar-core-grid" aria-hidden="true" />
                    <AnimatePresence>
                      {burstKey > 0 && !reducedMotion && (
                        <m.span
                          key={`ripple-${burstKey}`}
                          className="mar-core-ripple"
                          initial={{ scale: 0.9, opacity: 0.55 }}
                          animate={{ scale: 1.55, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.55, ease: 'easeOut' }}
                        />
                      )}
                    </AnimatePresence>
                    <span className="mar-core-badge" aria-hidden="true">
                      <Sparkles size={19} strokeWidth={2} />
                    </span>
                  </m.button>

                  {/* Bottom-Center Pill: Live Assistant Status */}
                  <div className="mar-pill mar-pill--bottom" aria-live="polite">
                    <span className="mar-dot-wrap" aria-hidden="true">
                      {statusInfo.ping && !reducedMotion && (
                        <span
                          className={`mar-dot-ping is-${statusInfo.tone}`}
                        />
                      )}
                      <span
                        className={`mar-state-dot is-${statusInfo.tone}`}
                      />
                    </span>
                    <span>{statusInfo.label}</span>
                  </div>
                </div>

                {/* Live Infrastructure Status Strip */}
                <div className="mar-infra-grid tnum" aria-label="Live runtime telemetry">
                  <div className="mar-infra-card">
                    <span className="mar-infra-key">
                      {isOnline ? (
                        <Wifi
                          size={13}
                          className="mar-ico-emerald"
                          aria-hidden="true"
                        />
                      ) : (
                        <WifiOff
                          size={13}
                          className="mar-ico-rose"
                          aria-hidden="true"
                        />
                      )}
                      <span>Network</span>
                    </span>
                    <strong className={isOnline ? 'is-online' : 'is-offline'}>
                      {isOnline ? 'Online' : 'Offline'}
                    </strong>
                  </div>

                  <div className="mar-infra-card">
                    <span className="mar-infra-key">
                      <Radio
                        size={13}
                        className={
                          presenceState === 'connected'
                            ? 'mar-ico-emerald'
                            : presenceState === 'connecting'
                              ? 'mar-ico-amber'
                              : 'mar-ico-muted'
                        }
                        aria-hidden="true"
                      />
                      <span>Presence</span>
                    </span>
                    <strong
                      className={
                        presenceState === 'connected' ? 'is-online' : ''
                      }
                    >
                      {presenceLabel}
                    </strong>
                  </div>
                </div>

                {/* Editorial Summary Copy */}
                <div className="mar-copy-block">
                  <h3>AI Runtime</h3>
                  <p>
                    Requests embed through Voyage AI for retrieval, stream
                    responses via Groq, and reflect live browser network and
                    Supabase presence state.
                  </p>
                </div>

                {/* 3-Step Request Pipeline Card */}
                <div className="mar-pipeline" aria-label="Request pipeline stages">
                  {PIPELINE_STEPS.map((item) => (
                    <div key={item.step} className="mar-pipeline-cell">
                      <span>{item.step}</span>
                      <strong>{item.value}</strong>
                    </div>
                  ))}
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
