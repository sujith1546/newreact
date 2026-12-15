import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import './ThankYouStrip.css';

/**
 * Quiet mobile closing invitation above the portfolio footer.
 */
export function ThankYouStrip({ className = '' }) {
  return (
    <section
      className={`tys-root${className ? ` ${className}` : ''}`}
      aria-label="Closing invitation"
    >
      <span className="tys-eyebrow">Have a thoughtful challenge?</span>
      <a className="tys-cta" href="mailto:sujithreddy1546@gmail.com">
        <span>Let’s build something intelligent together</span>
        <ArrowUpRight size={17} aria-hidden="true" />
      </a>
      <a className="tys-email" href="mailto:sujithreddy1546@gmail.com">
        sujithreddy1546@gmail.com
      </a>
    </section>
  );
}

export default ThankYouStrip;
