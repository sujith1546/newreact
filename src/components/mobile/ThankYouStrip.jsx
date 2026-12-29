import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import './ThankYouStrip.css';

/**
 * Clean, theme-aware closing invitation above the mobile portfolio footer.
 */
export function ThankYouStrip({ className = '' }) {
  return (
    <section
      className={`tys-root${className ? ` ${className}` : ''}`}
      aria-label="Closing invitation"
    >
      <div className="tys-row">
        <div className="tys-copy">
          <span className="tys-eyebrow">Have a thoughtful challenge?</span>
          <a className="tys-cta" href="mailto:sujithreddy1546@gmail.com">
            Let’s build something intelligent together
          </a>
          <a className="tys-email" href="mailto:sujithreddy1546@gmail.com">
            sujithreddy1546@gmail.com
          </a>
        </div>

        <a
          className="tys-action"
          href="mailto:sujithreddy1546@gmail.com"
          aria-label="Email Sujith Thota"
        >
          <ArrowUpRight size={17} strokeWidth={2} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

export default ThankYouStrip;
