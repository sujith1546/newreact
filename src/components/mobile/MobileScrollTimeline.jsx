import React, { useEffect, useRef, useState } from 'react';
import { m, useScroll } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import {
  PRESS_TAP,
  VARIANTS,
  VIEWPORT_ONCE,
  useReducedMotion,
} from '../../styles/motion';
import { useDeviceTier } from '../../hooks/useDeviceTier';
import './MobileScrollTimeline.css';

function ScrollDrawnRail({ containerRef, targetRef }) {
  const [scrollElRef, setScrollElRef] = useState(null);
  const [useWindowScroll, setUseWindowScroll] = useState(false);

  useEffect(() => {
    const isMobileView = document.documentElement?.dataset?.view === 'mobile' || window.innerWidth <= 900;
    if (isMobileView) {
      setUseWindowScroll(true);
      setScrollElRef(null);
      return;
    }
    const main = document.querySelector('.main-content');
    if (main) {
      setUseWindowScroll(false);
      setScrollElRef({ current: main });
    }
  }, []);

  if ((!useWindowScroll && !scrollElRef?.current) || !targetRef?.current) {
    return (
      <svg className="mst-rail-svg" viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M 6 0 L 6 100"
          fill="none"
          stroke="var(--accent-primary, #2563eb)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <ScrollRailPath
      containerRef={containerRef}
      targetRef={targetRef}
      scrollElRef={useWindowScroll ? undefined : scrollElRef}
    />
  );
}

function ScrollRailPath({ targetRef, scrollElRef }) {
  const { scrollYProgress } = useScroll(
    scrollElRef
      ? { target: targetRef, container: scrollElRef, offset: ['start 80%', 'end 35%'] }
      : { target: targetRef, offset: ['start 80%', 'end 35%'] }
  );

  return (
    <svg className="mst-rail-svg" viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true">
      <m.path
        d="M 6 0 L 6 100"
        fill="none"
        stroke="url(#mst-rail-grad)"
        strokeWidth="2.4"
        strokeLinecap="round"
        style={{ pathLength: scrollYProgress }}
      />
      <defs>
        <linearGradient id="mst-rail-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent-primary, #2563eb)" />
          <stop offset="100%" stopColor="var(--accent-secondary, #059669)" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Reusable mobile scroll-drawn vertical timeline shared by Experience and Education.
 * - Vertical SVG path draws via Framer useScroll + pathLength
 * - Nodes illuminate cleanly as they reach the center viewport band
 * - Cards enter once with staggered fadeUp; tapping opens existing bottom sheet
 */
export default function MobileScrollTimeline({ items = [], onSelect, renderBadgeIcon }) {
  const rootRef = useRef(null);
  const nodeRefs = useRef(new Map());
  const reduced = useReducedMotion();
  const tier = useDeviceTier();
  const [litIds, setLitIds] = useState(() => (items[0]?.id ? new Set([items[0].id]) : new Set()));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (reduced || typeof IntersectionObserver === 'undefined') {
      setLitIds(new Set(items.map((it) => it.id)));
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute('data-mst-id');
          if (!id || !entry.isIntersecting) return;
          setLitIds((prev) => {
            if (prev.has(id)) return prev;
            const next = new Set(prev);
            next.add(id);
            return next;
          });
        });
      },
      {
        root: null,
        rootMargin: '-32% 0px -36% 0px',
        threshold: 0.1,
      }
    );

    nodeRefs.current.forEach((node) => {
      if (node) io.observe(node);
    });

    return () => io.disconnect();
  }, [items, reduced]);

  const drawRail = mounted && !reduced && tier !== 'low';

  return (
    <m.div
      ref={rootRef}
      className="mst-root"
      variants={reduced ? undefined : VARIANTS.stagger}
      initial={reduced ? false : 'hidden'}
      whileInView={reduced ? undefined : 'visible'}
      viewport={VIEWPORT_ONCE}
    >
      <div className="mst-rail-track" aria-hidden="true" />
      {drawRail && <ScrollDrawnRail containerRef={rootRef} targetRef={rootRef} />}

      {items.map((item, idx) => {
        const isLit = reduced || litIds.has(item.id);
        const accent = item.accent || 'var(--accent-primary, #2563eb)';

        return (
          <m.div
            key={item.id || idx}
            data-mst-id={item.id || idx}
            ref={(el) => {
              if (el) nodeRefs.current.set(String(item.id || idx), el);
              else nodeRefs.current.delete(String(item.id || idx));
            }}
            className="mst-item"
            style={{ '--mst-accent': accent }}
            custom={idx}
            variants={reduced ? undefined : VARIANTS.fadeUp}
          >
            <div className={`mst-node${isLit ? ' is-lit' : ''}`} aria-hidden="true">
              <span className="mst-node-ring" />
            </div>

            <m.button
              type="button"
              className="mst-card"
              whileTap={reduced ? undefined : PRESS_TAP}
              onClick={() => onSelect?.(item)}
              aria-label={`${item.title}, ${item.subtitle}. Open details`}
            >
              <div className="mst-card-top">
                <span className="mst-badge">
                  {renderBadgeIcon ? renderBadgeIcon(item) : null}
                  <span>{item.badge}</span>
                </span>
                {item.period && <span className="mst-period tnum">{item.period}</span>}
              </div>

              <div>
                <h3 className="mst-title">{item.title}</h3>
                {item.subtitle && <p className="mst-sub">{item.subtitle}</p>}
              </div>

              {item.summary && <p className="mst-summary">{item.summary}</p>}

              {Array.isArray(item.chips) && item.chips.length > 0 && (
                <div className="mst-chips">
                  {item.chips.slice(0, 3).map((chip) => (
                    <span key={chip} className="mst-chip">
                      {chip}
                    </span>
                  ))}
                  {item.chips.length > 3 && (
                    <span className="mst-chip">+{item.chips.length - 3}</span>
                  )}
                </div>
              )}

              <div className="mst-foot">
                <span>{item.actionLabel || 'View details'}</span>
                <ChevronRight size={14} aria-hidden="true" />
              </div>
            </m.button>
          </m.div>
        );
      })}
    </m.div>
  );
}
