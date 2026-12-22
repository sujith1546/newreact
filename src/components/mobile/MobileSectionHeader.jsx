import React, { useEffect, useRef, useState } from 'react';
import { m, useScroll, useTransform } from 'framer-motion';
import { SPRINGS, VIEWPORT_ONCE, useReducedMotion } from '../../styles/motion';
import { useDeviceTier } from '../../hooks/useDeviceTier';

function ParallaxNumeral({ numeral, targetRef, scrollContainerRef }) {
  const { scrollYProgress } = useScroll(
    scrollContainerRef
      ? { target: targetRef, container: scrollContainerRef, offset: ['start end', 'end start'] }
      : { target: targetRef, offset: ['start end', 'end start'] }
  );
  const y = useTransform(scrollYProgress, [0, 1], [-10, 10]);

  return (
    <m.span
      aria-hidden="true"
      className="mcf-sec-numeral tnum"
      style={{ y }}
    >
      {numeral}
    </m.span>
  );
}

/**
 * Sticky mini-bar positioned as a direct child of <section className="mcf-section">
 * so position: sticky tracks the entire scroll height of the section.
 */
export function MobileStickySectionPill({ numeral, kicker }) {
  return (
    <div className="mcf-sticky-bar" aria-hidden="true">
      <span className="mcf-sticky-pill">
        <span className="mcf-sticky-num tnum">{numeral}</span>
        <span className="mcf-sticky-dot" />
        <span className="mcf-sticky-label">{kicker}</span>
      </span>
    </div>
  );
}

/**
 * Editorial section header with outlined parallax numeral (<= 12px travel),
 * interactive chapter anchor links, and subtle chapter ratio indicator.
 */
export default function MobileSectionHeader({
  sectionId,
  numeral,
  totalChapters,
  title,
  subtitle,
  headingId,
  scrollContainerRef,
  onAnchorClick,
}) {
  const headRef = useRef(null);
  const reduced = useReducedMotion();
  const tier = useDeviceTier();
  const [containerReady, setContainerReady] = useState(() => !scrollContainerRef || Boolean(scrollContainerRef?.current));

  useEffect(() => {
    if (!scrollContainerRef || scrollContainerRef?.current) {
      setContainerReady(true);
    }
  }, [scrollContainerRef]);

  const enableParallax = containerReady && !reduced && tier !== 'low';
  const totalLabel = totalChapters ? String(totalChapters).padStart(2, '0') : null;

  const handleAnchor = (e) => {
    if (!sectionId || !onAnchorClick) return;
    e.preventDefault();
    onAnchorClick(sectionId);
  };

  return (
    <header ref={headRef} className="mcf-sec-head">
      <div className="mcf-sec-title-row">
        <a
          href={sectionId ? `#${sectionId}` : undefined}
          onClick={handleAnchor}
          className="mcf-sec-numeral-link"
          aria-label={title ? `Jump to ${numeral} ${title}` : `Jump to section ${numeral}`}
        >
          {enableParallax ? (
            <ParallaxNumeral
              numeral={numeral}
              targetRef={headRef}
              scrollContainerRef={scrollContainerRef}
            />
          ) : (
            <span aria-hidden="true" className="mcf-sec-numeral tnum">
              {numeral}
            </span>
          )}
        </a>

        <m.div
          className="mcf-sec-copy"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={reduced ? { duration: 0.01 } : SPRINGS.smooth}
        >
          <div className="mcf-sec-heading-bar">
            <h2 id={headingId} tabIndex={-1} className="section-display-title mcf-sec-title">
              {title}
            </h2>
            {totalLabel && (
              <a
                href={sectionId ? `#${sectionId}` : undefined}
                onClick={handleAnchor}
                className="mcf-sec-chapter-cue tnum"
                aria-hidden="true"
                tabIndex={-1}
              >
                {numeral} / {totalLabel}
              </a>
            )}
          </div>
          {subtitle && <p className="mcf-sec-subtitle">{subtitle}</p>}
        </m.div>
      </div>
    </header>
  );
}
