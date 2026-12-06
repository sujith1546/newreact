import React from 'react';
import { ScrollVelocityContainer, ScrollVelocityRow } from './ScrollVelocity';
import './ThankYouStrip.css';

function StripItem({ children }) {
  return <span className="tys-item">{children}</span>;
}

/**
 * Slim inverted mobile-only velocity marquee sitting directly above the footer.
 * Reacts to `.main-content` scroll speed and direction with theme-token inversion.
 */
export function ThankYouStrip({ className = '', scrollContainerRef = null }) {
  return (
    <ScrollVelocityContainer
      scrollContainerRef={scrollContainerRef}
      maxBoost={3.2}
      className={`tys-root${className ? ` ${className}` : ''}`}
      aria-label="Closing thank-you message"
    >
      <ScrollVelocityRow
        baseVelocity={8}
        direction={1}
        className="tys-row tys-row--primary tys-fade"
      >
        <StripItem>Thank you for visiting me</StripItem>
      </ScrollVelocityRow>

      <ScrollVelocityRow
        baseVelocity={6}
        direction={-1}
        className="tys-row tys-row--secondary tys-fade"
      >
        <StripItem>Come back soon</StripItem>
      </ScrollVelocityRow>
    </ScrollVelocityContainer>
  );
}

export default ThankYouStrip;
