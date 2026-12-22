import { useId } from 'react';
import { createPortal } from 'react-dom';
import { m } from 'framer-motion';
import { Monitor, Smartphone } from 'lucide-react';

// Tuning knobs (seconds). Keep ringDelay + ringDuration === SWITCH_SWAP_AT + AFTER_SWAP.ready.
export const IRIS = {
  closeDuration: 0.65,
  openDuration: 0.65,
  contentDelay: 0.6,
  ringDelay: 0.55,
  ringDuration: 1.15,
  ease: [0.76, 0, 0.24, 1],
  ringEase: [0.65, 0, 0.35, 1],
};

// Dark iris on light theme, light iris on dark theme.
const IRIS_BG = 'var(--text-primary, #111111)';
const IRIS_FG = 'var(--bg-primary, #ffffff)';

const RING_RADIUS = 32;
// Universal radius in 100x100 slice viewBox (corner distance is max sqrt(50^2 + 50^2) = 70.71)
const OPEN_RADIUS = 76;

export default function ViewSwitchVeil({
  target,
  phase,
  reducedMotion,
  startClosed = false,
}) {
  const uid = useId().replace(/:/g, '');
  const maskId = `vs-iris-mask-${uid}`;

  if (typeof document === 'undefined' || !target || reducedMotion) return null;

  const isMobile = target === 'mobile';
  const Icon = isMobile ? Smartphone : Monitor;
  const opening = phase === 'opening';
  const showContent = phase === 'closing';

  // On abrupt viewport jumps (e.g. Chrome DevTools Device Toggle 1440px -> 393px),
  // start already covered at r=0 so a squished 300px sidebar never shows for even 1 frame.
  const initialRadius = startClosed ? 0 : OPEN_RADIUS;
  const contentDelay = startClosed ? 0.12 : IRIS.contentDelay;
  const ringDelay = startClosed ? 0.08 : IRIS.ringDelay;

  return createPortal(
    <div
      className="vs-iris-veil"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 20000000, // Above WelcomeModal (10000000), CommandPalette (10000003) & CSS shield (19999999)
        overflow: 'hidden',
        pointerEvents: 'auto',
        cursor: 'progress',
      }}
    >
      {/* Crisp SVG mask iris: immune to zoom flips, zero giant box-shadow buffer,
          perfect circle at every aspect ratio via xMidYMid slice */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, display: 'block' }}
      >
        <defs>
          <mask id={maskId}>
            <rect width="100" height="100" fill="#ffffff" />
            <m.circle
              cx="50"
              cy="50"
              fill="#000000"
              initial={{ r: initialRadius }}
              animate={{ r: opening ? OPEN_RADIUS : 0 }}
              transition={{
                duration: opening
                  ? IRIS.openDuration
                  : startClosed
                  ? 0
                  : IRIS.closeDuration,
                ease: IRIS.ease,
              }}
            />
          </mask>
        </defs>
        <rect width="100" height="100" fill={IRIS_BG} mask={`url(#${maskId})`} />
      </svg>

      {/* Ring + icon + label, centered above the cover */}
      <m.div
        className="vs-iris-content"
        initial={{ opacity: 0 }}
        animate={{ opacity: showContent ? 1 : 0 }}
        transition={
          showContent
            ? { duration: 0.2, delay: contentDelay }
            : { duration: 0.15 }
        }
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          color: IRIS_FG,
          fontFamily: 'var(--app-font, var(--font-sans, Inter, sans-serif))',
          pointerEvents: 'none',
        }}
      >
        <div style={{ position: 'relative', width: 76, height: 76 }}>
          <svg
            width="76"
            height="76"
            viewBox="0 0 76 76"
            fill="none"
            style={{ transform: 'rotate(-90deg)', display: 'block' }}
          >
            <circle
              cx="38"
              cy="38"
              r={RING_RADIUS}
              stroke="currentColor"
              strokeOpacity="0.25"
              strokeWidth="3"
            />
            <m.circle
              cx="38"
              cy="38"
              r={RING_RADIUS}
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                duration: IRIS.ringDuration,
                delay: ringDelay,
                ease: IRIS.ringEase,
              }}
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon size={28} strokeWidth={1.75} />
          </div>
        </div>
        <span style={{ fontSize: 15, fontWeight: 500, letterSpacing: '-0.01em' }}>
          {isMobile ? 'Mobile view' : 'Desktop view'}
        </span>
      </m.div>
    </div>,
    document.body
  );
}
