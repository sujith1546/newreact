import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  m,
  useAnimationFrame,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';
import { useReducedMotion } from '../../styles/motion';
import useDeviceTier from '../../hooks/useDeviceTier';
import './ScrollVelocity.css';

export function wrap(min, max, v) {
  const rangeSize = max - min;
  if (rangeSize <= 0) return min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
}

const ScrollVelocityContext = createContext(null);

function resolveScrollContainer(containerRef) {
  if (containerRef?.current) return containerRef.current;
  if (typeof document !== 'undefined' && document.documentElement?.dataset?.view === 'mobile') {
    return null; // Mobile uses native window scrolling so Safari/Chrome toolbars collapse
  }
  if (typeof document !== 'undefined') {
    return document.querySelector('.main-content');
  }
  return null;
}

function useContainerScrollVelocityFactor(containerRef, maxBoost = 2.6) {
  const scrollY = useMotionValue(0);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const el = resolveScrollContainer(containerRef);
    const target = el || window;
    const readY = () => (el ? el.scrollTop : window.scrollY);

    scrollY.jump(readY());
    const onScroll = () => scrollY.set(readY());

    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, [containerRef, scrollY]);

  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 400,
  });

  return useTransform(smoothVelocity, (v) => {
    const sign = v < 0 ? -1 : 1;
    const magnitude = Math.min(maxBoost, (Math.abs(v) / 900) * maxBoost);
    return sign * magnitude;
  });
}

/**
 * Provides shared smooth scroll velocity MotionValue to nested ScrollVelocityRow strips.
 * Automatically binds to `.main-content` (mobile feed scroll root) with window fallback.
 */
export function ScrollVelocityContainer({
  children,
  scrollContainerRef = null,
  maxBoost = 2.6,
  className = '',
  ...props
}) {
  const velocityFactor = useContainerScrollVelocityFactor(scrollContainerRef, maxBoost);

  return (
    <ScrollVelocityContext.Provider value={{ velocityFactor, maxBoost }}>
      <div className={`sv-container${className ? ` ${className}` : ''}`} {...props}>
        {children}
      </div>
    </ScrollVelocityContext.Provider>
  );
}

function ScrollVelocityRowImpl({
  children,
  baseVelocity = 5,
  direction = 1,
  scrollReactivity = true,
  paused = false,
  className = '',
  trackClassName = '',
  groupClassName = '',
  velocityFactor,
  maxBoost = 2.6,
  ...props
}) {
  const reducedMotion = useReducedMotion();
  const tier = useDeviceTier();
  const containerRef = useRef(null);
  const blockRef = useRef(null);
  const [numCopies, setNumCopies] = useState(3);

  const baseX = useMotionValue(0);
  const baseDirectionRef = useRef(direction >= 0 ? 1 : -1);
  const currentDirectionRef = useRef(direction >= 0 ? 1 : -1);
  const unitWidth = useMotionValue(0);

  const isInViewRef = useRef(true);
  const isPageVisibleRef = useRef(true);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    baseDirectionRef.current = direction >= 0 ? 1 : -1;
    currentDirectionRef.current = baseDirectionRef.current;
  }, [direction]);

  useEffect(() => {
    const container = containerRef.current;
    const block = blockRef.current;
    if (!container || !block) return undefined;

    const handleVisibility = () => {
      isPageVisibleRef.current = document.visibilityState === 'visible';
    };

    const updateSizes = () => {
      const cw = container.getBoundingClientRect().width || container.offsetWidth || 0;
      const bw = block.getBoundingClientRect().width || block.scrollWidth || 0;
      unitWidth.set(bw);
      const nextCopies = bw > 0 ? Math.max(3, Math.ceil(cw / bw) + 2) : 3;
      setNumCopies((prev) => (prev === nextCopies ? prev : nextCopies));
    };

    updateSizes();

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateSizes);
      ro.observe(container);
      ro.observe(block);
    }

    let io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      const scrollRoot = resolveScrollContainer(null);
      io = new IntersectionObserver(
        ([entry]) => {
          if (entry) isInViewRef.current = entry.isIntersecting;
        },
        { root: scrollRoot || null, threshold: 0.01 }
      );
      io.observe(container);
    }

    document.addEventListener('visibilitychange', handleVisibility, { passive: true });
    handleVisibility();

    return () => {
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [unitWidth]);

  const x = useTransform([baseX, unitWidth], ([v, bw]) => {
    const width = Number(bw) || 0;
    if (width <= 0) return 0;
    const offset = Number(v) || 0;
    return -wrap(0, width, offset);
  });

  useAnimationFrame((_, delta) => {
    if (
      reducedMotion ||
      tier === 'low' ||
      pausedRef.current ||
      !isInViewRef.current ||
      !isPageVisibleRef.current
    ) {
      return;
    }

    const dt = Math.min(0.05, Math.max(0, delta / 1000));
    const vf = scrollReactivity ? velocityFactor.get() : 0;
    const absVf = Math.min(maxBoost, Math.abs(vf));
    const speedMultiplier = 1 + absVf;

    // React to scroll bursts transiently, then restore each row's intended drift direction
    if (absVf > 0.14) {
      const scrollDirection = vf >= 0 ? 1 : -1;
      currentDirectionRef.current = baseDirectionRef.current * scrollDirection;
    } else {
      currentDirectionRef.current = baseDirectionRef.current;
    }

    const bw = unitWidth.get() || 0;
    if (bw <= 0) return;

    const pixelsPerSecond = (bw * baseVelocity) / 100;
    const moveBy = currentDirectionRef.current * pixelsPerSecond * speedMultiplier * dt;
    baseX.set(baseX.get() + moveBy);
  });

  const renderGroup = (isClone) =>
    typeof children === 'function' ? children(isClone) : children;

  return (
    <div
      ref={containerRef}
      className={`sv-viewport${className ? ` ${className}` : ''}`}
      {...props}
    >
      <m.div
        className={`sv-track${trackClassName ? ` ${trackClassName}` : ''}`}
        style={{ x }}
      >
        {Array.from({ length: numCopies }).map((_, i) => (
          <div
            key={i}
            ref={i === 0 ? blockRef : null}
            aria-hidden={i !== 0 || undefined}
            className={`sv-group${groupClassName ? ` ${groupClassName}` : ''}`}
          >
            {renderGroup(i !== 0)}
          </div>
        ))}
      </m.div>
    </div>
  );
}

function ScrollVelocityRowLocal(props) {
  const velocityFactor = useContainerScrollVelocityFactor(
    props.scrollContainerRef,
    props.maxBoost ?? 2.6
  );
  return (
    <ScrollVelocityRowImpl
      {...props}
      velocityFactor={velocityFactor}
      maxBoost={props.maxBoost ?? 2.6}
    />
  );
}

export function ScrollVelocityRow(props) {
  const ctx = useContext(ScrollVelocityContext);
  if (ctx) {
    return (
      <ScrollVelocityRowImpl
        {...props}
        velocityFactor={ctx.velocityFactor}
        maxBoost={props.maxBoost ?? ctx.maxBoost}
      />
    );
  }
  return <ScrollVelocityRowLocal {...props} />;
}
