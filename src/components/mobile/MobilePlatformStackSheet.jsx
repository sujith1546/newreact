import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  m,
  useDragControls,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'framer-motion';
import { Layers, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import useBottomSheetBehavior from '../../hooks/useBottomSheetBehavior';
import { useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';
import './MobilePlatformStackSheet.css';

/**
 * Verified architectural layers mapped bottom -> middle -> top from repo sources.
 */
export const PORTFOLIO_PLATFORM_LAYERS = [
  {
    id: 'data',
    label: 'Data',
    detail: 'Supabase PostgreSQL, RLS policies, Realtime sync & vector knowledge base',
  },
  {
    id: 'api',
    label: 'API',
    detail: '10 /api endpoints, Voyage-3-Lite RAG, Groq Llama 3.3 SSE & Upstash Redis',
  },
  {
    id: 'interface',
    label: 'Interface',
    detail: 'React 19.2.7, Vite 8 chunks, Framer Motion 12, OKLCH tokens & Workbox PWA',
  },
];

const ARCHITECTURE_PILLARS = [
  { step: '01 · Data', value: 'Supabase + RLS' },
  { step: '02 · API', value: '10 /api routes' },
  { step: '03 · UI', value: '9 views · PWA' },
];

/* Exact 2:1 Isometric Geometry */
const CX = 210;
const CY = 178;
const RX = 92;
const RY = 46;
const DEPTH = 16;

const TOP_FACE_POINTS = `${CX},${CY - RY} ${CX + RX},${CY} ${CX},${CY + RY} ${CX - RX},${CY}`;
const LEFT_FACE_POINTS = `${CX - RX},${CY} ${CX},${CY + RY} ${CX},${CY + RY + DEPTH} ${CX - RX},${CY + DEPTH}`;
const RIGHT_FACE_POINTS = `${CX},${CY + RY} ${CX + RX},${CY} ${CX + RX},${CY + DEPTH} ${CX},${CY + RY + DEPTH}`;

const SPRING_SLAB = {
  type: 'spring',
  stiffness: 230,
  damping: 24,
  mass: 0.85,
};

function DataSurface({ isDark, reducedMotion }) {
  const ringStroke = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(24,24,27,0.22)';
  const arcStroke = isDark ? 'rgba(255,255,255,0.68)' : 'rgba(24,24,27,0.68)';

  return (
    <g pointerEvents="none">
      <ellipse cx={CX} cy={CY} rx={48} ry={24} fill="none" stroke={ringStroke} strokeWidth="1" />
      <ellipse
        cx={CX}
        cy={CY}
        rx={30}
        ry={15}
        fill="none"
        stroke={ringStroke}
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <ellipse cx={CX} cy={CY} rx={12} ry={6} fill="none" stroke={arcStroke} strokeWidth="1.2" />
      <m.path
        d={`M ${CX - 34} ${CY - 17} A 48 24 0 0 1 ${CX + 38} ${CY - 14}`}
        fill="none"
        stroke={arcStroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        animate={reducedMotion ? undefined : { opacity: [0.35, 0.95, 0.35] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      {[
        { x: CX - 32, y: CY + 10 },
        { x: CX + 30, y: CY - 8 },
        { x: CX + 8, y: CY + 18 },
      ].map((pt, idx) => (
        <m.circle
          key={idx}
          cx={pt.x}
          cy={pt.y}
          r="2.2"
          fill={isDark ? '#e4e4e7' : '#18181b'}
          animate={reducedMotion ? undefined : { opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 2.2, delay: idx * 0.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </g>
  );
}

function ApiSurface({ isDark, reducedMotion }) {
  const traceColor = isDark ? 'rgba(255,255,255,0.24)' : 'rgba(24,24,27,0.22)';
  const packetColor = isDark ? '#ffffff' : '#18181b';

  return (
    <g pointerEvents="none">
      <path
        d={`M ${CX - 46} ${CY} L ${CX - 14} ${CY - 16} L ${CX + 18} ${CY} L ${CX + 46} ${CY - 14}`}
        fill="none"
        stroke={traceColor}
        strokeWidth="1.2"
      />
      <path
        d={`M ${CX - 36} ${CY + 14} L ${CX} ${CY - 4} L ${CX + 34} ${CY + 13}`}
        fill="none"
        stroke={traceColor}
        strokeWidth="1.2"
      />
      <polygon
        points={`${CX},${CY - 9} ${CX + 18},${CY} ${CX},${CY + 9} ${CX - 18},${CY}`}
        fill={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,24,27,0.08)'}
        stroke={isDark ? 'rgba(255,255,255,0.45)' : 'rgba(24,24,27,0.45)'}
        strokeWidth="1"
      />
      {!reducedMotion && (
        <>
          <m.circle
            r="2.3"
            fill={packetColor}
            animate={{
              cx: [CX - 46, CX - 14, CX + 18, CX + 46],
              cy: [CY, CY - 16, CY, CY - 14],
              opacity: [0, 1, 1, 0],
            }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
          />
          <m.circle
            r="2"
            fill={packetColor}
            animate={{
              cx: [CX + 34, CX, CX - 36],
              cy: [CY + 13, CY - 4, CY + 14],
              opacity: [0, 0.9, 0],
            }}
            transition={{ duration: 2.2, delay: 0.9, repeat: Infinity, ease: 'linear' }}
          />
        </>
      )}
    </g>
  );
}

function InterfaceSurface({ isDark, clipId, reducedMotion }) {
  const markFill = isDark ? '#18181b' : '#ffffff';
  const bracketStroke = isDark ? 'rgba(24,24,27,0.35)' : 'rgba(255,255,255,0.35)';

  const makeMiniDiamond = (dx, dy) => {
    const x = CX + dx;
    const y = CY + dy;
    return `${x},${y - 5} ${x + 10},${y} ${x},${y + 5} ${x - 10},${y}`;
  };

  return (
    <g pointerEvents="none">
      <path
        d={`M ${CX - 10} ${CY - RY + 12} L ${CX} ${CY - RY + 7} L ${CX + 10} ${CY - RY + 12}`}
        fill="none"
        stroke={bracketStroke}
        strokeWidth="1"
      />
      <path
        d={`M ${CX - 10} ${CY + RY - 12} L ${CX} ${CY + RY - 7} L ${CX + 10} ${CY + RY - 12}`}
        fill="none"
        stroke={bracketStroke}
        strokeWidth="1"
      />
      <g opacity="0.88">
        <polygon points={makeMiniDiamond(0, -7)} fill={markFill} />
        <polygon points={makeMiniDiamond(12, -1)} fill={markFill} />
        <polygon points={makeMiniDiamond(-12, -1)} fill={markFill} />
        <polygon points={makeMiniDiamond(0, 5)} fill={markFill} />
      </g>
      {!reducedMotion && (
        <g clipPath={`url(#${clipId})`}>
          <m.rect
            y={CY - RY - 20}
            width="42"
            height={RY * 2 + 40}
            fill={isDark ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.22)'}
            transform="skewX(-28)"
            animate={{ x: [CX - 170, CX + 190] }}
            transition={{
              duration: 3.6,
              repeat: Infinity,
              repeatDelay: 2.2,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        </g>
      )}
    </g>
  );
}

/**
 * Swipe-dismissible Bento-16 Platform Stack bottom sheet visualizing Data, API,
 * and Interface layers of the live portfolio architecture.
 */
export default function MobilePlatformStackSheet({
  isOpen,
  onClose,
  layers = PORTFOLIO_PLATFORM_LAYERS,
}) {
  const reducedMotion = useReducedMotion();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const uid = useId().replace(/:/g, '');
  const sheetRef = useRef(null);
  const stageCardRef = useRef(null);
  const dragControls = useDragControls();

  const [isLockedOpen, setIsLockedOpen] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [activeLayerId, setActiveLayerId] = useState(null);

  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: isOpen,
    onClose,
    sheetRef,
    sheetKey: 'mobile-platform-stack',
    dragCloseDistance: 240,
  });

  useEffect(() => {
    if (isOpen) {
      setIsLockedOpen(true);
      setActiveLayerId(null);
      setIsHovered(false);
    }
  }, [isOpen]);

  const isSpread = isLockedOpen || isHovered;
  const count = layers.length;

  const mouseX = useMotionValue(220);
  const mouseY = useMotionValue(160);
  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 26 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 26 });

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const smoothTiltX = useSpring(tiltX, { stiffness: 160, damping: 24 });
  const smoothTiltY = useSpring(tiltY, { stiffness: 160, damping: 24 });

  const spotlightBg = useMotionTemplate`radial-gradient(340px circle at ${smoothX}px ${smoothY}px, ${
    isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,24,27,0.055)'
  }, transparent 70%)`;

  const handleStagePointerMove = (e) => {
    if (reducedMotion || !stageCardRef.current) return;
    const rect = stageCardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    mouseX.set(x);
    mouseY.set(y);

    const nx = (x / rect.width - 0.5) * 2;
    const ny = (y / rect.height - 0.5) * 2;
    tiltX.set(-ny * 3.5);
    tiltY.set(nx * 3.5);
  };

  const handleStagePointerLeave = () => {
    setIsHovered(false);
    setActiveLayerId(null);
    tiltX.set(0);
    tiltY.set(0);
  };

  const handleToggleLock = () => {
    haptic.light();
    setIsLockedOpen((prev) => !prev);
  };

  const handleStageKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggleLock();
    }
  };

  const getLayerY = (index, id) => {
    const centerOffset = index - (count - 1) / 2;
    const baseStep = isSpread ? 54 : 18;
    const focusBoost = activeLayerId === id ? -8 : 0;
    return -centerOffset * baseStep + focusBoost;
  };

  const focusedLayer = layers.find((l) => l.id === activeLayerId) || null;

  const topClipId = `b16-top-clip-${uid}`;
  const topGradId = `b16-top-grad-${uid}`;
  const slabGradId = `b16-slab-grad-${uid}`;
  const conduitGradId = `b16-conduit-grad-${uid}`;
  const shadowGradId = `b16-shadow-grad-${uid}`;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="mpl-portal-root">
      <AnimatePresence>
        {isOpen && (
          <React.Fragment key="platform-stack-layer">
            <m.div
              className="mpl-backdrop"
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
              className="mpl-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mpl-title"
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
                className="mpl-handle-bar"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <span className="mpl-handle" />
              </div>

              <header
                className="mpl-header"
                onPointerDown={(e) => {
                  if (!e.target.closest('button')) dragControls.start(e);
                }}
              >
                <div className="mpl-header-copy">
                  <span className="mpl-header-icon" aria-hidden="true">
                    <Layers size={17} strokeWidth={2} />
                  </span>
                  <div>
                    <h2 id="mpl-title">Platform Stack</h2>
                    <p>
                      <span className="mpl-live-dot" />
                      Data · API · Interface
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="mpl-close"
                  onClick={onClose}
                  aria-label="Close Platform Stack"
                >
                  <X size={16} />
                </button>
              </header>

              <div className="mpl-body">
                {/* Interactive Bento-16 Isometric Layer Card */}
                <div
                  ref={stageCardRef}
                  className={`mpl-stage-card${isSpread ? ' is-spread' : ''}`}
                  onMouseEnter={() => setIsHovered(true)}
                  onMouseMove={handleStagePointerMove}
                  onMouseLeave={handleStagePointerLeave}
                  onClick={handleToggleLock}
                  onKeyDown={handleStageKeyDown}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSpread}
                  aria-label={`Three layers, one portfolio — ${
                    isSpread ? 'collapse' : 'spread'
                  } layer stack`}
                >
                  {!reducedMotion && (
                    <m.div
                      className="mpl-spotlight"
                      style={{ background: spotlightBg }}
                      aria-hidden="true"
                    />
                  )}

                  <div className="mpl-stage-top">
                    <div className="mpl-deploy-pill">
                      <Layers size={13} className="mpl-deploy-ico" aria-hidden="true" />
                      <span>Vercel · Full-Stack SPA</span>
                    </div>
                  </div>

                  <div className="mpl-iso-viewport">
                    <m.div
                      className="mpl-iso-tilt"
                      style={
                        reducedMotion
                          ? undefined
                          : {
                              rotateX: smoothTiltX,
                              rotateY: smoothTiltY,
                              transformStyle: 'preserve-3d',
                            }
                      }
                    >
                      <svg
                        viewBox="56 26 456 306"
                        className="mpl-iso-svg"
                        role="img"
                        aria-label="Isometric three-layer architecture stack: Data, API, Interface"
                      >
                        <defs>
                          <clipPath id={topClipId}>
                            <polygon points={TOP_FACE_POINTS} />
                          </clipPath>

                          <linearGradient id={topGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor={isDark ? '#ffffff' : '#27272a'} />
                            <stop offset="100%" stopColor={isDark ? '#e4e4e7' : '#09090b'} />
                          </linearGradient>

                          <linearGradient id={slabGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor={isDark ? '#27272a' : '#f4f4f5'} />
                            <stop offset="100%" stopColor={isDark ? '#141418' : '#e4e4e7'} />
                          </linearGradient>

                          <linearGradient id={conduitGradId} x1="0%" y1="100%" x2="0%" y2="0%">
                            <stop
                              offset="0%"
                              stopColor={isDark ? '#ffffff' : '#18181b'}
                              stopOpacity="0.08"
                            />
                            <stop
                              offset="50%"
                              stopColor={isDark ? '#ffffff' : '#18181b'}
                              stopOpacity="0.65"
                            />
                            <stop
                              offset="100%"
                              stopColor={isDark ? '#ffffff' : '#18181b'}
                              stopOpacity="0.12"
                            />
                          </linearGradient>

                          <radialGradient id={shadowGradId} cx="50%" cy="50%" r="50%">
                            <stop
                              offset="0%"
                              stopColor={isDark ? '#000000' : '#18181b'}
                              stopOpacity={isDark ? '0.68' : '0.16'}
                            />
                            <stop
                              offset="68%"
                              stopColor={isDark ? '#000000' : '#18181b'}
                              stopOpacity={isDark ? '0.28' : '0.06'}
                            />
                            <stop
                              offset="100%"
                              stopColor={isDark ? '#000000' : '#18181b'}
                              stopOpacity="0"
                            />
                          </radialGradient>
                        </defs>

                        {/* Dual-Ring Isometric Orbital Floor Base */}
                        <g transform={`translate(${CX}, ${CY + 72})`}>
                          <g transform="scale(1, 0.5)">
                            <m.circle
                              cx="0"
                              cy="0"
                              r="138"
                              fill="none"
                              stroke={
                                isDark ? 'rgba(255,255,255,0.14)' : 'rgba(24,24,27,0.14)'
                              }
                              strokeWidth="1.2"
                              strokeDasharray="4 6"
                              style={{ transformOrigin: '0px 0px' }}
                              animate={reducedMotion ? undefined : { rotate: 360 }}
                              transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
                            />
                          </g>

                          <ellipse
                            cx="0"
                            cy="0"
                            rx="114"
                            ry="57"
                            fill="none"
                            stroke={
                              isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,24,27,0.08)'
                            }
                            strokeWidth="1"
                          />

                          {[
                            [-122, 0, -110, 0],
                            [110, 0, 122, 0],
                            [0, -63, 0, -54],
                            [0, 54, 0, 63],
                          ].map(([x1, y1, x2, y2], idx) => (
                            <line
                              key={idx}
                              x1={x1}
                              y1={y1}
                              x2={x2}
                              y2={y2}
                              stroke={
                                isDark ? 'rgba(255,255,255,0.22)' : 'rgba(24,24,27,0.22)'
                              }
                              strokeWidth="1"
                            />
                          ))}

                          <m.ellipse
                            cx="0"
                            cy="4"
                            fill={`url(#${shadowGradId})`}
                            animate={{
                              rx: isSpread ? 104 : 92,
                              ry: isSpread ? 50 : 44,
                              opacity: isSpread ? 0.85 : 1,
                            }}
                            transition={SPRING_SLAB}
                          />
                        </g>

                        {/* Inter-Layer Vertical Fiber-Optic Conduits */}
                        <m.g
                          initial={false}
                          animate={{ opacity: isSpread ? 1 : 0 }}
                          transition={{ duration: reducedMotion ? 0.01 : 0.3 }}
                          pointerEvents="none"
                        >
                          {[
                            { x: CX - 34, delay: 0 },
                            { x: CX, delay: 0.45 },
                            { x: CX + 34, delay: 0.9 },
                          ].map((beam, idx) => (
                            <g key={idx}>
                              <line
                                x1={beam.x}
                                y1={CY + 52}
                                x2={beam.x}
                                y2={CY - 58}
                                stroke={`url(#${conduitGradId})`}
                                strokeWidth="1.2"
                                strokeDasharray="2 3"
                              />
                              {!reducedMotion && isSpread && (
                                <m.circle
                                  cx={beam.x}
                                  r="2.2"
                                  fill={isDark ? '#ffffff' : '#18181b'}
                                  animate={{
                                    cy: [CY + 48, CY - 54],
                                    opacity: [0, 1, 1, 0],
                                  }}
                                  transition={{
                                    duration: 1.8,
                                    delay: beam.delay,
                                    repeat: Infinity,
                                    ease: 'easeInOut',
                                  }}
                                />
                              )}
                            </g>
                          ))}
                        </m.g>

                        {/* 3D Extruded Isometric Slabs + Lockstep Leader Pills */}
                        {layers.map((layer, index) => {
                          const isTop = index === count - 1;
                          const isSelected = activeLayerId === layer.id;
                          const isDimmed = Boolean(activeLayerId && !isSelected);
                          const targetY = getLayerY(index, layer.id);
                          const pillFanY = isSpread
                            ? 0
                            : -(index - (count - 1) / 2) * 15;
                          const layerTransition = reducedMotion
                            ? { duration: 0.01 }
                            : {
                                ...SPRING_SLAB,
                                delay: isSpread
                                  ? index * 0.03
                                  : (count - 1 - index) * 0.02,
                              };

                          const leftFaceFill = isTop
                            ? isDark
                              ? '#a1a1aa'
                              : '#27272a'
                            : isDark
                              ? '#18181b'
                              : '#d4d4d8';

                          const rightFaceFill = isTop
                            ? isDark
                              ? '#71717a'
                              : '#18181b'
                            : isDark
                              ? '#0f0f12'
                              : '#a1a1aa';

                          const rimStroke = isTop
                            ? isDark
                              ? '#ffffff'
                              : '#52525b'
                            : isSelected
                              ? isDark
                                ? '#e4e4e7'
                                : '#18181b'
                              : isDark
                                ? 'rgba(255,255,255,0.16)'
                                : 'rgba(24,24,27,0.18)';

                          const leaderStartX = CX + RX + 6;
                          const leaderEndX = 360;
                          const elbowX1 = leaderStartX + 14;
                          const elbowX2 = leaderEndX - 10;
                          const pillAnchorY = CY + 4 + pillFanY;
                          const leaderPath = `M ${leaderStartX} ${CY + 4} L ${elbowX1} ${CY + 4} L ${elbowX2} ${pillAnchorY} L ${leaderEndX} ${pillAnchorY}`;

                          return (
                            <m.g
                              key={layer.id}
                              initial={false}
                              animate={{
                                y: targetY,
                                opacity: isDimmed ? 0.42 : 1,
                              }}
                              transition={layerTransition}
                            >
                              <m.path
                                initial={false}
                                animate={{ d: leaderPath }}
                                transition={layerTransition}
                                fill="none"
                                stroke={
                                  isSelected
                                    ? isDark
                                      ? '#ffffff'
                                      : '#18181b'
                                    : isDark
                                      ? 'rgba(255,255,255,0.22)'
                                      : 'rgba(24,24,27,0.22)'
                                }
                                strokeWidth={isSelected ? '1.4' : '1'}
                                strokeDasharray="3 3"
                              />
                              <circle
                                cx={leaderStartX}
                                cy={CY + 4}
                                r={isSelected ? '3' : '2.2'}
                                fill={
                                  isSelected
                                    ? isDark
                                      ? '#ffffff'
                                      : '#18181b'
                                    : isDark
                                      ? '#71717a'
                                      : '#a1a1aa'
                                }
                              />

                              <g
                                className="mpl-slab-hit"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  haptic.light();
                                  setActiveLayerId((prev) =>
                                    prev === layer.id ? null : layer.id
                                  );
                                }}
                              >
                                <polygon points={LEFT_FACE_POINTS} fill={leftFaceFill} />
                                <polygon points={RIGHT_FACE_POINTS} fill={rightFaceFill} />
                                <polygon
                                  points={TOP_FACE_POINTS}
                                  fill={`url(#${isTop ? topGradId : slabGradId})`}
                                  stroke={rimStroke}
                                  strokeWidth="1.2"
                                />

                                {layer.id === 'data' && (
                                  <DataSurface
                                    isDark={isDark}
                                    reducedMotion={reducedMotion}
                                  />
                                )}
                                {layer.id === 'api' && (
                                  <ApiSurface
                                    isDark={isDark}
                                    reducedMotion={reducedMotion}
                                  />
                                )}
                                {layer.id === 'interface' && (
                                  <InterfaceSurface
                                    clipId={topClipId}
                                    isDark={isDark}
                                    reducedMotion={reducedMotion}
                                  />
                                )}
                              </g>

                              <m.g
                                initial={false}
                                animate={{ y: pillFanY }}
                                transition={layerTransition}
                              >
                                <foreignObject
                                  x={leaderEndX + 6}
                                  y={CY - 16}
                                  width="138"
                                  height="40"
                                >
                                  <div
                                    xmlns="http://www.w3.org/1999/xhtml"
                                    className="mpl-fo-wrap"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      className={`mpl-layer-pill${
                                        isSelected ? ' is-selected' : ''
                                      }`}
                                      aria-pressed={isSelected}
                                      onMouseEnter={() => setActiveLayerId(layer.id)}
                                      onMouseLeave={() => setActiveLayerId(null)}
                                      onFocus={() => setActiveLayerId(layer.id)}
                                      onBlur={() => setActiveLayerId(null)}
                                      onClick={() => {
                                        haptic.light();
                                        setActiveLayerId((prev) =>
                                          prev === layer.id ? null : layer.id
                                        );
                                      }}
                                    >
                                      <span className="mpl-layer-dot" aria-hidden="true" />
                                      <span>{layer.label}</span>
                                    </button>
                                  </div>
                                </foreignObject>
                              </m.g>
                            </m.g>
                          );
                        })}
                      </svg>
                    </m.div>
                  </div>
                </div>

                {/* Live Monospace Architectural Readout Strip */}
                <div className="mpl-readout-wrap">
                  <AnimatePresence mode="wait">
                    <m.p
                      key={
                        focusedLayer
                          ? focusedLayer.id
                          : isSpread
                            ? 'spread'
                            : 'collapsed'
                      }
                      className="mpl-readout"
                      initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                    >
                      {focusedLayer
                        ? `${focusedLayer.label.toUpperCase()} — ${focusedLayer.detail}`
                        : isSpread
                          ? 'ALL LAYERS SPREAD — Tap a pill or slab to inspect'
                          : 'COLLAPSED — Tap stack card to spread layers'}
                    </m.p>
                  </AnimatePresence>
                </div>

                {/* Editorial Platform Summary */}
                <div className="mpl-copy-block">
                  <h3>Three layers, one portfolio</h3>
                  <p>
                    Supabase storage, serverless RAG APIs, and the React 19 UI
                    ship from a single repo to Vercel with shared security and
                    theme configuration.
                  </p>
                </div>

                {/* 3-Column Verified Summary Strip */}
                <div className="mpl-pillars-grid tnum" aria-label="Platform layer summary">
                  {ARCHITECTURE_PILLARS.map((item) => (
                    <div key={item.step} className="mpl-pillar-cell">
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
