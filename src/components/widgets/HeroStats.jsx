import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import useDeviceTier from '../../hooks/useDeviceTier';
import { useSectionInView } from '../../context/SectionVisibilityContext';
import { useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';
import FlickeringGrid from '../ui/FlickeringGrid';
import './HeroStats.css';

const GRID_MASK = [
  'radial-gradient(300px circle at 78% 16%, #fff 0%, rgba(255,255,255,0.68) 44%, transparent 86%)',
  'radial-gradient(240px circle at 14% 90%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.22) 48%, transparent 88%)',
].join(', ');

const ACCENT_LIGHT = {
  blue: '#3b82f6',
  indigo: '#6366f1',
  emerald: '#10b981',
  cyan: '#06b6d4',
  rose: '#ec4899',
  amber: '#f59e0b',
  purple: '#8b5cf6',
  violet: '#8b5cf6',
  orange: '#f97316',
  teal: '#14b8a6',
};

const ACCENT_DARK = {
  blue: '#60a5fa',
  indigo: '#818cf8',
  emerald: '#34d399',
  cyan: '#22d3ee',
  rose: '#f472b6',
  amber: '#fbbf24',
  purple: '#a78bfa',
  violet: '#a78bfa',
  orange: '#fb923c',
  teal: '#2dd4bf',
};

const DEFAULT_STATS = [
  { value: '8.7', label: 'CGPA', section: 'education', ariaLabel: 'View education details' },
  { value: '15+', label: 'Certs', section: 'certifications', ariaLabel: 'View certifications' },
  { value: '10+', label: 'Apps', section: 'projects', ariaLabel: 'View featured projects' },
];

const LABEL_SECTION_FALLBACK = {
  cgpa: 'education',
  certs: 'certifications',
  apps: 'projects',
};

function resolveGridColor(accentColor, isDark) {
  const palette = isDark ? ACCENT_DARK : ACCENT_LIGHT;
  if (accentColor && palette[accentColor]) return palette[accentColor];
  if (typeof accentColor === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(accentColor.trim())) {
    return accentColor.trim();
  }
  return isDark ? '#60a5fa' : '#3b82f6';
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Continue with the fallback for older browsers and insecure contexts.
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } finally {
    document.body.removeChild(textarea);
  }
}

