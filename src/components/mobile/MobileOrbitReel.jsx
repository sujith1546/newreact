import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  m,
  animate,
  useAnimationFrame,
  useMotionValue,
  useTransform,
} from 'framer-motion';
import { ChevronLeft, ChevronRight, Disc, Orbit, Quote } from 'lucide-react';
import { PRESS_TAP, useReducedMotion } from '../../styles/motion';
import './MobileOrbitReel.css';

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
const lerp = (a, b, t) => a + (b - a) * t;
const mod = (n, total) => (total > 0 ? ((n % total) + total) % total : 0);

function wrapDeg(deg) {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

function toOrbitThumbUrl(url) {
  if (typeof url !== 'string' || !url.includes('images.unsplash.com')) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('w', '540');
    parsed.searchParams.set('q', '80');
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Single orbital card rendered along the wheel-to-arc path using GPU transform & opacity only.
 */
function OrbitCard({
  item,
  slotIndex,
  slotAngleDeg,
  itemIndex,
  slotCount,
  isFocused,
  angleMV,
  morphMV,
  stageWidth,
  apexY,
  cyRing,
  rRing,
  rArc,
  scaleRing,
  cardBaseW,
  cardBaseH,
  cornerRadiusPx,
  tilt,
  fallbackSrc,
  onCardClick,
}) {
  const img = toOrbitThumbUrl(item._resolvedImg);
  const [imgSrc, setImgSrc] = useState(img || null);

  useEffect(() => {
    setImgSrc(img || null);
  }, [img]);

  const computeRelDeg = (a) => {
    if (slotCount <= 1) return 0;
    return wrapDeg(slotAngleDeg - a);
  };

  const x = useTransform([angleMV, morphMV], ([a, morphVal]) => {
    const t = clamp(morphVal, 0, 1);
    const rel = computeRelDeg(a);
    const rad = (rel * Math.PI) / 180;
    const r = lerp(rRing, rArc, t);
    return stageWidth / 2 + r * Math.sin(rad) - cardBaseW / 2;
  });

  const y = useTransform([angleMV, morphMV], ([a, morphVal]) => {
    const t = clamp(morphVal, 0, 1);
    const rel = computeRelDeg(a);
    const rad = (rel * Math.PI) / 180;
    const r = lerp(rRing, rArc, t);
    const cyArc = apexY + rArc;
    const cy = lerp(cyRing, cyArc, t);
    return cy - r * Math.cos(rad) - cardBaseH / 2;
  });

  const rotate = useTransform(angleMV, (a) => {
    if (!tilt || slotCount <= 1) return 0;
    return computeRelDeg(a);
  });

  const scale = useTransform([angleMV, morphMV], ([a, morphVal]) => {
    const t = clamp(morphVal, 0, 1);
    const baseS = lerp(scaleRing, 1, t);
    if (t < 0.15) return baseS;
    const relAbs = Math.abs(computeRelDeg(a));
    // Subtle center emphasis along top arc
    const arcBoost = Math.max(0.84, 1 - Math.min(45, relAbs) * 0.0028);
    return lerp(baseS, arcBoost, clamp((t - 0.15) / 0.85, 0, 1));
  });

  const opacity = useTransform([angleMV, morphMV], ([a, morphVal]) => {
    const t = clamp(morphVal, 0, 1);
    if (t < 0.2) return 1;
    const relAbs = Math.abs(computeRelDeg(a));
    const horizonFade = relAbs <= 54 ? 1 : clamp(1 - (relAbs - 54) / 28, 0, 1);
    return lerp(1, horizonFade, clamp((t - 0.2) / 0.8, 0, 1));
  });

  const overlayOpacity = useTransform(morphMV, (morphVal) =>
    clamp((morphVal - 0.55) / 0.35, 0, 1)
  );

  return (
    <m.button
      type="button"
      data-slot-index={slotIndex}
      data-item-index={itemIndex}
      className={`mor-card${isFocused ? ' is-focused' : ''}${imgSrc ? '' : ' is-quote'}`}
      style={{
        width: cardBaseW,
        height: cardBaseH,
        borderRadius: cornerRadiusPx,
        x,
        y,
        rotate,
        scale,
        opacity,
        zIndex: isFocused ? 20 : 10,
      }}
      onClick={() => onCardClick(slotIndex, slotAngleDeg, item, itemIndex)}
      aria-label={`${item.title}, ${item.date}`}
      aria-current={isFocused ? 'true' : undefined}
    >
      {imgSrc ? (
        <div className="mor-card-media">
          <img
            src={imgSrc}
            alt={item.title}
            className="mor-card-img"
            width={Math.round(cardBaseW)}
            height={Math.round(cardBaseH)}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => {
              if (fallbackSrc && imgSrc !== fallbackSrc) {
                setImgSrc(fallbackSrc);
              }
            }}
          />
          <m.div className="mor-card-arc-badge" style={{ opacity: overlayOpacity }} aria-hidden="true">
            <span className="mor-card-date tnum">{item.date}</span>
          </m.div>
        </div>
      ) : (
        <div className="mor-quote-card">
          <Quote size={14} className="mor-quote-glyph" aria-hidden="true" />
          <p className="mor-quote-excerpt">&ldquo;{item.description}&rdquo;</p>
          <span className="mor-quote-title">{item.title}</span>
        </div>
      )}
    </m.button>
  );
}

/**
 * OrbitReel — Turning wheel of moment cards that sweeps smoothly into a top arc gallery.
 * Supports full React Bits Pro configuration defaults while integrating seamlessly with MotionLightbox.
 */
export function OrbitReel({
  items = [],
  activeIndex = 0,
  onChangeIndex,
  onOpenLightbox,
  fallbacks,
  paused = false,
  count = 18,
  defaultView = 'ring',
  spin = 8,
  autoplay = true,
  interval = 3.5,
  arc = 1,
  apex = 0.42,
  aspect = 0.8,
  radius = 0.07,
  gap = 0.18,
  tilt = true,
  flipWave = false,
  ariaLabel = 'Orbit reel of moments — tap a card to sweep into the arc or swipe to rotate',
  onViewChange,
  onActiveChange,
  onSelect,
}) {
  const reduced = useReducedMotion();
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const inViewRef = useRef(true);
  const pointerRef = useRef(null);
  const animAngleRef = useRef(null);
  const lastSwipeAtRef = useRef(0);
  const pauseAutoUntilRef = useRef(0);

  const [view, setView] = useState(defaultView);
  const [stageWidth, setStageWidth] = useState(354);
  const [flipTrigger, setFlipTrigger] = useState(0);

  const itemCount = items.length;
  const safeIndex = itemCount > 0 ? clamp(activeIndex, 0, itemCount - 1) : 0;
  const [activeSlot, setActiveSlot] = useState(safeIndex);
  const activeSlotRef = useRef(safeIndex);

  // Use 12 cards max on narrow phones (< 430px) vs 18 to lower transform & DOM work by 33%
  const targetCount = stageWidth < 430 ? Math.min(count, 12) : count;

  // Build evenly rounded full-pass slots around the ring
  const slots = useMemo(() => {
    if (itemCount === 0) return [];
    if (itemCount === 1) {
      return [{ slotIndex: 0, itemIndex: 0, item: items[0], angleDeg: 0 }];
    }
    const passes = Math.max(1, Math.round(targetCount / itemCount));
    const totalSlots = Math.min(72, passes * itemCount);
    const step = 360 / totalSlots;
    return Array.from({ length: totalSlots }, (_, slotIndex) => {
      const itemIndex = slotIndex % itemCount;
      return {
        slotIndex,
        itemIndex,
        item: items[itemIndex],
        angleDeg: slotIndex * step,
      };
    });
  }, [items, itemCount, targetCount]);

  const slotCount = slots.length;
  const stepDeg = slotCount > 1 ? 360 / slotCount : 360;

  const angleMV = useMotionValue(safeIndex * stepDeg);
  const morphMV = useMotionValue(defaultView === 'arc' ? 1 : 0);

  const safeIndexRef = useRef(safeIndex);
  const viewRef = useRef(view);
  const pausedRef = useRef(paused);
  safeIndexRef.current = safeIndex;
  viewRef.current = view;
  pausedRef.current = paused;

  // Measure container width cleanly
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setStageWidth(w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pause orbital animation cleanly when off-screen
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const scrollRoot = typeof document !== 'undefined' ? document.querySelector('.main-content') : null;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry) inViewRef.current = entry.isIntersecting;
      },
      { root: scrollRoot || null, threshold: 0.02 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  // Reset orbital angle baseline cleanly when filtered item list changes
  useEffect(() => {
    animAngleRef.current?.stop();
    animAngleRef.current = null;
    angleMV.jump(safeIndex * stepDeg);
    setActiveSlot(slotCount > 0 ? mod(safeIndex, slotCount) : 0);
  }, [slotCount]); // eslint-disable-line react-hooks/exhaustive-deps

  // Smooth morph between 'ring' (0) and 'arc' (1)
  useEffect(() => {
    const ctrl = animate(morphMV, view === 'arc' ? 1 : 0, {
      type: 'spring',
      stiffness: 220,
      damping: 26,
      mass: 0.9,
    });
    if (flipWave) setFlipTrigger((k) => k + 1);
    return () => ctrl.stop();
  }, [view, morphMV, flipWave]);

  const springAngleTo = (targetDeg, onDone) => {
    animAngleRef.current?.stop();
    animAngleRef.current = animate(angleMV, targetDeg, {
      type: 'spring',
      stiffness: 260,
      damping: 29,
      mass: 0.85,
      onComplete: () => {
        animAngleRef.current = null;
        onDone?.();
      },
    });
  };

  const syncNearestIndexFromAngle = (deg) => {
    if (slotCount <= 1 || itemCount <= 1) return;
    const nearestSlot = mod(Math.round(deg / stepDeg), slotCount);
    if (nearestSlot === activeSlotRef.current) return;
    activeSlotRef.current = nearestSlot;
    const nextIdx = nearestSlot % itemCount;
    setActiveSlot(nearestSlot);
    if (nextIdx !== safeIndexRef.current) {
      onChangeIndex?.(nextIdx);
      onActiveChange?.(items[nextIdx], nextIdx);
    }
  };

  // Continuous `spin` (deg/s) in Ring view
  useAnimationFrame((_, delta) => {
    if (
      reduced ||
      slotCount <= 1 ||
      viewRef.current !== 'ring' ||
      Math.abs(spin) < 0.05 ||
      pausedRef.current ||
      !inViewRef.current ||
      pointerRef.current?.lock === 'x' ||
      Boolean(animAngleRef.current) ||
      (typeof document !== 'undefined' && document.hidden)
    ) {
      return;
    }

    const dt = Math.min(0.05, Math.max(0, delta / 1000));
    const nextAngle = angleMV.get() + spin * dt;
    angleMV.set(nextAngle);
    syncNearestIndexFromAngle(nextAngle);
  });

  // Autoplay stepped advance in Arc view (`interval` seconds default 3.5s)
  useEffect(() => {
    if (reduced || slotCount <= 1 || view !== 'arc' || !autoplay) return undefined;
    const ms = Math.max(1200, Number(interval) * 1000 || 3500);
    const timer = setInterval(() => {
      if (
        pausedRef.current ||
        !inViewRef.current ||
        pointerRef.current?.lock === 'x' ||
        performance.now() < pauseAutoUntilRef.current ||
        (typeof document !== 'undefined' && document.hidden)
      ) {
        return;
      }
      const curAngle = angleMV.get();
      const targetAngle = (Math.round(curAngle / stepDeg) + 1) * stepDeg;
      springAngleTo(targetAngle);
      syncNearestIndexFromAngle(targetAngle);
    }, ms);
    return () => clearInterval(timer);
  }, [reduced, slotCount, view, autoplay, interval, stepDeg]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchView = (nextView, { skipSnap = false } = {}) => {
    if (nextView === view) return;
    setView(nextView);
    onViewChange?.(nextView);
    if (nextView === 'arc' && !skipSnap) {
      const snapped = Math.round(angleMV.get() / stepDeg) * stepDeg;
      springAngleTo(snapped);
      syncNearestIndexFromAngle(snapped);
    }
  };

  // Constant stage height across Ring and Arc prevents vertical layout jumps during morph
  const stageHeight = Math.round(clamp(stageWidth * 0.96, 336, 412));

  const ringStageSpace = Math.min(stageWidth - 24, stageHeight - 72);
  const chordFactor = slotCount > 1 ? (2 * Math.PI) / (slotCount * (1 + gap)) : 0.3;
  const heightRatio = chordFactor / aspect;
  const rRing = slotCount > 1 ? ringStageSpace / (2 + heightRatio) : 0;
  const wRing = slotCount > 1 ? clamp(rRing * chordFactor, 30, 56) : 168;

  const cardBaseW = Math.round(clamp(stageWidth * 0.4, 126, 176));
  const cardBaseH = Math.round(cardBaseW / aspect);
  const scaleRing = wRing / cardBaseW;
  const cornerRadiusPx = Math.round(cardBaseW * radius);

  const arcTrackSpace = stageHeight - 68;
  const apexY = Math.max(
    Math.ceil(cardBaseH / 2) + 12,
    Math.round(clamp(apex, 0.25, 0.65) * arcTrackSpace)
  );
  const cyRing = Math.round((stageHeight - 36) / 2);

  const rawArcRadius =
    slotCount > 1 ? ((slotCount * cardBaseW * (1 + gap)) / (2 * Math.PI)) * clamp(arc, 0.55, 2) : 400;
  const rArc = Math.max(cardBaseH * 1.6, rawArcRadius);

  // Touch & Pointer Horizontal Drag Scrubbing (preserves vertical `pan-y` feed scrolling)
  const dragDegPerPx = view === 'arc' ? stepDeg / (cardBaseW * 0.95) : 0.48;

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    pointerRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      startAngle: angleMV.get(),
      lock: null,
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    const p = pointerRef.current;
    if (!p || e.pointerId !== p.id) return;
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    if (!p.lock) {
      if (Math.hypot(dx, dy) < 7) return;
      p.lock = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
    }
    if (p.lock !== 'x') return;
    p.moved = true;
    animAngleRef.current?.stop();
    animAngleRef.current = null;
    angleMV.stop();

    const nextAngle = p.startAngle - dx * dragDegPerPx;
    angleMV.set(nextAngle);
    syncNearestIndexFromAngle(nextAngle);
  };

  const finishPointer = (e) => {
    const p = pointerRef.current;
    if (!p || e.pointerId !== p.id) return;
    pointerRef.current = null;
    if (p.lock !== 'x' || !p.moved) return;

    lastSwipeAtRef.current = Date.now();
    pauseAutoUntilRef.current = performance.now() + 2200;

    const dx = e.clientX - p.startX;
    const dt = Math.max(16, performance.now() - p.startTime);
    const vx = dx / dt;
    const projected = p.startAngle - (dx + vx * 140) * dragDegPerPx;
    const snapped = view === 'arc' ? Math.round(projected / stepDeg) * stepDeg : projected;

    springAngleTo(snapped);
    syncNearestIndexFromAngle(snapped);
  };

  const handleCardClick = (slotIdx, slotAngleDeg, item, itemIdx) => {
    if (Date.now() - lastSwipeAtRef.current < 180) return;
    pauseAutoUntilRef.current = performance.now() + 2600;

    const curAngle = angleMV.get();
    const rel = wrapDeg(slotAngleDeg - curAngle);

    if (view === 'ring') {
      const targetAngle = curAngle + rel;
      setActiveSlot(slotIdx);
      onChangeIndex?.(itemIdx);
      onActiveChange?.(item, itemIdx);
      springAngleTo(targetAngle);
      switchView('arc', { skipSnap: true });
      return;
    }

    // In Arc view: side card sweeps smoothly to top apex; centered apex card opens Lightbox
    if (Math.abs(rel) > 6) {
      const targetAngle = curAngle + rel;
      setActiveSlot(slotIdx);
      onChangeIndex?.(itemIdx);
      onActiveChange?.(item, itemIdx);
      springAngleTo(targetAngle);
    } else {
      onSelect?.(item, itemIdx);
      if (item?.id) onOpenLightbox?.(item.id);
    }
  };

  const handleStep = (delta) => {
    if (slotCount <= 1) return;
    pauseAutoUntilRef.current = performance.now() + 2600;
    const curSnapped = Math.round(angleMV.get() / stepDeg) * stepDeg;
    const target = curSnapped + delta * stepDeg;
    springAngleTo(target);
    syncNearestIndexFromAngle(target);
  };

  if (itemCount === 0) return null;

  const activeItem = items[safeIndex] || items[0];
  const ringHaloOpacity = view === 'ring' ? 1 : 0;

  return (
    <div
      ref={rootRef}
      className={`mor-wrap mor-wrap--${view}`}
      data-view={view}
      data-active-index={safeIndex}
      data-flip-tick={flipTrigger}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
    >
      <div
        ref={stageRef}
        className="mor-stage"
        style={{ height: stageHeight }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
      >
        {/* Subtle circular orbit hairline guide inside Ring view */}
        <div
          className="mor-orbit-guide"
          style={{
            width: rRing * 2,
            height: rRing * 2,
            left: stageWidth / 2 - rRing,
            top: cyRing - rRing,
            opacity: ringHaloOpacity,
          }}
          aria-hidden="true"
        />

        {/* Turning Ring Hub Center Callout (anchored cleanly at circle center) */}
        <div
          className="mor-hub-anchor"
          style={{
            left: stageWidth / 2,
            top: cyRing,
            width: Math.max(118, Math.round(rRing * 1.28)),
          }}
        >
          <AnimatePresence>
            {view === 'ring' && activeItem && (
              <m.button
                type="button"
                key="ring-center"
                className="mor-ring-hub"
                initial={reduced ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.22 }}
                onClick={() => switchView('arc')}
                aria-label={`Inspect ${activeItem.title} in arc view`}
              >
                <span className="mor-hub-count tnum">
                  {String(safeIndex + 1).padStart(2, '0')} / {String(itemCount).padStart(2, '0')}
                </span>
                <span className="mor-hub-title">{activeItem.title}</span>
                <span className="mor-hub-hint">Tap card</span>
              </m.button>
            )}
          </AnimatePresence>
        </div>

        {/* Orbital Wheel / Swept Arc Card Field */}
        <div className="mor-field">
          {slots.map((slot) => (
            <OrbitCard
              key={`${slotCount}-${slot.slotIndex}`}
              item={slot.item}
              slotIndex={slot.slotIndex}
              slotAngleDeg={slot.angleDeg}
              itemIndex={slot.itemIndex}
              slotCount={slotCount}
              isFocused={view === 'arc' && slot.slotIndex === activeSlot}
              angleMV={angleMV}
              morphMV={morphMV}
              stageWidth={stageWidth}
              apexY={apexY}
              cyRing={cyRing}
              rRing={rRing}
              rArc={rArc}
              scaleRing={scaleRing}
              cardBaseW={cardBaseW}
              cardBaseH={cardBaseH}
              cornerRadiusPx={cornerRadiusPx}
              tilt={tilt}
              fallbackSrc={fallbacks?.[slot.item.type] || fallbacks?.milestone}
              onCardClick={handleCardClick}
            />
          ))}
        </div>

        {/* Bottom Inline Overlay Bar inside Stage (minimal caption in Arc + clean Ring/Arc toggle) */}
        <div className="mor-stage-footer">
          {view === 'arc' && activeItem && (
            <div className="mor-arc-caption">
              <p className="mor-arc-title">{activeItem.title}</p>
              <p className="mor-arc-sub">
                <span>{activeItem.date}</span>
                {activeItem.location && <span> &middot; {activeItem.location}</span>}
              </p>
            </div>
          )}

          <div className="mor-controls">
            {view === 'arc' && (
              <m.button
                type="button"
                whileTap={PRESS_TAP}
                className="mor-ctrl-btn"
                onClick={() => handleStep(-1)}
                aria-label="Previous moment"
              >
                <ChevronLeft size={15} aria-hidden="true" />
              </m.button>
            )}

            <m.button
              type="button"
              whileTap={PRESS_TAP}
              className="mor-view-pill"
              onClick={() => switchView(view === 'ring' ? 'arc' : 'ring')}
              aria-label={view === 'ring' ? 'Switch to arc view' : 'Back to orbit ring'}
            >
              {view === 'ring' ? (
                <>
                  <Disc size={13} aria-hidden="true" />
                  <span>Arc</span>
                </>
              ) : (
                <>
                  <Orbit size={13} aria-hidden="true" />
                  <span>Ring</span>
                </>
              )}
            </m.button>

            {view === 'arc' && (
              <m.button
                type="button"
                whileTap={PRESS_TAP}
                className="mor-ctrl-btn"
                onClick={() => handleStep(1)}
                aria-label="Next moment"
              >
                <ChevronRight size={15} aria-hidden="true" />
              </m.button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrbitReel;
