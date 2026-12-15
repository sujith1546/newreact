import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { m } from 'framer-motion';
import { ArrowUp, Mail } from 'lucide-react';
import { FaGithub, FaInstagram, FaLinkedinIn } from 'react-icons/fa';
import ErrorBoundary from '../ui/ErrorBoundary';
import DisabledModuleGate from '../common/DisabledModuleGate';
import MobileSectionHeader from './MobileSectionHeader';
import MobileProfileStatsStrip from './MobileProfileStatsStrip';
import ThankYouStrip from './ThankYouStrip';
import { SectionVisibilityProvider } from '../../context/SectionVisibilityContext';
import { PRESS_TAP, useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';
import { prefetchTable } from '../../hooks/useRealtimeData';
import './MobileContinuousFeed.css';

const MobileReachMapCard = lazy(() => import('./MobileReachMapCard'));

function LazyReachMapBand({ scrollRef }) {
  const bandRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const node = bandRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      setIsInView(true);
      return undefined;
    }
    const root = scrollRef?.current || document.querySelector('.main-content');
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setIsInView(Boolean(entry.isIntersecting));
        if (entry.isIntersecting) setShouldLoad(true);
      },
      { root: root || null, rootMargin: '420px 0px', threshold: 0.01 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [scrollRef]);

  return (
    <div
      ref={bandRef}
      style={!shouldLoad ? { minHeight: 460 } : undefined}
      className={isInView ? undefined : 'mcf-band-offscreen'}
    >
      {shouldLoad ? (
        <SectionVisibilityProvider isInView={isInView}>
          <ErrorBoundary>
            <Suspense fallback={<div style={{ minHeight: 460 }} />}>
              <MobileReachMapCard />
            </Suspense>
          </ErrorBoundary>
        </SectionVisibilityProvider>
      ) : null}
    </div>
  );
}

const SECTION_DATA_PREFETCH = {
  skills: { table: 'skills', options: { orderColumn: 'order_index', ascending: true } },
  projects: { table: 'projects', options: { orderColumn: 'created_at', ascending: true } },
  education: { table: 'education', options: { orderColumn: 'display_order', ascending: true } },
  experience: { table: 'experience', options: { orderColumn: 'display_order', ascending: true } },
  certifications: { table: 'certifications', options: { orderColumn: 'display_order', ascending: true } },
  moments: { table: 'moments', options: { orderColumn: 'display_order', ascending: true } },
};

function prefetchSectionData(sectionId) {
  const request = SECTION_DATA_PREFETCH[sectionId];
  if (request) void prefetchTable(request.table, { ...request.options, revalidate: false });
}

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
 * Per-section memoized content body so visibility transitions never re-render sibling sections.
 */
const MemoSectionBody = React.memo(function MemoSectionBody({
  SectionComponent,
  sectionId,
  enabled,
  isMounted,
  intrinsicHeight,
  moduleKey,
  moduleTitle,
  onNavClick,
  scrollRef,
}) {
  if (!isMounted) {
    return <DeferredMountPlaceholder height={intrinsicHeight} />;
  }
  return (
    <Suspense fallback={<SectionFallback height={intrinsicHeight} />}>
      {enabled ? (
        <SectionComponent
          onNavClick={onNavClick}
          embedMode
          isMobileFeed
          scrollContainerRef={sectionId === 'education' ? scrollRef : undefined}
        />
      ) : (
        <DisabledModuleGate
          compact
          moduleId={moduleKey}
          moduleTitle={moduleTitle}
          onNavClick={onNavClick}
        />
      )}
    </Suspense>
  );
});

/**
 * Per-section visibility boundary isolating IntersectionObserver state updates to a single section.
 */
const FeedSectionVisibilityBoundary = React.memo(function FeedSectionVisibilityBoundary({
  sectionId,
  initialInView,
  visibilityListenersRef,
  children,
}) {
  const [isInView, setIsInView] = useState(initialInView);

  useEffect(() => {
    const map = visibilityListenersRef.current;
    map.set(sectionId, setIsInView);
    return () => {
      if (map.get(sectionId) === setIsInView) {
        map.delete(sectionId);
      }
    };
  }, [sectionId, visibilityListenersRef]);

  return (
    <SectionVisibilityProvider isInView={isInView}>
      {children}
    </SectionVisibilityProvider>
  );
});

