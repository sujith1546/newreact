import React, { useEffect, useRef, useState } from 'react';
import { m, useScroll, useTransform } from 'framer-motion';
import { SPRINGS, VIEWPORT_ONCE, useReducedMotion } from '../../styles/motion';
import { useDeviceTier } from '../../hooks/useDeviceTier';

function ParallaxNumeral({ numeral, targetRef, scrollContainerRef }) {
  const { scrollYProgress } = useScroll({
    target: targetRef,
    container: scrollContainerRef,
    offset: ['start end', 'end start'],
  });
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
 * Editorial section header with outlined parallax numeral (<= 12px travel)
 * and display typography. Respects reduced motion & low device tier.
 */
export default function MobileSectionHeader({
  numeral,
  title,
  subtitle,
  headingId,
  scrollContainerRef,
}) {
  const headRef = useRef(null);
  const reduced = useReducedMotion();
  const tier = useDeviceTier();
  const [containerReady, setContainerReady] = useState(() => Boolean(scrollContainerRef?.current));

  useEffect(() => {
    if (scrollContainerRef?.current) {
      setContainerReady(true);
    }
  }, [scrollContainerRef]);

  const enableParallax = containerReady && !reduced && tier !== 'low';

  return (
    <header ref={headRef} className="mcf-sec-head">
      <div className="mcf-sec-title-row">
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

        <m.div
          className="mcf-sec-copy"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={reduced ? { duration: 0.01 } : SPRINGS.smooth}
        >
          <h2 id={headingId} tabIndex={-1} className="section-display-title mcf-sec-title">
            {title}
          </h2>
          {subtitle && <p className="mcf-sec-subtitle">{subtitle}</p>}
        </m.div>
      </div>
    </header>
  );
}