export default function HeroStats({
  isDark: isDarkProp,
  name = 'Sujith Thota',
  role = 'Data Science & Full-Stack Engineer',
  location = 'VIT University, Vellore',
  summary = 'Designing reliable AI pipelines, full-stack web applications, and data-driven interfaces built to scale.',
  email = 'sujithreddy1546@gmail.com',
  avatarUrl = '/IMG_0322.jpg',
  stats = DEFAULT_STATS,
  available = true,
  onNavClick,
  onExploreWork,
  onHireMe,
}) {
  const { theme, accentColor } = useTheme() || { theme: 'light', accentColor: 'blue' };
  const isDark = isDarkProp ?? theme === 'dark';
  const reducedMotion = useReducedMotion();
  const tier = useDeviceTier();
  const sectionInView = useSectionInView();
  const heroRef = useRef(null);
  const gridRef = useRef(null);
  const copyTimerRef = useRef(null);
  const [heroInView, setHeroInView] = useState(true);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const displayName = String(name || 'Sujith Thota');
  const initials = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');
  const safeStats = Array.isArray(stats) ? stats : DEFAULT_STATS;
  const rise = (index) => ({ '--hero-delay': `${index * 70}ms` });
  const reduceEffects = reducedMotion || tier === 'low';
  const gridColor = resolveGridColor(accentColor, isDark);
  const gridSecondaryColor =
    available && accentColor !== 'emerald' ? (isDark ? '#34d399' : '#10b981') : null;

  useEffect(() => {
    const node = heroRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;

    const scrollRoot = document.querySelector('.main-content');
    const observer = new IntersectionObserver(
      ([entry]) => setHeroInView(Boolean(entry?.isIntersecting)),
      { root: scrollRoot || null, threshold: 0.05 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const handleCopy = async () => {
    haptic.light();
    try {
      const copied = await copyText(email);
      setCopyStatus(copied ? 'copied' : 'failed');
      if (copied) {
        import('../../utils/conversionTracker')
          .then(({ trackRecruiterIntent }) =>
            trackRecruiterIntent('email_copy', 'Recruiter copied email from mobile hero')
          )
          .catch(() => {});
      }
    } catch {
      setCopyStatus('failed');
    }
    clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopyStatus(''), 1800);
  };

  const handleExplore = () => {
    haptic.light();
    if (onExploreWork) onExploreWork();
    else onNavClick?.('projects');
  };

  const handleHire = () => {
    haptic.light();
    if (onHireMe) onHireMe();
    else onNavClick?.('contact');
  };

  const handleStatJump = (sectionId) => {
    if (!sectionId || !onNavClick) return;
    haptic.light();
    onNavClick(sectionId);
  };

  return (
    <section
      ref={heroRef}
      aria-label={`${displayName} introduction`}
      className={`hero-editorial-band${isDark ? ' is-dark' : ''}${heroInView ? '' : ' is-hero-offscreen'}${reduceEffects ? ' is-reduced-motion' : ''}`}
    >
      <div
        className="hero-grid-zone"
        onPointerDown={(event) => {
          gridRef.current?.triggerRipple?.(event.clientX, event.clientY);
        }}
      >
        <FlickeringGrid
          ref={gridRef}
          className="hero-flickering-grid"
          squareSize={4}
          gridGap={7}
          flickerChance={0.45}
          color={gridColor}
          secondaryColor={gridSecondaryColor}
          secondaryRatio={0.14}
          maxOpacity={isDark ? 0.24 : 0.18}
          fps={30}
          reducedMotion={reduceEffects}
          paused={!heroInView || !sectionInView}
          maskImage={GRID_MASK}
          WebkitMaskImage={GRID_MASK}
        />

        <div className="hero-grid-content">
          <div className="hero-intro-row hero-rise" style={rise(0)}>
            <span className="hero-location">{location}</span>
            {available && (
              <span className="hero-availability">
                <span className="hero-pulse" aria-hidden="true" />
                Open to roles
              </span>
            )}
          </div>

          <div className="hero-avatar-row hero-rise" style={rise(1)}>
            <div className="hero-avatar">
              {avatarFailed || !avatarUrl ? (
                <span aria-hidden="true">{initials}</span>
              ) : (
                <picture>
                  {(avatarUrl === '/IMG_0322.jpg' || avatarUrl === '/IMG_0322.png') && (
                    <>
                      <source srcSet="/IMG_0322.avif" type="image/avif" />
                      <source srcSet="/IMG_0322.webp" type="image/webp" />
                    </>
                  )}
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    width="96"
                    height="96"
                    decoding="async"
                    fetchPriority="high"
                    onError={() => setAvatarFailed(true)}
                  />
                </picture>
              )}
            </div>
          </div>

          <div className="hero-identity hero-rise" style={rise(2)}>
            <h1>{displayName}</h1>
            <p className="hero-role">{role}</p>
            <p className="hero-summary">{summary}</p>
          </div>

          <div
            className="hero-metrics hero-rise"
            style={{
              ...rise(3),
              gridTemplateColumns: `repeat(${safeStats.length + (available ? 1 : 0)}, minmax(0, 1fr))`,
            }}
            role="group"
            aria-label="Portfolio highlights"
          >
            {safeStats.map((stat) => {
              const targetSection =
                stat.section || LABEL_SECTION_FALLBACK[String(stat.label || '').toLowerCase()];
              const canNavigate = Boolean(onNavClick && targetSection);
              const content = (
                <>
                  <strong className="hero-metric-value">{stat.value}</strong>
                  <span className="hero-metric-label">{stat.label}</span>
                </>
              );

              return canNavigate ? (
                <button
                  key={stat.label}
                  type="button"
                  className="hero-metric hero-metric--interactive"
                  onClick={() => handleStatJump(targetSection)}
                  aria-label={stat.ariaLabel || `View ${stat.label}`}
                >
                  {content}
                </button>
              ) : (
                <div className="hero-metric" key={stat.label}>
                  {content}
                </div>
              );
            })}
            {available && (
              onNavClick ? (
                <button
                  type="button"
                  className="hero-metric hero-metric--interactive"
                  onClick={() => handleStatJump('contact')}
                  aria-label="Contact about open roles"
                >
                  <strong className="hero-metric-value hero-open-value">
                    <span aria-hidden="true" />
                    Open
                  </strong>
                  <span className="hero-metric-label">To roles</span>
                </button>
              ) : (
                <div className="hero-metric">
                  <strong className="hero-metric-value hero-open-value">
                    <span aria-hidden="true" />
                    Open
                  </strong>
                  <span className="hero-metric-label">To roles</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      <div className="hero-actions">
        <div className="hero-button-row hero-rise" style={rise(4)}>
          <button type="button" className="hero-action-primary" onClick={handleExplore}>
            Explore work
          </button>
          <button type="button" className="hero-action-secondary" onClick={handleHire}>
            Hire me
          </button>
        </div>

        <div className="hero-email-row hero-rise" style={rise(5)}>
          <a href={`mailto:${email}`} aria-label={`Email ${email}`}>
            <Mail size={15} aria-hidden="true" />
            <span>{email}</span>
          </a>
          <button type="button" onClick={handleCopy} aria-label="Copy email address">
            {copyStatus === 'copied' ? (
              <>
                <Check size={15} aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy size={15} aria-hidden="true" />
                {copyStatus === 'failed' ? 'Copy failed' : 'Copy'}
              </>
            )}
          </button>
          <span className="hero-sr-only" role="status" aria-live="polite">
            {copyStatus === 'copied'
              ? 'Email address copied to clipboard'
              : copyStatus === 'failed'
                ? 'Could not copy email address'
                : ''}
          </span>
        </div>
      </div>
    </section>
  );
}
