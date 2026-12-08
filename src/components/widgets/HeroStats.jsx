import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowRight, Briefcase, Check, Copy, FileText, Mail, Sparkles } from 'lucide-react';
import { DURATIONS, PRESS_TAP, VARIANTS, useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';
import './HeroStats.css';

function parseMetricTarget(raw) {
  const str = String(raw ?? '').trim();
  const match = str.match(/^(\d+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const num = parseFloat(match[1]);
  const suffix = match[2] || '';
  const decimals = match[1].includes('.') ? match[1].split('.')[1].length : 0;
  return { num, suffix, decimals };
}

function CountUpMetric({ value, active, reduced }) {
  const parsed = parseMetricTarget(value);
  const [display, setDisplay] = useState(() => (reduced || !parsed ? String(value) : `0${parsed.suffix}`));

  useEffect(() => {
    if (!parsed || reduced) {
      setDisplay(String(value));
      return undefined;
    }
    if (!active) return undefined;

    let rafId = null;
    let startTime = null;
    const duration = 740;

    const tick = (ts) => {
      if (startTime === null) startTime = ts;
      const p = Math.min(1, (ts - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = (parsed.num * eased).toFixed(parsed.decimals);
      setDisplay(`${val}${parsed.suffix}`);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(String(value));
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [value, active, reduced]);

  return <span className="tnum">{display}</span>;
}

export default function HeroStats({
  name = 'Sujith Thota',
  role = 'Data Science & Full-Stack Engineer',
  location = 'VIT University, Vellore',
  greeting = '',
  available = true,
  avatarUrl = '/IMG_0322.jpg',
  cgpa = '8.7',
  certifications = '15+',
  apps = '5+',
  status = 'Open',
  onNavClick,
  onOpenResume,
}) {
  const reduced = useReducedMotion();
  const heroRef = useRef(null);
  const [statsVisible, setStatsVisible] = useState(true);
  const [heroInView, setHeroInView] = useState(true);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    const node = heroRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setStatsVisible(true);
      setHeroInView(true);
      return undefined;
    }

    const scrollRoot = document.querySelector('.main-content');
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setHeroInView(Boolean(entry.isIntersecting));
        if (entry.isIntersecting) setStatsVisible(true);
      },
      { root: scrollRoot || null, threshold: 0.05 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const handleCopyEmail = () => {
    haptic.light();
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText('sujithreddy1546@gmail.com').catch(() => {});
    }
    try {
      import('../../utils/conversionTracker').then(({ trackRecruiterIntent }) => {
        trackRecruiterIntent('email_copy', 'Recruiter copied email from mobile hero');
      });
    } catch {
      // Optional telemetry
    }
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  const nameWords = String(name || 'Sujith Thota').trim().split(/\s+/).filter(Boolean);

  return (
    <div ref={heroRef} className={`hero-editorial-band${heroInView ? '' : ' is-hero-offscreen'}`}>
      {/* Ambient CSS Radial Mesh + Architectural Rails (zero heavy canvas) */}
      <div className="hero-aurora-layer" aria-hidden="true">
        <div className="hero-aurora-orb hero-aurora-orb--primary" />
        <div className="hero-aurora-orb hero-aurora-orb--secondary" />
      </div>
      <div className="hero-blueprint-rails" aria-hidden="true" />

      <div className="hero-card-inner">
        <div className="hero-top-eyebrow">
          <span className="hero-greeting-pill">
            {greeting ? `${greeting} · ${location}` : location}
          </span>
          {available && (
            <span className="hero-stats-badge">
              <span className="hero-beacon-wrap" aria-hidden="true">
                <span className="hero-beacon-ring" />
                <span className="hero-stats-badge-dot" />
              </span>
              Open to roles
            </span>
          )}
        </div>

        <div className="hero-stats-top">
          <div className="hero-stats-identity">
            <div className="hero-stats-avatar-wrap">
              {avatarUrl ? (
                avatarUrl === '/IMG_0322.jpg' || avatarUrl === '/IMG_0322.png' ? (
                  <picture style={{ display: 'block', lineHeight: 0 }}>
                    <source srcSet="/IMG_0322.avif" type="image/avif" />
                    <source srcSet="/IMG_0322.webp" type="image/webp" />
                    <img
                      className="hero-stats-avatar"
                      src={avatarUrl}
                      alt={name}
                      id="hero-stats-avatar-img"
                      width={56}
                      height={56}
                      decoding="sync"
                      fetchPriority="high"
                    />
                  </picture>
                ) : (
                  <img
                    className="hero-stats-avatar"
                    src={avatarUrl}
                    alt={name}
                    id="hero-stats-avatar-img"
                    width={56}
                    height={56}
                    decoding="sync"
                    fetchPriority="high"
                  />
                )
              ) : (
                <div className="hero-stats-avatar hero-stats-avatar-placeholder" />
              )}
              {available && <span className="hero-stats-live-dot" aria-hidden="true" />}
            </div>

            <div className="hero-stats-info">
              <h1 className="hero-stats-name display-title">
                {nameWords.map((word, idx) => (
                  <span key={`${word}-${idx}`} className="hero-word-clip">
                    <m.span
                      className="hero-word-inner"
                      custom={idx}
                      variants={VARIANTS.maskReveal}
                      initial={false}
                      animate="visible"
                    >
                      {word}
                      {idx < nameWords.length - 1 ? '\u00A0' : ''}
                    </m.span>
                  </span>
                ))}
              </h1>
              <p className="hero-stats-role">{role}</p>
            </div>
          </div>

          <p className="hero-lead-copy">
            Designing reliable AI pipelines, full-stack web applications, and data-driven interfaces built to scale.
          </p>
        </div>

        {/* Signature Hero Action Cluster: Primary Bar + 3-Col Bento Row + Email Copy Bar */}
        <div className="hero-actions-block">
          <m.button
            type="button"
            className="hero-primary-bar"
            whileTap={reduced ? undefined : PRESS_TAP}
            onClick={() => {
              haptic.light();
              onNavClick?.('projects');
            }}
          >
            <span className="hero-primary-label">Explore work</span>
            <span className="hero-primary-arrow-box" aria-hidden="true">
              <ArrowRight size={16} className="hero-cta-arrow" />
            </span>
          </m.button>

          <div className="hero-bento-trio" role="group" aria-label="Quick actions">
            <m.button
              type="button"
              className="hero-tile-btn"
              whileTap={reduced ? undefined : PRESS_TAP}
              onClick={() => {
                haptic.light();
                if (onOpenResume) onOpenResume();
                else window.dispatchEvent(new CustomEvent('open-resume'));
              }}
            >
              <span className="hero-tile-ico" aria-hidden="true">
                <FileText size={16} />
              </span>
              <span className="hero-tile-lbl">Resume</span>
            </m.button>

            <m.button
              type="button"
              className="hero-tile-btn"
              whileTap={reduced ? undefined : PRESS_TAP}
              onClick={() => {
                haptic.light();
                window.dispatchEvent(new CustomEvent('open-chatbot'));
              }}
              aria-label="Ask Atom AI assistant"
            >
              <span className="hero-tile-ico" aria-hidden="true">
                <Sparkles size={16} />
              </span>
              <span className="hero-tile-lbl">Ask AI</span>
            </m.button>

            <m.button
              type="button"
              className="hero-tile-btn"
              whileTap={reduced ? undefined : PRESS_TAP}
              onClick={() => {
                haptic.light();
                onNavClick?.('contact');
              }}
            >
              <span className="hero-tile-ico" aria-hidden="true">
                <Briefcase size={16} />
              </span>
              <span className="hero-tile-lbl">Hire me</span>
            </m.button>
          </div>

          <m.button
            type="button"
            className={`hero-email-bar${copiedEmail ? ' is-copied' : ''}`}
            whileTap={reduced ? undefined : PRESS_TAP}
            onClick={handleCopyEmail}
            aria-label="Copy email address"
          >
            <span className="hero-email-left">
              <Mail size={15} className="hero-email-mail-ico" aria-hidden="true" />
              <span className="hero-email-text">
                {copiedEmail ? 'Email copied to clipboard!' : 'sujithreddy1546@gmail.com'}
              </span>
            </span>
            <span className="hero-email-copy-box" aria-hidden="true">
              <AnimatePresence mode="wait">
                {copiedEmail ? (
                  <m.span
                    key="check"
                    className="hero-util-ico"
                    initial={reduced ? false : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATIONS.fast }}
                  >
                    <Check size={15} />
                  </m.span>
                ) : (
                  <m.span
                    key="copy"
                    className="hero-util-ico"
                    initial={reduced ? false : { scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATIONS.fast }}
                  >
                    <Copy size={15} />
                  </m.span>
                )}
              </AnimatePresence>
            </span>
          </m.button>
        </div>

        {/* Hairline 4-Cell Tabular KPI Ledger */}
        <div className="hero-stats-divider" />
        <div className="hero-stats-bottom">
          <div className="glance-row">
            <m.button
              type="button"
              whileTap={reduced ? undefined : PRESS_TAP}
              className={`glance-item ${onNavClick ? 'hero-stats-clickable' : ''}`}
              onClick={() => onNavClick && onNavClick('education')}
              aria-label="View Education details"
            >
              <span className="glance-value">
                <CountUpMetric value={cgpa} active={statsVisible} reduced={reduced} />
              </span>
              <span className="glance-label">CGPA</span>
            </m.button>

            <m.button
              type="button"
              whileTap={reduced ? undefined : PRESS_TAP}
              className={`glance-item ${onNavClick ? 'hero-stats-clickable' : ''}`}
              onClick={() => onNavClick && onNavClick('certifications')}
              aria-label="View Certifications"
            >
              <span className="glance-value">
                <CountUpMetric value={certifications} active={statsVisible} reduced={reduced} />
              </span>
              <span className="glance-label">Certs</span>
            </m.button>

            <m.button
              type="button"
              whileTap={reduced ? undefined : PRESS_TAP}
              className={`glance-item ${onNavClick ? 'hero-stats-clickable' : ''}`}
              onClick={() => onNavClick && onNavClick('projects')}
              aria-label="View Projects"
            >
              <span className="glance-value">
                <CountUpMetric value={apps} active={statsVisible} reduced={reduced} />
              </span>
              <span className="glance-label">Apps</span>
            </m.button>

            <m.button
              type="button"
              whileTap={reduced ? undefined : PRESS_TAP}
              className={`glance-item glance-item--last ${onNavClick ? 'hero-stats-clickable' : ''}`}
              onClick={() => onNavClick && onNavClick('contact')}
              aria-label="Contact and Status"
            >
              <span className="glance-value glance-value--status">
                <span className="status-dot" aria-hidden="true" /> {status}
              </span>
              <span className="glance-label">Status</span>
            </m.button>
          </div>
        </div>
      </div>
    </div>
  );
}
