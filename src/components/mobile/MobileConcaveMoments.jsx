import React, { useEffect, useRef, useState } from 'react';
import { m, animate, useMotionValue, useTransform } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  MapPin,
  Sparkles,
  Quote,
} from 'lucide-react';
import { PRESS_TAP } from '../../styles/motion';
import './MobileConcaveMoments.css';

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
const modIndex = (i, n) => (n > 0 ? ((i % n) + n) % n : 0);
const wrapDiff = (diff, total) => {
  const half = total / 2;
  return ((((diff + half) % total) + total) % total) - half;
};

/**
 * Single 3D concave gallery panel + mirrored floor reflection.
 * Animated via compositor-only transform + opacity driven by Framer Motion MotionValues.
 */
function ConcavePanel({
  item,
  index,
  total,
  activeIndex,
  loop,
  progress,
  radius,
  stepDeg,
  stepRad,
  panelWidth,
  panelHeight,
  cornerRadius,
  reflection,
  dim,
  fallbackSrc,
  gap,
  onPanelClick,
}) {
  const isActive = index === activeIndex;
  const signedDist = loop ? wrapDiff(index - activeIndex, total) : index - activeIndex;
  const nearDistance = Math.abs(signedDist);
  const img = item._resolvedImg;

  const getRel = (p) => (loop ? wrapDiff(index - p, total) : index - p);
  const maxShow = loop ? Math.min(3.5, total / 2 - 0.15) : 3.5;

  const x = useTransform(progress, (p) => {
    const d = clamp(getRel(p), -maxShow, maxShow);
    if (stepRad < 0.001) return d * (panelWidth + gap);
    return radius * Math.sin(d * stepRad);
  });

  const z = useTransform(progress, (p) => {
    const d = clamp(getRel(p), -maxShow, maxShow);
    if (stepRad < 0.001) return 0;
    return radius * (1 - Math.cos(d * stepRad));
  });

  const rotateY = useTransform(progress, (p) => {
    const d = clamp(getRel(p), -maxShow, maxShow);
    return -d * stepDeg;
  });

  const opacity = useTransform(progress, (p) => {
    const ad = Math.abs(getRel(p));
    if (ad > maxShow - 0.35) return 0;
    const edgeFade = Math.max(0.28, 1 - Math.max(0, ad - 1.3) * 0.36);
    const dimFade = 1 - Math.min(0.45, ad * dim * 0.9);
    return Math.min(edgeFade, dimFade);
  });

  const veilOpacity = useTransform(progress, (p) => {
    const ad = Math.abs(getRel(p));
    return Math.min(0.68, ad * dim * 1.45);
  });

  const [imgSrc, setImgSrc] = useState(img || null);
  useEffect(() => {
    setImgSrc(img || null);
  }, [img]);

  if (nearDistance > 4 && total > 8) return null;

  const renderPanelContent = (isReflection = false) =>
    imgSrc ? (
      <div className="mcm-card-media">
        <img
          src={imgSrc}
          alt={isReflection ? '' : item.title}
          className="mcm-card-img"
          loading={!isReflection && nearDistance <= 2 ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onError={() => {
            if (!isReflection && fallbackSrc && imgSrc !== fallbackSrc) {
              setImgSrc(fallbackSrc);
            }
          }}
        />
        <div className="mcm-card-scrim" aria-hidden="true" />
        {!isReflection && (
          <>
            <span className="mcm-card-date tnum">{item.date}</span>
            {item.type === 'milestone' && (
              <span className="mcm-card-pill" aria-hidden="true">
                <Sparkles size={10} />
              </span>
            )}
            <div className="mcm-card-foot">
              <span className="mcm-card-title">{item.title}</span>
            </div>
          </>
        )}
      </div>
    ) : (
      <div className="mcm-quote-panel">
        {!isReflection && (
          <div className="mcm-quote-top">
            <span className="mcm-quote-date tnum">{item.date}</span>
            <Quote size={12} className="mcm-quote-glyph" aria-hidden="true" />
          </div>
        )}
        <p className="mcm-quote-text">&ldquo;{item.description}&rdquo;</p>
        {!isReflection && <span className="mcm-quote-author">{item.title}</span>}
      </div>
    );

  return (
    <m.button
      type="button"
      data-index={index}
      className={`mcm-panel${isActive ? ' is-active' : ''}${imgSrc ? '' : ' is-quote'}`}
      style={{
        '--mcm-w': `${panelWidth}px`,
        '--mcm-h': `${panelHeight}px`,
        '--mcm-radius': `${cornerRadius}px`,
        '--mcm-reflection': reflection,
        x,
        z,
        rotateY,
        opacity,
        zIndex: 10 - Math.min(9, Math.round(nearDistance)),
        pointerEvents: nearDistance > 2.4 ? 'none' : 'auto',
      }}
      onClick={() => onPanelClick(index, item)}
      aria-label={`${item.title}, ${item.date}. ${isActive ? 'Open full moment story' : 'Focus moment'}`}
      aria-current={isActive ? 'true' : undefined}
    >
      <div className="mcm-card-frame">
        {renderPanelContent(false)}
        <m.div
          className="mcm-card-veil"
          style={{ opacity: veilOpacity }}
          aria-hidden="true"
        />
      </div>

      {reflection > 0 && (
        <div className="mcm-reflection" aria-hidden="true">
          <div className="mcm-reflection-inner">{renderPanelContent(true)}</div>
        </div>
      )}
    </m.button>
  );
}

/**
 * ConcaveCarousel / MobileConcaveMoments — React Bits Pro Concave Carousel configuration parity:
 * Supports exact aspect, size, curvature, distance, gap, radius, reflection, dim, speed (continuous
 * rAF auto-drift), and inertia props alongside Framer Motion drag/tap/lightbox controls.
 */
export function ConcaveCarousel({
  items,
  activeIndex,
  onChangeIndex,
  onOpenLightbox,
  reactions,
  reactionDefs,
  onReact,
  fallbacks,
  embedMode = false,
  paused = false,
  aspect = 1.15,
  size = 0.46,
  curvature = 0.72,
  distance = 4.0,
  tilt = 0,
  gap = 16,
  radius = 14,
  reflection = 0.06,
  dim = 0.35,
  autoplay = 'drift',
  speed = 0.16,
  interval = 4.0,
  inertia = 0.5,
  snap = true,
  pauseOnHover = true,
  draggable = true,
  wheel = true,
  captions = true,
  controls = true,
}) {
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const pointerRef = useRef(null);
  const animCtrlRef = useRef(null);
  const lastSwipeAtRef = useRef(0);
  const pauseUntilRef = useRef(0);
  const hoverPausedRef = useRef(false);
  const virtualIndexRef = useRef(activeIndex);
  const pingDirRef = useRef(1);
  const inViewRef = useRef(true);

  // Latest-value refs so continuous rAF drift loop never restarts on index tick
  const safeIndexRef = useRef(0);
  const itemsLengthRef = useRef(items.length);
  const loopRef = useRef(items.length >= 4);
  const pausedRef = useRef(paused);
  const speedRef = useRef(speed);
  const autoplayRef = useRef(autoplay);
  const pauseOnHoverRef = useRef(pauseOnHover);
  const onChangeIndexRef = useRef(onChangeIndex);

  const [stageWidth, setStageWidth] = useState(360);
  const loop = items.length >= 4;
  const safeIndex = items.length > 0 ? clamp(activeIndex, 0, items.length - 1) : 0;
  const progress = useMotionValue(safeIndex);

  safeIndexRef.current = safeIndex;
  itemsLengthRef.current = items.length;
  loopRef.current = loop;
  pausedRef.current = paused;
  speedRef.current = speed;
  autoplayRef.current = autoplay;
  pauseOnHoverRef.current = pauseOnHover;
  onChangeIndexRef.current = onChangeIndex;

  // Measure container width dynamically for responsive 320px .. 900px geometry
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

  // Track viewport visibility so off-screen hero views burn zero rAF frames
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry ? entry.isIntersecting : true;
      },
      { rootMargin: '140px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Reset baseline cleanly when filter/search list length changes
  useEffect(() => {
    animCtrlRef.current?.stop();
    virtualIndexRef.current = safeIndex;
    pingDirRef.current = 1;
    progress.jump(safeIndex);
  }, [items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Smooth spring helper when user explicitly picks an index (side card tap / arrow / dot)
  const springToVirtual = (targetVirtual) => {
    animCtrlRef.current?.stop();
    virtualIndexRef.current = targetVirtual;
    animCtrlRef.current = animate(progress, targetVirtual, {
      type: 'spring',
      stiffness: 290,
      damping: 31,
      mass: 0.85,
      onComplete: () => {
        animCtrlRef.current = null;
      },
    });
  };

  // Continuous automatic carousel rotation (`autoplay="drift"` + `speed`) or stepped (`autoplay="step"`)
  useEffect(() => {
    if (items.length <= 1 || autoplay === 'off') return undefined;

    if (autoplay === 'step') {
      const stepMs = Math.max(800, Number(interval) * 1000 || 4000);
      const timer = setInterval(() => {
        const total = itemsLengthRef.current;
        if (
          total <= 1 ||
          pausedRef.current ||
          !inViewRef.current ||
          (pauseOnHoverRef.current && hoverPausedRef.current) ||
          performance.now() < pauseUntilRef.current
        ) {
          return;
        }
        const cur = Math.round(progress.get());
        const nextVirt = loopRef.current ? cur + 1 : clamp(cur + 1, 0, total - 1);
        springToVirtual(nextVirt);
        onChangeIndexRef.current(loopRef.current ? modIndex(nextVirt, total) : nextVirt);
      }, stepMs);
      return () => clearInterval(timer);
    }

    if (Math.abs(speed) < 0.0005) return undefined;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.06, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      const total = itemsLengthRef.current;
      const isDragging = pointerRef.current?.lock === 'x';
      const isAnimating = Boolean(animCtrlRef.current);
      const inGracePause = now < pauseUntilRef.current;
      const hoverBlocked = pauseOnHoverRef.current && hoverPausedRef.current;
      const hidden = typeof document !== 'undefined' && document.hidden;

      if (
        total > 1 &&
        !isDragging &&
        !isAnimating &&
        !inGracePause &&
        !hoverBlocked &&
        !pausedRef.current &&
        inViewRef.current &&
        !hidden
      ) {
        const curSpeed = speedRef.current;
        if (loopRef.current) {
          const nextP = progress.get() + dt * curSpeed;
          progress.set(nextP);
          virtualIndexRef.current = nextP;
          const nearest = modIndex(Math.round(nextP), total);
          if (nearest !== safeIndexRef.current) {
            onChangeIndexRef.current(nearest);
          }
        } else {
          // Ping-pong cleanly for 2-3 item filtered lists
          let nextP = progress.get() + dt * Math.abs(curSpeed) * pingDirRef.current;
          if (nextP >= total - 1) {
            nextP = total - 1;
            pingDirRef.current = -1;
          } else if (nextP <= 0) {
            nextP = 0;
            pingDirRef.current = 1;
          }
          progress.set(nextP);
          virtualIndexRef.current = nextP;
          const nearest = clamp(Math.round(nextP), 0, total - 1);
          if (nearest !== safeIndexRef.current) {
            onChangeIndexRef.current(nearest);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [items.length, autoplay, speed, interval, progress]);

  const activeItem = items[safeIndex] || null;

  // Compute exact concave cylindrical geometry from user configuration
  const stageHeight = Math.round(clamp(stageWidth * 0.9, 260, 384));
  const panelHeight = Math.round(stageHeight * size);
  const panelWidth = Math.round(panelHeight * aspect);
  const normCurvature = clamp(curvature, 0, 1);
  const stepDeg = normCurvature * 28;
  const stepRad = (stepDeg * Math.PI) / 180;
  const drumRadius =
    stepRad > 0.001
      ? (panelWidth + gap) / (2 * Math.tan(stepRad / 2))
      : 10000;
  const stagePerspective = Math.round(panelHeight * distance);
  const dragUnitPx = Math.max(105, panelWidth * 0.92);

  const handlePointerDown = (e) => {
    if (!draggable) return;
    if (e.button !== undefined && e.button !== 0) return;
    pointerRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      startProgress: progress.get(),
      lock: null,
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    const p = pointerRef.current;
    if (!draggable || !p || e.pointerId !== p.id) return;
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;

    if (!p.lock) {
      if (Math.hypot(dx, dy) < 7) return;
      p.lock = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
    }

    if (p.lock !== 'x') return;
    p.moved = true;
    animCtrlRef.current?.stop();
    animCtrlRef.current = null;
    progress.stop();

    const raw = p.startProgress - dx / dragUnitPx;
    if (loop) {
      progress.set(raw);
      return;
    }
    const maxIdx = Math.max(0, items.length - 1);
    let next = raw;
    if (raw < 0) next = raw * 0.3;
    else if (raw > maxIdx) next = maxIdx + (raw - maxIdx) * 0.3;
    progress.set(next);
  };

  const finishPointer = (e) => {
    const p = pointerRef.current;
    if (!p || e.pointerId !== p.id) return;
    pointerRef.current = null;

    if (p.lock !== 'x' || !p.moved) return;
    lastSwipeAtRef.current = Date.now();
    pauseUntilRef.current = performance.now() + 1400;

    const dx = e.clientX - p.startX;
    const dt = Math.max(16, performance.now() - p.startTime);
    const vx = dx / dt;
    // Scale drag fling carry cleanly using `inertia` parameter
    const inertiaHorizonMs = 70 + clamp(inertia, 0, 1) * 420;
    const projected = p.startProgress - (dx + vx * inertiaHorizonMs) / dragUnitPx;
    const maxIdx = Math.max(0, items.length - 1);
    const snapped = snap ? Math.round(projected) : projected;
    const targetVirtual = loop ? snapped : clamp(snapped, 0, maxIdx);
    const nextIdx = loop ? modIndex(Math.round(targetVirtual), items.length) : clamp(Math.round(targetVirtual), 0, maxIdx);

    springToVirtual(targetVirtual);
    if (nextIdx !== safeIndex) {
      onChangeIndex(nextIdx);
    }
  };

  const handleWheel = (e) => {
    if (!wheel || items.length <= 1) return;
    // Preserve native vertical page scrolling; only handle deliberate horizontal trackpad gestures
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 3) return;
    pauseUntilRef.current = performance.now() + 900;
    const raw = progress.get() + e.deltaX / dragUnitPx;
    const maxIdx = Math.max(0, items.length - 1);
    const next = loop ? raw : clamp(raw, 0, maxIdx);
    animCtrlRef.current?.stop();
    animCtrlRef.current = null;
    progress.set(next);
    virtualIndexRef.current = next;
    const nearest = loop ? modIndex(Math.round(next), items.length) : clamp(Math.round(next), 0, maxIdx);
    if (nearest !== safeIndex) {
      onChangeIndex(nearest);
    }
  };

  const jumpToIndex = (idx) => {
    if (items.length === 0) return;
    pauseUntilRef.current = performance.now() + 1600;
    if (loop) {
      const curVirt = progress.get();
      const delta = wrapDiff(idx - modIndex(Math.round(curVirt), items.length), items.length);
      springToVirtual(Math.round(curVirt) + delta);
    } else {
      springToVirtual(clamp(idx, 0, items.length - 1));
    }
    onChangeIndex(idx);
  };

  const handleStep = (delta) => {
    if (items.length <= 1) return;
    pauseUntilRef.current = performance.now() + 1600;
    if (loop) {
      const base = Math.round(progress.get());
      const targetVirtual = base + delta;
      springToVirtual(targetVirtual);
      onChangeIndex(modIndex(targetVirtual, items.length));
    } else {
      const target = clamp(safeIndex + delta, 0, items.length - 1);
      springToVirtual(target);
      onChangeIndex(target);
    }
  };

  const handlePanelClick = (idx, item) => {
    if (Date.now() - lastSwipeAtRef.current < 180) return;
    if (idx !== safeIndex) {
      if (loop) {
        const delta = wrapDiff(idx - safeIndex, items.length);
        handleStep(delta);
      } else {
        jumpToIndex(idx);
      }
    } else if (item?.id) {
      onOpenLightbox(item.id);
    }
  };

  if (!activeItem) return null;

  const itemReacts =
    reactions[activeItem.id] ||
    activeItem.baseReactions || { love: 20, fire: 15, rocket: 10, clap: 25 };
  const primaryReaction = (reactionDefs && reactionDefs[0]) || {
    key: 'love',
    glyph: '❤️',
    label: 'Love',
  };
  const totalReacts = Object.values(itemReacts).reduce((acc, n) => acc + (Number(n) || 0), 0);

  return (
    <div
      ref={wrapRef}
      className={`mcm-wrap${embedMode ? ' mcm-wrap--embed' : ''}`}
      data-active-index={safeIndex}
      role="region"
      aria-roledescription="carousel"
      aria-label="Life in moments concave gallery"
    >
      {/* 1. Curved 3D Concave Wall Stage */}
      <div
        ref={stageRef}
        className="mcm-stage"
        style={{
          '--mcm-stage-h': `${stageHeight}px`,
          '--mcm-perspective': `${stagePerspective}px`,
          '--mcm-tilt': `${tilt}deg`,
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') hoverPausedRef.current = true;
        }}
        onPointerLeave={() => {
          hoverPausedRef.current = false;
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onWheel={handleWheel}
      >
        <div className="mcm-stage-aura" aria-hidden="true" />
        <div className="mcm-viewport">
          <div className="mcm-ring">
            {items.map((item, idx) => (
              <ConcavePanel
                key={item.id || idx}
                item={item}
                index={idx}
                total={items.length}
                activeIndex={safeIndex}
                loop={loop}
                progress={progress}
                radius={drumRadius}
                stepDeg={stepDeg}
                stepRad={stepRad}
                panelWidth={panelWidth}
                panelHeight={panelHeight}
                cornerRadius={radius}
                reflection={reflection}
                dim={dim}
                gap={gap}
                fallbackSrc={fallbacks?.[item.type] || fallbacks?.milestone}
                onPanelClick={handlePanelClick}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 2. Navigation Bar: Prev / Scrubber Dots / Next */}
      {controls && (
      <div className="mcm-nav-row">
        <m.button
          type="button"
          whileTap={PRESS_TAP}
          className="mcm-nav-btn"
          onClick={() => handleStep(-1)}
          disabled={!loop && safeIndex === 0}
          aria-label="Previous moment"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </m.button>

        <div className="mcm-dots" role="tablist" aria-label="Select moment slide">
          {items.map((item, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={item.id || idx}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Moment ${idx + 1}: ${item.title}`}
                className={`mcm-dot${active ? ' is-active' : ''}`}
                onClick={() => jumpToIndex(idx)}
              />
            );
          })}
        </div>

        <m.button
          type="button"
          whileTap={PRESS_TAP}
          className="mcm-nav-btn"
          onClick={() => handleStep(1)}
          disabled={!loop && safeIndex >= items.length - 1}
          aria-label="Next moment"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </m.button>
      </div>
      )}

      {/* 3. Active Moment Editorial Spotlight Sheet */}
      {captions && (
      <div className="mcm-spotlight">
        <div className="mcm-spot-top">
          <span className="mcm-spot-vibe">
            {activeItem.vibe || activeItem.type || 'moment'}
          </span>
          <span className="mcm-spot-counter tnum">
            {String(safeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
        </div>

        <h3 className="mcm-spot-title">{activeItem.title}</h3>

        {activeItem.location && (
          <div className="mcm-spot-loc">
            <MapPin size={12} aria-hidden="true" />
            <span>{activeItem.location}</span>
          </div>
        )}

        {activeItem.description && (
          <p className="mcm-spot-desc">{activeItem.description}</p>
        )}

        <div className="mcm-spot-actions">
          <m.button
            type="button"
            whileTap={PRESS_TAP}
            className="mcm-react-btn"
            onClick={(e) => onReact(e, activeItem.id, primaryReaction.key, primaryReaction.glyph)}
            aria-label={`React to ${activeItem.title} with ${primaryReaction.label}`}
          >
            <span aria-hidden="true">{primaryReaction.glyph}</span>
            <span className="tnum">{totalReacts}</span>
          </m.button>

          <m.button
            type="button"
            whileTap={PRESS_TAP}
            className="mcm-open-btn"
            onClick={() => onOpenLightbox(activeItem.id)}
          >
            <span>Open story</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </m.button>
        </div>
      </div>
      )}
    </div>
  );
}

export default ConcaveCarousel;
