import React from 'react';
import { m } from 'framer-motion';
import { PRESS_TAP, useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';

const PROFILE_STATS = [
  { id: 'cgpa', value: '8.7', label: 'CGPA', section: 'education', ariaLabel: 'View education details' },
  { id: 'certs', value: '15+', label: 'Certs', section: 'certifications', ariaLabel: 'View certifications' },
  { id: 'apps', value: '10+', label: 'Apps', section: 'projects', ariaLabel: 'View featured projects' },
  { id: 'status', value: 'Open', label: 'To roles', section: 'contact', ariaLabel: 'Contact about open roles' },
];

export default function MobileProfileStatsStrip({ onNavClick }) {
  const reduced = useReducedMotion();

  return (
    <section className="mcf-profile-stats" aria-label="Profile highlights">
      <div className="mcf-profile-stats-inner">
        <div className="mcf-profile-stat-row">
          {PROFILE_STATS.map((stat, index) => (
            <m.button
              key={stat.id}
              type="button"
              whileTap={reduced ? undefined : PRESS_TAP}
              className={`mcf-profile-stat${index === PROFILE_STATS.length - 1 ? ' is-last' : ''}`}
              onClick={() => {
                haptic.light();
                onNavClick?.(stat.section);
              }}
              aria-label={stat.ariaLabel}
            >
              <span className={`mcf-profile-stat-value${stat.id === 'status' ? ' is-status' : ''}`}>
                {stat.id === 'status' && <span className="mcf-profile-stat-dot" aria-hidden="true" />}
                <span className="tnum">{stat.value}</span>
              </span>
              <span className="mcf-profile-stat-label">{stat.label}</span>
            </m.button>
          ))}
        </div>
      </div>
    </section>
  );
}