/**
 * Single vertical scroll feed rendering all enabled sections with lazy mount
 * (260px viewport margin), IntersectionObserver scroll-spy, programmatic scroll
 * suppression, and post-hydration deep-link anchor settling.
 */
function MobileContinuousFeed({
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
  onOpenSiteInfo,
  onOpenLiveMetrics,
  onOpenAiRuntime,
  onOpenSecurityPosture,
  onOpenPlatformStack,
}) {
  const reducedMotion = useReducedMotion();
  const feedRef = useRef(null);
  const sectionNodesRef = useRef(new Map());
  const ratiosRef = useRef(new Map());
  const prefetchedSectionsRef = useRef(new Set());
  const lastSpyRef = useRef(initialTarget || 'home');
  const suppressTimerRef = useRef(null);
  const anchorLockRef = useRef(
    initialTarget && initialTarget !== 'home' ? initialTarget : null
  );

  // Only render ThankYouStrip on phones <= 767px (hidden on 768–900px via CSS)
  const [isCompactPhone, setIsCompactPhone] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 767 : true
  );
  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 767px)');
    if (!mq) return undefined;
    const update = () => setIsCompactPhone(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Always mount Home eagerly plus the initial deep-linked section
  const [mountedIds, setMountedIds] = useState(() => {
    const initial = new Set(['home']);
    if (initialTarget) initial.add(initialTarget);
    return initial;
  });

  // Per-section visibility setter registry (isolates offscreen pause updates without parent re-render)
  const visibilityListenersRef = useRef(new Map());

  const prefetchSectionOnce = useCallback((id) => {
    if (!id || prefetchedSectionsRef.current.has(id)) return;
    prefetchedSectionsRef.current.add(id);
    prefetchSectionData(id);
  }, []);

  const markMounted = useCallback((id) => {
    prefetchSectionOnce(id);
    setMountedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, [prefetchSectionOnce]);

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

      markMounted(id);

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
    [markMounted, reducedMotion, scrollRef, scrollToSectionId, suppressSpyRef]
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

  useEffect(() => {
    prefetchSectionOnce(initialTarget);
  }, [initialTarget, prefetchSectionOnce]);

  // Mount near-viewport sections cleanly + pause offscreen sections automatically
  useEffect(() => {
    const container = scrollRef?.current;
    if (!container || typeof IntersectionObserver === 'undefined') {
      sections.forEach((s) => markMounted(s.id));
      return undefined;
    }

    const lazyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute('data-section-id');
          if (!id) return;
          const visible = Boolean(entry.isIntersecting);
          entry.target.classList.toggle('mcf-is-offscreen', !visible);
          const notify = visibilityListenersRef.current.get(id);
          if (notify) {
            notify((prev) => (prev === visible ? prev : visible));
          }
          if (visible) {
            markMounted(id);
          }
        });
      },
      { root: container, rootMargin: '260px 0px', threshold: 0.01 }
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

  const totalChapters = useMemo(
    () => editorialSections.filter((sec) => Boolean(sec.numeral)).length,
    [editorialSections]
  );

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
          if (!item || item.id === 'home') return false;
          if (item.id === 'projects') return true;
          return i % 2 === 1;
        };

        const bandClass = isHero
          ? ' mcf-section--hero home-content'
          : isPaperBand(idx)
            ? ' wide-content mcf-section--paper'
            : ' wide-content';

        return (
          <React.Fragment key={sec.id}>
            <section
              id={sec.id}
              data-section-id={sec.id}
              ref={(el) => {
                if (el) sectionNodesRef.current.set(sec.id, el);
                else sectionNodesRef.current.delete(sec.id);
              }}
              aria-labelledby={isHero ? undefined : headingId}
              tabIndex={isHero ? -1 : undefined}
              className={`mcf-section${bandClass}`}
              style={{ '--mcf-intrinsic-h': `${intrinsicHeight}px` }}
            >
              {!isHero && sec.numeral && (
                <MobileSectionHeader
                  sectionId={sec.id}
                  numeral={sec.numeral}
                  totalChapters={totalChapters}
                  title={meta.title}
                  subtitle={meta.subtitle}
                  headingId={headingId}
                  scrollContainerRef={scrollRef}
                  onAnchorClick={(targetId) => {
                    haptic.light();
                    onNavClick?.(targetId);
                  }}
                />
              )}

              <div className="mcf-section-body">
                <FeedSectionVisibilityBoundary
                  sectionId={sec.id}
                  initialInView={sec.id === 'home' || sec.id === initialTarget}
                  visibilityListenersRef={visibilityListenersRef}
                >
                  <ErrorBoundary>
                    <MemoSectionBody
                      SectionComponent={SectionComponent}
                      sectionId={sec.id}
                      enabled={enabled}
                      isMounted={isMounted}
                      intrinsicHeight={intrinsicHeight}
                      moduleKey={sec.moduleKey}
                      moduleTitle={sec.moduleTitle}
                      onNavClick={onNavClick}
                      scrollRef={scrollRef}
                    />
                  </ErrorBoundary>
                </FeedSectionVisibilityBoundary>
              </div>
            </section>
            {sec.id === 'about' && <MobileProfileStatsStrip onNavClick={onNavClick} />}
          </React.Fragment>
        );
      })}

      {/* Mobile Global Reach DottedMap Band (lazy hydrated near footer) */}
      <LazyReachMapBand scrollRef={scrollRef} />

      {/* Mobile-only Obsidian Closing CTA (< 768px) */}
      {isCompactPhone && <ThankYouStrip />}

      {/* Mobile Obsidian Editorial Footer (React Bits Footer 8-inspired architecture) */}
      <footer className="mcf-dir-footer" aria-label="Portfolio directory footer">
        <div className="mcf-f8-top">
          <div className="mcf-f8-brand-col">
            <div className="mcf-f8-brand-head">
              <div className="mcf-f8-id">
                <span className="mcf-dir-badge">ST</span>
                <strong className="mcf-footer-brand">Sujith Thota</strong>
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
                <ArrowUp size={13} aria-hidden="true" />
              </m.button>
            </div>

            <p className="mcf-f8-bio">
              Data Science &amp; full-stack engineer crafting reliable AI pipelines and web interfaces built to scale.
            </p>

            <div className="mcf-f8-socials" role="group" aria-label="Social profiles">
              <a
                href="https://github.com/sujith1546"
                target="_blank"
                rel="noopener noreferrer"
                className="mcf-f8-social"
                aria-label="GitHub"
                title="GitHub"
              >
                <FaGithub size={15} aria-hidden="true" />
              </a>
              <a
                href="https://www.linkedin.com/in/thota-sujith-reddy-88a650275/"
                target="_blank"
                rel="noopener noreferrer"
                className="mcf-f8-social"
                aria-label="LinkedIn"
                title="LinkedIn"
              >
                <FaLinkedinIn size={14} aria-hidden="true" />
              </a>
              <a
                href="https://www.instagram.com/sujith_1546/"
                target="_blank"
                rel="noopener noreferrer"
                className="mcf-f8-social"
                aria-label="Instagram"
                title="Instagram"
              >
                <FaInstagram size={15} aria-hidden="true" />
              </a>
              <a
                href="mailto:sujithreddy1546@gmail.com"
                className="mcf-f8-social"
                aria-label="Email Sujith"
                title="Email"
              >
                <Mail size={14} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="mcf-f8-cols" role="navigation" aria-label="Footer directory">
            <div className="mcf-f8-col">
              <span className="mcf-f8-col-title">Explore</span>
              <div className="mcf-f8-list">
                {editorialSections.slice(0, 4).map((sec) => {
                  const label = sec.id === 'home' ? 'Overview' : (sec.id === 'about' ? 'About' : (sectionMeta[sec.id]?.title || sec.id));
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      className="mcf-f8-link"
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

            <div className="mcf-f8-col">
              <span className="mcf-f8-col-title">Journey</span>
              <div className="mcf-f8-list">
                {editorialSections.slice(4, 8).map((sec) => {
                  const rawTitle = sectionMeta[sec.id]?.title || sec.id;
                  const label = sec.id === 'certifications' ? 'Credentials' : rawTitle;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      className="mcf-f8-link"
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

            <div className="mcf-f8-col">
              <span className="mcf-f8-col-title">Connect</span>
              <div className="mcf-f8-list">
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => {
                    haptic.light();
                    onNavClick('contact');
                  }}
                >
                  <span>Contact</span>
                  <span className="mcf-f8-badge">Open</span>
                </button>
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-resume'))}
                >
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-chatbot'))}
                >
                  <span>Ask AI</span>
                </button>
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => onOpenGithub?.()}
                >
                  <span>GitHub</span>
                </button>
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-all-settings'))}
                >
                  <span>Settings</span>
                </button>
              </div>
            </div>

            <div className="mcf-f8-col">
              <span className="mcf-f8-col-title">Site Info</span>
              <div className="mcf-f8-list">
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => {
                    haptic.light();
                    if (onOpenSiteInfo) {
                      onOpenSiteInfo();
                    } else {
                      window.dispatchEvent(new CustomEvent('open-site-info'));
                    }
                  }}
                >
                  <span>Details</span>
                </button>
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => {
                    haptic.light();
                    if (onOpenLiveMetrics) {
                      onOpenLiveMetrics();
                    } else {
                      window.dispatchEvent(new CustomEvent('open-live-metrics'));
                    }
                  }}
                >
                  <span>Live Metrics</span>
                  <span className="mcf-f8-badge">Live</span>
                </button>
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => {
                    haptic.light();
                    if (onOpenAiRuntime) {
                      onOpenAiRuntime();
                    } else {
                      window.dispatchEvent(new CustomEvent('open-ai-runtime'));
                    }
                  }}
                >
                  <span>AI Runtime</span>
                </button>
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => {
                    haptic.light();
                    if (onOpenSecurityPosture) {
                      onOpenSecurityPosture();
                    } else {
                      window.dispatchEvent(new CustomEvent('open-security-posture'));
                    }
                  }}
                >
                  <span>Security</span>
                  <span className="mcf-f8-badge">Live</span>
                </button>
                <button
                  type="button"
                  className="mcf-f8-link"
                  onClick={() => {
                    haptic.light();
                    if (onOpenPlatformStack) {
                      onOpenPlatformStack();
                    } else {
                      window.dispatchEvent(new CustomEvent('open-platform-stack'));
                    }
                  }}
                >
                  <span>Platform</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Centered Hollow Outlined Faded Wordmark */}
        <div className="mcf-f8-watermark-wrap" aria-hidden="true">
          <div className="mcf-f8-watermark">SUJITH</div>
        </div>

        {/* Bottom Copyright & Utilities Strip */}
        <div className="mcf-dir-bottom tnum">
          <span>© {currentYear} Sujith Thota · VIT Vellore</span>
          <div className="mcf-f8-legal">
            <button
              type="button"
              className={`mcf-f8-meta-link${utilities?.copiedEmail ? ' is-copied' : ''}`}
              onClick={() => utilities?.handleCopyEmail?.()}
            >
              {utilities?.copiedEmail ? 'Copied' : 'Copy Email'}
            </button>
            <button
              type="button"
              className="mcf-f8-meta-link"
              onClick={() => utilities?.handleDownloadVCard?.()}
            >
              vCard
            </button>
            <button
              type="button"
              className="mcf-f8-meta-link"
              onClick={() => window.dispatchEvent(new CustomEvent('toggle-command-palette'))}
            >
              Search
            </button>
            <button
              type="button"
              className="mcf-f8-meta-link"
              onClick={() => window.dispatchEvent(new CustomEvent('open-admin-login'))}
            >
              Admin
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default React.memo(MobileContinuousFeed);
