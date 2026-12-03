import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { ArrowUp, ArrowUpRight, Atom, Check, Copy, FileText, Mail, Search, Settings, Share2, Shield, User, UserPlus } from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import ErrorBoundary from '../ui/ErrorBoundary';
import DisabledModuleGate from '../common/DisabledModuleGate';
import MobileSectionHeader from './MobileSectionHeader';
import { PRESS_TAP, useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';
import './MobileContinuousFeed.css';

const SECTION_INTRINSIC_HEIGHTS = {
  home: 560,
  about: 480,
  skills: 520,
  projects: 620,
  experience: 420,
  education: 460,
  certifications: 440,
  moments: 500,
  contact: 460,
};

function SectionFallback({ height }) {
  return (
    <div
      className="mcf-section-placeholder"
      style={{ '--mcf-intrinsic-h': `${height}px` }}
      aria-busy="true"
      aria-label="Loading section"
    >
      <div className="mcf-skel-bar mcf-skel-bar--w40" />
      <div className="mcf-skel-bar mcf-skel-bar--w75" />
      <div className="mcf-skel-bar mcf-skel-bar--card" />
    </div>
  );
}

function DeferredMountPlaceholder({ height }) {
  return (
    <div
      className="mcf-section-placeholder"
      style={{ '--mcf-intrinsic-h': `${height}px` }}
      aria-hidden="true"
    >
      <div className="mcf-skel-bar mcf-skel-bar--w40" />
      <div className="mcf-skel-bar mcf-skel-bar--w75" />
    </div>
  );
}

/**
 * Single vertical scroll feed rendering all enabled sections with lazy mount
 * (~600px viewport margin), IntersectionObserver scroll-spy, programmatic scroll
 * suppression, and post-hydration deep-link anchor settling.
 */
export default function MobileContinuousFeed({
  sections,
  sectionMeta,
  scrollRef,
  initialTarget,
  scrollRequest,
  suppressSpyRef,
  isModuleEnabled,
  onSpyChange,
  onNavClick,
  utilities,
  onOpenGithub,
  onOpenProfile,
}) {
  const reducedMotion = useReducedMotion();
  const feedRef = useRef(null);
  const sectionNodesRef = useRef(new Map());
  const ratiosRef = useRef(new Map());
  const lastSpyRef = useRef(initialTarget || 'home');
  const suppressTimerRef = useRef(null);
  const anchorLockRef = useRef(
    initialTarget && initialTarget !== 'home' ? initialTarget : null
  );

  // Always mount Home eagerly plus the initial deep-linked section
  const [mountedIds, setMountedIds] = useState(() => {
    const initial = new Set(['home']);
    if (initialTarget) initial.add(initialTarget);
    return initial;
  });

  const markMounted = useCallback((id) => {
    setMountedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const markMountedUpTo = useCallback(
    (targetId) => {
      const idx = sections.findIndex((s) => s.id === targetId);
      setMountedIds((prev) => {
        const next = new Set(prev);
        let changed = false;
        if (idx === -1) {
          if (!next.has(targetId)) {
            next.add(targetId);
            changed = true;
          }
        } else {
          for (let i = 0; i <= idx; i += 1) {
            const sid = sections[i].id;
            if (!next.has(sid)) {
              next.add(sid);
              changed = true;
            }
          }
        }
        return changed ? next : prev;
      });
    },
    [sections]
  );

  // Compute target scrollTop relative to .main-content container
  const scrollToSectionId = useCallback(
    (id, behavior = 'smooth', moveFocus = false) => {
      const container = scrollRef?.current;
      const targetEl = sectionNodesRef.current.get(id) || document.getElementById(id);
      if (!container || !targetEl) return;

      if (id === 'home' && sections[0]?.id === 'home') {
        container.scrollTo({ top: 0, behavior });
      } else {
        const headerEl = document.querySelector('.mobile-top-header');
        const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 48;
        const containerRect = container.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        const top = Math.max(0, targetRect.top - containerRect.top + container.scrollTop - headerHeight - 4);
        container.scrollTo({ top, behavior });
      }

      if (moveFocus) {
        const heading = document.getElementById(`mcf-heading-${id}`) || targetEl;
        requestAnimationFrame(() => {
          try {
            heading.focus?.({ preventScroll: true });
          } catch {
            // Focus optional when element does not accept programmatic focus
          }
        });
      }
    },
    [scrollRef, sections]
  );

  // Release suppress flag cleanly once smooth scroll settles or user takes over
  const beginProgrammaticScroll = useCallback(
    (id, mode) => {
      const container = scrollRef?.current;
      const feedEl = feedRef.current;

      // Mount intervening sections on explicit dock/pop jumps so height doesn't shift mid-flight
      if (mode === 'initial') {
        markMounted(id);
      } else {
        markMountedUpTo(id);
      }

      suppressSpyRef.current = true;
      lastSpyRef.current = id;

      clearTimeout(suppressTimerRef.current);

      const useAuto = mode === 'initial' || reducedMotion;
      const behavior = useAuto ? 'auto' : 'smooth';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          scrollToSectionId(id, behavior, mode !== 'initial');
        });
      });

      const releaseSpy = () => {
        clearTimeout(suppressTimerRef.current);
        // Final alignment check in case lazy Suspense sections expanded during smooth glide
        if (mode !== 'initial' && id !== 'home') {
          const targetEl = sectionNodesRef.current.get(id) || document.getElementById(id);
          const headerEl = document.querySelector('.mobile-top-header');
          const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 48;
          if (targetEl && Math.abs(targetEl.getBoundingClientRect().top - headerHeight) > 16) {
            scrollToSectionId(id, 'auto', false);
          }
        }
        suppressSpyRef.current = false;
      };

      if (container && 'onscrollend' in window && !useAuto) {
        container.addEventListener('scrollend', releaseSpy, { once: true });
      }
      suppressTimerRef.current = setTimeout(releaseSpy, useAuto ? 220 : 950);
    },
    [markMounted, markMountedUpTo, reducedMotion, scrollRef, scrollToSectionId, suppressSpyRef]
  );

  // React to dock taps, navigate-section events, and popstate requests
  useEffect(() => {
    if (!scrollRequest?.id) return;
    anchorLockRef.current = null; // Manual navigation cancels initial deep-link anchor lock
    beginProgrammaticScroll(scrollRequest.id, scrollRequest.mode);
  }, [scrollRequest, beginProgrammaticScroll]);

  // Initial deep-link scroll & post-useRealtimeData height-settle re-anchoring
  useEffect(() => {
    const target = initialTarget;
    if (!target || target === 'home') return;

    const container = scrollRef?.current;
    const feedEl = feedRef.current;
    if (!container || !feedEl) return;

    anchorLockRef.current = target;
    beginProgrammaticScroll(target, 'initial');

    const cancelAnchorLock = () => {
      anchorLockRef.current = null;
    };

    container.addEventListener('touchstart', cancelAnchorLock, { passive: true, once: true });
    container.addEventListener('wheel', cancelAnchorLock, { passive: true, once: true });
    container.addEventListener('pointerdown', cancelAnchorLock, { passive: true, once: true });

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (anchorLockRef.current === target) {
          scrollToSectionId(target, 'auto', false);
        }
      });
      ro.observe(feedEl);
    }

    const settleTimeout = setTimeout(() => {
      anchorLockRef.current = null;
      ro?.disconnect();
    }, 2000);

    return () => {
      clearTimeout(settleTimeout);
      ro?.disconnect();
      container.removeEventListener('touchstart', cancelAnchorLock);
      container.removeEventListener('wheel', cancelAnchorLock);
      container.removeEventListener('pointerdown', cancelAnchorLock);
    };
  }, [initialTarget, scrollRef, beginProgrammaticScroll, scrollToSectionId]);

  // Cleanup timer on unmount
  useEffect(() => () => clearTimeout(suppressTimerRef.current), []);

  // Lazy mount sections approaching viewport (~600px rootMargin)
  useEffect(() => {
    const container = scrollRef?.current;
    if (!container || typeof IntersectionObserver === 'undefined') {
      // Safe fallback if IntersectionObserver unavailable
      sections.forEach((s) => markMounted(s.id));
      return;
    }

    const lazyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-section-id');
            if (id) markMounted(id);
          }
        });
      },
      { root: container, rootMargin: '600px 0px', threshold: 0 }
    );

    sectionNodesRef.current.forEach((node) => {
      if (node) lazyObserver.observe(node);
    });

    return () => lazyObserver.disconnect();
  }, [sections, scrollRef, markMounted]);

  // IntersectionObserver Scroll-Spy + Top/Bottom boundary safety
  useEffect(() => {
    const container = scrollRef?.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    const orderedIds = sections.map((s) => s.id);

    const evaluateSpy = () => {
      if (suppressSpyRef.current || anchorLockRef.current) return;

      const { scrollTop, clientHeight, scrollHeight } = container;
      if (scrollTop < 44 && orderedIds[0]) {
        const firstId = orderedIds[0];
        if (lastSpyRef.current !== firstId) {
          lastSpyRef.current = firstId;
          onSpyChange(firstId);
        }
        return;
      }

      if (scrollTop + clientHeight >= scrollHeight - 28 && orderedIds.length > 0) {
        const lastId = orderedIds[orderedIds.length - 1];
        if (lastSpyRef.current !== lastId) {
          lastSpyRef.current = lastId;
          onSpyChange(lastId);
        }
        return;
      }

      let bestId = null;
      let bestRatio = 0;

      for (const id of orderedIds) {
        const ratio = ratiosRef.current.get(id) || 0;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id;
        }
      }

      if (bestId && bestId !== lastSpyRef.current) {
        lastSpyRef.current = bestId;
        onSpyChange(bestId);
      }
    };

    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute('data-section-id');
          if (!id) return;
          ratiosRef.current.set(id, entry.isIntersecting ? entry.intersectionRatio || 0.01 : 0);
        });
        evaluateSpy();
      },
      {
        root: container,
        rootMargin: '-28% 0px -54% 0px',
        threshold: [0, 0.15, 0.35, 0.6],
      }
    );

    sectionNodesRef.current.forEach((node) => {
      if (node) spyObserver.observe(node);
    });

    const onScrollBoundaryCheck = () => evaluateSpy();
    container.addEventListener('scroll', onScrollBoundaryCheck, { passive: true });

    return () => {
      spyObserver.disconnect();
      container.removeEventListener('scroll', onScrollBoundaryCheck);
    };
  }, [sections, scrollRef, suppressSpyRef, onSpyChange]);

  const editorialSections = useMemo(() => {
    let counter = 0;
    return sections.map((sec) => {
      if (sec.id === 'home') {
        return { ...sec, numeral: null };
      }
      counter += 1;
      return {
        ...sec,
        numeral: String(counter).padStart(2, '0'),
      };
    });
  }, [sections]);

  const currentYear = new Date().getFullYear();

  return (
    <div ref={feedRef} className="mcf-feed">
      {editorialSections.map((sec, idx) => {
        const isHero = sec.id === 'home';
        const isMounted = mountedIds.has(sec.id);
        const enabled = !sec.moduleKey || isModuleEnabled(sec.moduleKey);
        const meta = sectionMeta[sec.id] || { title: sec.id, subtitle: '' };
        const intrinsicHeight = SECTION_INTRINSIC_HEIGHTS[sec.id] || 480;
        const headingId = `mcf-heading-${sec.id}`;
        const SectionComponent = sec.Component;

        const isPaperBand = (i) => {
          const item = editorialSections[i];
          if (!item || item.id === 'home' || item.id === 'projects') return false;
          return i % 2 === 1;
        };

        const bandClass = isHero
          ? ' mcf-section--hero home-content'
          : sec.id === 'projects'
            ? ' wide-content mcf-section--obsidian'
            : isPaperBand(idx)
              ? ' wide-content mcf-section--paper'
              : ' wide-content';

        const wedgeVars = sec.id === 'projects'
          ? {
              '--mcf-wedge-top-bg': isPaperBand(idx - 1) ? 'var(--mob-band-paper, #f3f6fb)' : 'var(--mob-surface-1, #ffffff)',
              '--mcf-wedge-bottom-bg': isPaperBand(idx + 1) ? 'var(--mob-band-paper, #f3f6fb)' : 'var(--mob-surface-1, #ffffff)',
            }
          : {};

        return (
          <section
            key={sec.id}
            id={sec.id}
            data-section-id={sec.id}
            ref={(el) => {
              if (el) sectionNodesRef.current.set(sec.id, el);
              else sectionNodesRef.current.delete(sec.id);
            }}
            aria-labelledby={isHero ? undefined : headingId}
            tabIndex={isHero ? -1 : undefined}
            className={`mcf-section${bandClass}`}
            style={{ '--mcf-intrinsic-h': `${intrinsicHeight}px`, ...wedgeVars }}
          >
            {!isHero && sec.numeral && (
              <MobileSectionHeader
                numeral={sec.numeral}
                title={meta.title}
                subtitle={meta.subtitle}
                headingId={headingId}
                scrollContainerRef={scrollRef}
              />
            )}

            <div className="mcf-section-body">
              <ErrorBoundary>
                {isMounted ? (
                  <Suspense fallback={<SectionFallback height={intrinsicHeight} />}>
                    {enabled ? (
                      <SectionComponent
                        onNavClick={onNavClick}
                        embedMode
                        isMobileFeed
                      />
                    ) : (
                      <DisabledModuleGate
                        compact
                        moduleId={sec.moduleKey}
                        moduleTitle={sec.moduleTitle}
                        onNavClick={onNavClick}
                      />
                    )}
                  </Suspense>
                ) : (
                  <DeferredMountPlaceholder height={intrinsicHeight} />
                )}
              </ErrorBoundary>
            </div>
          </section>
        );
      })}

      {/* Groww-Style Structured 2-Column Mobile Directory Footer */}
      <footer className="mcf-dir-footer" aria-label="Portfolio directory footer">
        <div className="mcf-dir-top">
          <div className="mcf-dir-brand">
            <span className="mcf-dir-badge">ST</span>
            <div className="mcf-dir-brand-copy">
              <strong className="mcf-footer-brand">Sujith Thota</strong>
              <span className="mcf-footer-note">
                <span className="mcf-dir-dot" aria-hidden="true" /> Open to full-time &amp; AI roles
              </span>
            </div>
          </div>

          <m.button
            type="button"
            className="mcf-back-top-btn"
            whileTap={reducedMotion ? undefined : PRESS_TAP}
            onClick={() => {
              haptic.light();
              onNavClick('home');
            }}
            aria-label="Back to top of portfolio"
          >
            <span>Top</span>
            <ArrowUp size={14} aria-hidden="true" />
          </m.button>
        </div>

        <div className="mcf-dir-cols">
          <div className="mcf-dir-col">
            <span className="mcf-dir-heading">Sections</span>
            <div className="mcf-dir-links">
              {editorialSections.map((sec) => {
                const label = sec.id === 'home' ? 'Overview' : (sectionMeta[sec.id]?.title || sec.id);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    className="mcf-dir-link"
                    onClick={() => {
                      haptic.light();
                      onNavClick(sec.id);
                    }}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mcf-dir-col">
            <span className="mcf-dir-heading">Actions &amp; Links</span>
            <div className="mcf-dir-links">
              <button
                type="button"
                className="mcf-dir-link"
                onClick={() => window.dispatchEvent(new CustomEvent('toggle-command-palette'))}
              >
                <Search size={13} aria-hidden="true" />
                <span>Search Portfolio</span>
              </button>

              <button
                type="button"
                className="mcf-dir-link"
                onClick={() => window.dispatchEvent(new CustomEvent('open-resume'))}
              >
                <FileText size={13} aria-hidden="true" />
                <span>Download Resume</span>
              </button>

              <button
                type="button"
                className="mcf-dir-link"
                onClick={() => window.dispatchEvent(new CustomEvent('open-chatbot'))}
              >
                <Atom size={13} aria-hidden="true" />
                <span>Ask Atom AI</span>
              </button>

              <button
                type="button"
                className="mcf-dir-link"
                onClick={() => onOpenGithub?.()}
              >
                <FaGithub size={13} aria-hidden="true" />
                <span>GitHub Activity</span>
              </button>

              <button
                type="button"
                className={`mcf-dir-link${utilities?.copiedEmail ? ' is-copied' : ''}`}
                onClick={() => utilities?.handleCopyEmail?.()}
              >
                {utilities?.copiedEmail ? <Check size={13} /> : <Copy size={13} />}
                <span>{utilities?.copiedEmail ? 'Email Copied' : 'Copy Email'}</span>
              </button>

              <button
                type="button"
                className="mcf-dir-link"
                onClick={() => utilities?.handleDownloadVCard?.()}
              >
                <UserPlus size={13} aria-hidden="true" />
                <span>Save vCard</span>
              </button>

              <button
                type="button"
                className="mcf-dir-link"
                onClick={() => utilities?.handleShare?.()}
              >
                <Share2 size={13} aria-hidden="true" />
                <span>Share Link</span>
              </button>

              <button
                type="button"
                className="mcf-dir-link"
                onClick={() => onOpenProfile?.()}
              >
                <User size={13} aria-hidden="true" />
                <span>Profile Card</span>
              </button>

              <button
                type="button"
                className="mcf-dir-link"
                onClick={() => window.dispatchEvent(new CustomEvent('open-all-settings'))}
              >
                <Settings size={13} aria-hidden="true" />
                <span>Preferences</span>
              </button>

              <a
                href="https://www.linkedin.com/in/thota-sujith-reddy-88a650275/"
                target="_blank"
                rel="noopener noreferrer"
                className="mcf-dir-link"
              >
                <Mail size={13} aria-hidden="true" />
                <span>LinkedIn</span>
                <ArrowUpRight size={11} aria-hidden="true" style={{ marginLeft: 'auto', opacity: 0.6 }} />
              </a>

              <button
                type="button"
                className="mcf-dir-link"
                onClick={() => window.dispatchEvent(new CustomEvent('open-admin-login'))}
              >
                <Shield size={13} aria-hidden="true" />
                <span>Admin</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mcf-dir-bottom tnum">
          <span>© {currentYear} Sujith Thota · VIT Vellore</span>
          <span>Stripe + Groww Mobile Spec</span>
        </div>
      </footer>
    </div>
  );
}
