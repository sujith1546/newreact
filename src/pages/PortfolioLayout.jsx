import React, { useState, useRef, useEffect, useLayoutEffect, Suspense, lazy, useCallback, useMemo } from 'react';
import { m, AnimatePresence, useMotionValue } from 'framer-motion';
import { FileText, Mail, Briefcase, Check, RefreshCw, Search, Menu, X as CloseIcon, ChevronDown } from 'lucide-react';
import { supabase, safeRemoveChannel } from '../lib/supabaseClient';
import { globalDataCache, fetchPromises } from '../hooks/useRealtimeData';
import { subscribeToRealtimeSync } from '../lib/broadcastSyncEngine';
import haptic from '../lib/haptics';
import { FaGithub } from 'react-icons/fa';
import DarkModeToggle from '../components/ui/DarkModeToggle';
import LazyEventWidget from '../components/common/LazyEventWidget';
import useStickyOpen from '../hooks/useStickyOpen';
import useMobilePortfolioUtilities from '../hooks/useMobilePortfolioUtilities';
import ErrorBoundary from '../components/ui/ErrorBoundary';

import { createPreloadable } from '../utils/preloadable';

export const sidebarLoader = createPreloadable(() => import('../components/layout/Sidebar'));
const Sidebar = sidebarLoader.Component;
const loadSidebar = sidebarLoader.load;
export const timezoneStatusLoader = createPreloadable(() => import('../components/widgets/TimezoneStatus'));
const TimezoneStatus = timezoneStatusLoader.Component;
const loadTimezoneStatus = timezoneStatusLoader.load;
// Start fetching critical desktop shell chunks immediately without pulling them into the mobile bundle
if (typeof window !== 'undefined' && window.innerWidth > 900) {
  loadSidebar();
  loadTimezoneStatus();
}
const WelcomeModal = lazy(() => import('../components/widgets/WelcomeModal'));
const ParticleCanvas = lazy(() => import('../components/layout/ParticleCanvas'));
const SectionSpotlight = lazy(() => import('../components/widgets/SectionSpotlight'));
const MobileNavDrawer = lazy(() => import('../components/mobile/MobileNavDrawer'));
const MobileGitHubSheet = lazy(() => import('../components/mobile/MobileGitHubSheet'));
const MobileSiteInfoSheet = lazy(() => import('../components/mobile/MobileSiteInfoSheet'));
const MobileLiveMetricsSheet = lazy(() => import('../components/mobile/MobileLiveMetricsSheet'));
const MobileAIRuntimeSheet = lazy(() => import('../components/mobile/MobileAIRuntimeSheet'));
const AdvancedProfile = lazy(() => import('../components/widgets/AdvancedProfile'));
const MobileStatusPanel = lazy(() => import('../components/widgets/MobileStatusPanel'));
const ResumeQuickLook = lazy(() => import('../components/widgets/ResumeQuickLook'));

import Home from './Home';
const About = lazy(() => import('./About'));
const Skills = lazy(() => import('./Skills'));
const Projects = lazy(() => import('./Projects'));
const Education = lazy(() => import('./Education'));
const Experience = lazy(() => import('./Experience'));
const Certifications = lazy(() => import('./Certifications'));
const Moments = lazy(() => import('./Moments'));
const Contact = lazy(() => import('./Contact'));
const MobileSecurityPostureSheet = lazy(() => import('../components/mobile/MobileSecurityPostureSheet'));
const MobilePlatformStackSheet = lazy(() => import('../components/mobile/MobilePlatformStackSheet'));
import DisabledModuleGate from '../components/common/DisabledModuleGate';
import useModuleStatus from '../hooks/useModuleStatus';
import { useTheme } from '../context/ThemeContext';
import { usePersona } from '../context/PersonaContext';
import { useIsland } from '../context/IslandContext';
import { trackPageView } from '../lib/analyticsTracker';
import MobileContinuousFeed from '../components/mobile/MobileContinuousFeed';
import ViewSwitchVeil from '../components/common/ViewSwitchVeil';
import { ViewportContext, MOBILE_QUERY } from '../context/ViewportContext';
import { SPRINGS, DURATIONS, useReducedMotion } from '../styles/motion';
import { useLocation, useNavigate } from 'react-router-dom';

const loadChatBot = () => import('../components/widgets/ChatBot');
const loadCommandPalette = () => import('../components/widgets/CommandPalette');
const loadSettingsSidebar = () => import('../components/ui/SettingsSidebar');

const SECTIONS_DEF = [
  { id: 'home', Component: Home },
  { id: 'about', Component: About },
  { id: 'skills', Component: Skills },
  { id: 'projects', Component: Projects },
  { id: 'education', Component: Education },
  { id: 'experience', Component: Experience, moduleKey: 'experience', moduleTitle: 'Experience & Timeline' },
  { id: 'certifications', Component: Certifications, moduleKey: 'certifications', moduleTitle: 'Certifications & Awards' },
  { id: 'moments', Component: Moments },
  { id: 'contact', Component: Contact },
];

const SECTION_LABELS = {
  home: null,
  about: 'About Me',
  skills: 'Skills',
  projects: 'Projects',
  education: 'Education',
  experience: 'Experience',
  certifications: 'Certifications',
  moments: 'Moments',
  contact: 'Contact',
};

const SECTION_HEADERS = {
  home: {
    title: 'Home',
    subtitle: 'Data Science Specialist & Full-Stack Developer',
  },
  about: {
    title: 'About Me',
    subtitle: 'Passionate developer crafting intelligent digital experiences',
  },
  skills: {
    title: 'Skills',
    subtitle: 'Technical competencies and proficiency levels',
  },
  projects: {
    title: 'Projects',
    subtitle: 'Showcase of intelligent digital applications & systems',
  },
  education: {
    title: 'Education',
    subtitle: 'My academic journey — from foundation to university',
  },
  experience: {
    title: 'Experience',
    subtitle: 'Professional background, internships, and project roles',
  },
  certifications: {
    title: 'Certifications',
    subtitle: 'Verified technical achievements and credentials',
  },
  moments: {
    title: 'Moments',
    subtitle: 'My life in snapshots — milestones, travel & memories',
  },
  contact: {
    title: 'Contact',
    subtitle: 'Get in touch for opportunities, projects, or collaboration',
  },
};

const NAV_DURATION = 0.45;
const NAV_EASE = [0.22, 1, 0.36, 1];
const PROGRESS_DURATION = NAV_DURATION * 0.8;

// Phase A: wait before swapping behind the closed iris (~650ms close + mid-fill ring).
const SWITCH_SWAP_AT = 950;

// All timings below are relative to the moment of the swap.
const AFTER_SWAP = {
  ready: 750,          // ring complete (~1700ms total): content fades out
  open: 800,           // iris starts opening (~1750ms total)
  reveal: 1000,        // staggered reveal starts (~1950ms total)
  veilGone: 1450,      // iris fully open: unmount overlay (~2400ms total)
  idle: 1570,          // reveal finished: mount particles (~2520ms total)
  analyticsReset: 2650,
};

const mobilePageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

/**
 * Isolated mobile header breadcrumb component so scroll-spy section updates
 * never trigger re-renders across PortfolioLayout or MobileContinuousFeed.
 */
const MobileHeaderBreadcrumb = React.memo(function MobileHeaderBreadcrumb({
  isMobile,
  routeSection,
  initialMobileSection,
  allPages,
  reducedMotion,
  onOpenNav,
}) {
  const [mobileSection, setMobileSection] = useState(initialMobileSection);

  useEffect(() => {
    if (!isMobile) return undefined;
    const onSectionChange = (e) => {
      if (e?.detail) setMobileSection(e.detail);
    };
    window.addEventListener('mcf-active-section', onSectionChange);
    return () => window.removeEventListener('mcf-active-section', onSectionChange);
  }, [isMobile]);

  const displayedSection = isMobile ? mobileSection : routeSection;

  return (
    <div className="mh-title-wrap">
      <button
        type="button"
        className="mh-breadcrumb-btn"
        onClick={onOpenNav}
        aria-label="Open section navigation menu"
      >
        <AnimatePresence mode="wait">
          {displayedSection === 'home' ? (
            <m.div
              key="name"
              className="mh-name"
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -7 }}
              transition={reducedMotion ? { duration: 0.01 } : { duration: DURATIONS.fast, ease: NAV_EASE }}
            >
              <span className="mh-name-main">Sujith Thota</span>
              <span className="mh-name-sub">
                Overview
                <ChevronDown size={10} aria-hidden="true" />
              </span>
            </m.div>
          ) : (
            <m.div
              key={displayedSection}
              className="mh-section-label-pill"
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -7 }}
              transition={reducedMotion ? { duration: 0.01 } : { duration: DURATIONS.fast, ease: NAV_EASE }}
            >
              <span className="mh-sec-idx tnum">
                {String(Math.max(1, allPages.indexOf(displayedSection))).padStart(2, '0')}
              </span>
              <span className="mh-section-label">{SECTION_LABELS[displayedSection]}</span>
              <ChevronDown size={12} className="mh-sec-chev" aria-hidden="true" />
            </m.div>
          )}
        </AnimatePresence>
      </button>
    </div>
  );
});

export default function PortfolioLayout() {
  const { isModuleEnabled } = useModuleStatus();
  const { getSectionOrder } = usePersona();
  const location = useLocation();
  const navigate = useNavigate();

  // Memoize section lists cleanly so scroll listeners/callbacks keep stable references
  const SECTIONS = useMemo(() => getSectionOrder(SECTIONS_DEF), [getSectionOrder]);
  const ALL_PAGES = useMemo(() => SECTIONS.map((s) => s.id), [SECTIONS]);

  const getSectionFromPath = (path) => {
    const cleanPath = path.replace(/^\//, '');
    return cleanPath || 'home';
  };
  const routeSection = getSectionFromPath(location.pathname);

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia(MOBILE_QUERY).matches
      : false
  );
  const [viewSwitchTarget, setViewSwitchTarget] = useState(null); // null | 'desktop' | 'mobile'
  const [switchPhase, setSwitchPhase] = useState('closing'); // 'closing' | 'ready' | 'opening'
  const [switchRunId, setSwitchRunId] = useState(0);
  const [switchStartClosed, setSwitchStartClosed] = useState(false);
  const [switchAnnouncement, setSwitchAnnouncement] = useState('');
  const [revealPhase, setRevealPhase] = useState('idle'); // 'idle' | 'hidden' | 'revealing'
  const [showParticles, setShowParticles] = useState(true);
  const reducedMotion = useReducedMotion();
  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;
  const viewSwitchTargetRef = useRef(viewSwitchTarget);
  viewSwitchTargetRef.current = viewSwitchTarget;
  const switchPhaseRef = useRef(switchPhase);
  switchPhaseRef.current = switchPhase;
  const committedWidthRef = useRef(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const routeSectionRef = useRef(routeSection);
  routeSectionRef.current = routeSection;
  const switchDebounceRef = useRef(null);
  const switchTimersRef = useRef([]);
  const analyticsResetTimerRef = useRef(null);
  const switchGenRef = useRef(0);
  const suppressAnalyticsRef = useRef(false);
  const initialMobileTargetRef = useRef(
    (typeof window !== 'undefined' && window.matchMedia?.(MOBILE_QUERY).matches) &&
      SECTIONS_DEF.some(s => s.id === routeSection)
      ? routeSection
      : 'home'
  );
  const mobileActiveSectionRef = useRef(initialMobileTargetRef.current);
  const [scrollRequest, setScrollRequest] = useState(null);
  const suppressSpyRef = useRef(false);
  const mobileScrollScale = useMotionValue(0);

  const viewportCtxValue = useMemo(
    () => ({ isMobile, viewSwitchTarget }),
    [isMobile, viewSwitchTarget]
  );

  const activeSection = isMobile ? mobileActiveSectionRef.current : routeSection;

  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);
  const [isGithubSheetOpen, setIsGithubSheetOpen] = useState(false);
  const [isSiteInfoOpen, setIsSiteInfoOpen] = useState(false);
  const [isLiveMetricsOpen, setIsLiveMetricsOpen] = useState(false);
  const [isAiRuntimeOpen, setIsAiRuntimeOpen] = useState(false);
  const [isSecurityPostureOpen, setIsSecurityPostureOpen] = useState(false);
  const [isPlatformStackOpen, setIsPlatformStackOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileResumeOpen, setIsMobileResumeOpen] = useState(false);

  const mountStatus = useStickyOpen(isStatusOpen);
  const mountNavDrawer = useStickyOpen(isNavDrawerOpen);
  const mountGithub = useStickyOpen(isGithubSheetOpen);
  const mountSiteInfo = useStickyOpen(isSiteInfoOpen);
  const mountLiveMetrics = useStickyOpen(isLiveMetricsOpen);
  const mountAiRuntime = useStickyOpen(isAiRuntimeOpen);
  const mountSecurityPosture = useStickyOpen(isSecurityPostureOpen);
  const mountPlatformStack = useStickyOpen(isPlatformStackOpen);
  const mountProfile = useStickyOpen(isProfileOpen);

  const [shouldLoadWelcome] = useState(() => {
    try {
      return localStorage.getItem('welcome_dismissed_forever') !== 'true';
    } catch {
      return true;
    }
  });

  const mobileUtilities = useMobilePortfolioUtilities();
  const { triggerIsland } = useIsland();
  const { playSound } = useTheme();
  const [slideDirection, setSlideDirection] = useState(0);
  const [isNavActive, setIsNavActive] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [spotlightSection, setSpotlightSection] = useState(null);
  const [spotlightKeyword, setSpotlightKeyword] = useState('');
  const scrollRef = useRef(null);
  const navTimerRef = useRef(null);
  const analyticsTimerRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  // ── Public Realtime Sync & Zero-Re-Render Pull-To-Refresh Refs ──
  const [liveNotification, setLiveNotification] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showPullUi, setShowPullUi] = useState(false);
  const pullDistRef = useRef(0);
  const ptrPillRef = useRef(null);
  const ptrCircleRef = useRef(null);
  const ptrSvgRef = useRef(null);
  const ptrLabelRef = useRef(null);
  const touchStartY = useRef(0);
  const isPullingRef = useRef(false);

  // 1. Inter-Tab & Supabase Realtime Listener for Visitors
  useEffect(() => {
    let cancelled = false;
    let channel = null;

    const timerId = setTimeout(() => {
      if (cancelled) return;
      const channelName = `public_portfolio_realtime_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      channel = supabase
        .channel(channelName)
        .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
          const table = payload.table || 'content';
          const label = table.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
          haptic.medium();
          window.dispatchEvent(new CustomEvent('pcms_sync_event', {
            detail: { label, message: `${label} synchronized via cloud` }
          }));
          // Soft purge caches
          Object.keys(globalDataCache).forEach((k) => delete globalDataCache[k]);
          Object.keys(fetchPromises).forEach((k) => delete fetchPromises[k]);
          window.dispatchEvent(new CustomEvent('pcms_force_refresh'));
        })
        .subscribe();
    }, 50);

    const unsubscribeBroadcast = subscribeToRealtimeSync((syncMsg) => {
      const table = syncMsg.table || 'content';
      const label = table.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
      haptic.success();
      window.dispatchEvent(new CustomEvent('pcms_sync_event', {
        detail: { label, message: `P2P sync (~${syncMsg.pingMs || 1}ms)` }
      }));
      Object.keys(globalDataCache).forEach((k) => delete globalDataCache[k]);
      Object.keys(fetchPromises).forEach((k) => delete fetchPromises[k]);
      window.dispatchEvent(new CustomEvent('pcms_force_refresh'));
    });

    return () => {
      cancelled = true;
      clearTimeout(timerId);
      if (channel) safeRemoveChannel(channel);
      if (typeof unsubscribeBroadcast === 'function') unsubscribeBroadcast();
    };
  }, []);

  // Auto-dismiss live notification toast after 5s
  useEffect(() => {
    if (liveNotification) {
      const timer = setTimeout(() => setLiveNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [liveNotification]);

  // 2. In-Memory Soft Refresh Handler
  const handleSoftRefresh = useCallback(() => {
    haptic.medium();
    setIsRefreshing(true);
    Object.keys(globalDataCache).forEach((k) => delete globalDataCache[k]);
    Object.keys(fetchPromises).forEach((k) => delete fetchPromises[k]);
    window.dispatchEvent(new CustomEvent('pcms_force_refresh'));
    setTimeout(() => {
      setIsRefreshing(false);
      haptic.success();
    }, 600);
  }, []);

  // 3. Zero-Re-Render Liquid Touch Pull-To-Refresh Handlers
  const updatePullDom = (damped, refreshing) => {
    const progress = refreshing ? 1 : Math.min(1, damped / 55);
    const ready = damped >= 55 || refreshing;
    const circumference = 2 * Math.PI * 6;
    const dashOffset = circumference * (1 - progress);
    const yShift = refreshing ? 4 : Math.min(28, damped * 0.42);
    const stretchY = refreshing ? 1 : 0.88 + progress * 0.18;
    const scaleX = refreshing ? 1 : 1.06 - progress * 0.08;
    const rotateDeg = refreshing ? 0 : Math.round(progress * 220);

    if (ptrPillRef.current) {
      ptrPillRef.current.classList.toggle('is-ready', Boolean(ready));
      ptrPillRef.current.style.opacity = String(Math.max(0.25, progress));
      ptrPillRef.current.style.transform = `translate3d(0, ${yShift}px, 0) scale(${scaleX}, ${stretchY})`;
    }
    if (ptrSvgRef.current) {
      ptrSvgRef.current.style.transform = refreshing ? '' : `rotate(${rotateDeg}deg)`;
    }
    if (ptrCircleRef.current) {
      ptrCircleRef.current.style.strokeDashoffset = String(refreshing ? circumference * 0.35 : dashOffset);
    }
    if (ptrLabelRef.current) {
      ptrLabelRef.current.textContent = refreshing ? 'Syncing…' : ready ? 'Release to sync' : 'Pull to refresh';
    }
  };

  const handlePullTouchStart = useCallback((e) => {
    if (!isMobile) return;
    const top = typeof window !== 'undefined' ? (window.scrollY || document.documentElement.scrollTop || 0) : 0;
    if (top <= 2 && e.touches.length === 1) {
      touchStartY.current = e.touches[0].clientY;
      pullDistRef.current = 0;
      isPullingRef.current = true;
    } else {
      isPullingRef.current = false;
      pullDistRef.current = 0;
    }
  }, [isMobile]);

  const handlePullTouchMove = useCallback((e) => {
    if (!isMobile || !isPullingRef.current) return;
    const currentY = e.touches[0].clientY;
    const dy = currentY - touchStartY.current;
    const top = typeof window !== 'undefined' ? (window.scrollY || document.documentElement.scrollTop || 0) : 0;
    if (dy > 0 && top <= 2) {
      const damped = Math.min(80, dy * 0.45);
      pullDistRef.current = damped;
      if (damped > 2) {
        setShowPullUi((prev) => (prev ? prev : true));
        updatePullDom(damped, false);
      }
    } else if (pullDistRef.current > 0 || dy < -4) {
      // User switched to normal scrolling — immediately abort pull-to-refresh state
      pullDistRef.current = 0;
      isPullingRef.current = false;
      setShowPullUi(false);
    }
  }, [isMobile]);

  const handlePullTouchEnd = useCallback(() => {
    if (!isMobile || !isPullingRef.current) return;
    const dist = pullDistRef.current;
    pullDistRef.current = 0;
    isPullingRef.current = false;
    setShowPullUi(false);
    if (dist >= 55) {
      handleSoftRefresh();
    }
  }, [isMobile, handleSoftRefresh]);

  const handlePullTouchCancel = useCallback(() => {
    if (!isPullingRef.current && pullDistRef.current === 0) return;
    pullDistRef.current = 0;
    isPullingRef.current = false;
    setShowPullUi(false);
  }, []);

  // Cursor glow effect (desktop only with rAF throttling)
  useEffect(() => {
    if (isMobile) return;
    let rafId = null;
    const handleMouseMove = (e) => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--cursor-x', `${e.clientX}px`);
        document.documentElement.style.setProperty('--cursor-y', `${e.clientY}px`);
        rafId = null;
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isMobile]);

  // Scroll progress: desktop tracks .main-content via state; mobile tracks native window scroll via MotionValue
  useEffect(() => {
    if (isMobile) {
      const handleWindowScroll = () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
        const scrollHeight = document.documentElement.scrollHeight || 0;
        const clientHeight = window.innerHeight || 0;
        const total = scrollHeight - clientHeight;
        const ratio = total > 0 ? Math.max(0, Math.min(1, scrollTop / total)) : 0;
        mobileScrollScale.set(ratio);
      };
      handleWindowScroll();
      window.addEventListener('scroll', handleWindowScroll, { passive: true });
      window.addEventListener('resize', handleWindowScroll, { passive: true });
      const vv = window.visualViewport;
      vv?.addEventListener('resize', handleWindowScroll, { passive: true });
      return () => {
        window.removeEventListener('scroll', handleWindowScroll);
        window.removeEventListener('resize', handleWindowScroll);
        vv?.removeEventListener('resize', handleWindowScroll);
      };
    }

    const el = scrollRef.current;
    if (!el) return undefined;
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const total = scrollHeight - clientHeight;
      const ratio = total > 0 ? Math.max(0, Math.min(1, scrollTop / total)) : 0;
      setScrollProgress(ratio);
    };
    handleScroll();
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [isMobile, routeSection, mobileScrollScale]);

  // Keep html[data-view] synced to the committed mode so desktop zoom only flips behind the closed iris
  useLayoutEffect(() => {
    document.documentElement.dataset.view = isMobile ? 'mobile' : 'desktop';
  }, [isMobile]);

  // ── Single-source matchMedia + resize listener with Iris + Progress Ring switch engine ──
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(MOBILE_QUERY);

    const clearSwitchTimers = () => {
      switchTimersRef.current.forEach((id) => clearTimeout(id));
      switchTimersRef.current = [];
    };

    const scheduleTimer = (fn, ms) => {
      const id = setTimeout(fn, ms);
      switchTimersRef.current.push(id);
      return id;
    };

    const scheduleAnalyticsReset = (ms) => {
      clearTimeout(analyticsResetTimerRef.current);
      analyticsResetTimerRef.current = setTimeout(() => {
        suppressAnalyticsRef.current = false;
      }, ms);
    };

    const closeOpenOverlays = () => {
      setIsStatusOpen(false);
      setIsNavDrawerOpen(false);
      setIsGithubSheetOpen(false);
      setIsSiteInfoOpen(false);
      setIsLiveMetricsOpen(false);
      setIsAiRuntimeOpen(false);
      setIsSecurityPostureOpen(false);
      setIsPlatformStackOpen(false);
      setIsProfileOpen(false);
      setIsMobileResumeOpen(false);
      window.dispatchEvent(new CustomEvent('viewport-mode-switching'));
    };

    const syncSectionHandoff = (nextIsMobile) => {
      if (nextIsMobile) {
        const target = SECTIONS_DEF.some((s) => s.id === routeSectionRef.current)
          ? routeSectionRef.current
          : 'home';
        initialMobileTargetRef.current = target;
        mobileActiveSectionRef.current = target;
        setScrollRequest({ id: target, mode: 'instant', seq: Date.now() });
        window.dispatchEvent(new CustomEvent('mcf-active-section', { detail: target }));
      } else {
        const target = SECTIONS_DEF.some((s) => s.id === mobileActiveSectionRef.current)
          ? mobileActiveSectionRef.current
          : 'home';
        if (target !== routeSectionRef.current) {
          navigate(`/${target}`, { replace: true });
        }
      }
    };

    const restoreFocusAfterSwitch = () => {
      requestAnimationFrame(() => {
        const heading = scrollRef.current?.querySelector('h1, h2, [role="heading"]');
        const target = heading || scrollRef.current;
        if (target && typeof target.focus === 'function') {
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          target.setAttribute('data-vs-focus', 'true');
          const onBlur = () => target.removeAttribute('data-vs-focus');
          target.addEventListener('blur', onBlur, { once: true });
          target.focus({ preventScroll: true });
        }
      });
    };

    const isAbruptViewportJump = (width, nextIsMobile) => {
      const widthDelta = Math.abs(width - committedWidthRef.current);
      return (
        widthDelta > 160 ||
        (nextIsMobile && width < 680) ||
        (!nextIsMobile && width >= 1100)
      );
    };

    const runSwitch = async (nextIsMobile, startClosed = false) => {
      const gen = ++switchGenRef.current;
      clearSwitchTimers();
      const targetMode = nextIsMobile ? 'mobile' : 'desktop';

      // Close any open modal/drawer cleanly before transition
      closeOpenOverlays();

      // Reduced motion: instant atomic swap with zero iris, ring, or stagger
      if (reducedMotionRef.current) {
        suppressAnalyticsRef.current = true;
        syncSectionHandoff(nextIsMobile);
        isMobileRef.current = nextIsMobile;
        committedWidthRef.current = window.innerWidth;
        viewSwitchTargetRef.current = null;
        switchPhaseRef.current = 'idle';
        setIsMobile(nextIsMobile);
        setViewSwitchTarget(null);
        setRevealPhase('idle');
        setShowParticles(true);
        setSwitchAnnouncement(`Switched to ${targetMode} view`);
        restoreFocusAfterSwitch();
        scheduleAnalyticsReset(AFTER_SWAP.analyticsReset);
        return;
      }

      // Pause particles & start iris (instant closed cover on abrupt DevTools jumps,
      // smooth closing iris on normal drags across 900px)
      viewSwitchTargetRef.current = targetMode;
      switchPhaseRef.current = 'closing';
      setShowParticles(false);
      setSwitchAnnouncement('');
      setSwitchStartClosed(startClosed);
      setSwitchRunId((id) => id + 1);
      setSwitchPhase('closing');
      setViewSwitchTarget(targetMode);

      // Abrupt jump (startClosed): ring starts at 0.08s and finishes at 1.23s
      // Normal drag: iris closes by 0.65s, ring starts at 0.55s and finishes at 1.70s
      const swapDelay = startClosed ? 420 : SWITCH_SWAP_AT;
      const readyDelay = startClosed ? 810 : AFTER_SWAP.ready;
      const openDelay = startClosed ? 860 : AFTER_SWAP.open;
      const revealDelay = startClosed ? 1060 : AFTER_SWAP.reveal;
      const veilGoneDelay = startClosed ? 1510 : AFTER_SWAP.veilGone;
      const idleDelay = startClosed ? 1630 : AFTER_SWAP.idle;

      // Warm up desktop Sidebar chunk in parallel behind the iris (bounded to swapDelay)
      let warmupTimeoutId = null;
      const sidebarWarmup = !nextIsMobile
        ? Promise.race([
            loadSidebar().catch(() => {}),
            new Promise((resolve) => {
              warmupTimeoutId = scheduleTimer(resolve, swapDelay);
            }),
          ]).finally(() => {
            if (warmupTimeoutId !== null) clearTimeout(warmupTimeoutId);
          })
        : Promise.resolve();

      // Phase A: wait for iris cover + Sidebar warmup
      await Promise.all([
        new Promise((resolve) => scheduleTimer(resolve, swapDelay)),
        sidebarWarmup,
      ]);

      if (switchGenRef.current !== gen) return;

      // Phase B: swap behind the fully closed iris
      suppressAnalyticsRef.current = true;
      syncSectionHandoff(nextIsMobile);
      isMobileRef.current = nextIsMobile;
      committedWidthRef.current = window.innerWidth;
      setRevealPhase('hidden');
      setIsMobile(nextIsMobile);
      setSwitchAnnouncement(`Switched to ${targetMode} view`);
      scheduleAnalyticsReset(startClosed ? 2150 : AFTER_SWAP.analyticsReset);

      // Phase C: ring completes -> iris opens -> staggered reveal -> overlay unmounts
      scheduleTimer(() => {
        if (switchGenRef.current !== gen) return;
        switchPhaseRef.current = 'ready';
        setSwitchPhase('ready');
      }, readyDelay);

      scheduleTimer(() => {
        if (switchGenRef.current !== gen) return;
        switchPhaseRef.current = 'opening';
        setSwitchPhase('opening');
      }, openDelay);

      scheduleTimer(() => {
        if (switchGenRef.current !== gen) return;
        setRevealPhase('revealing');
        restoreFocusAfterSwitch();
      }, revealDelay);

      scheduleTimer(() => {
        if (switchGenRef.current !== gen) return;
        viewSwitchTargetRef.current = null;
        switchPhaseRef.current = 'idle';
        setViewSwitchTarget(null);
      }, veilGoneDelay);

      // Phase D: back to idle, mount particles
      scheduleTimer(() => {
        if (switchGenRef.current !== gen) return;
        setRevealPhase('idle');
        setShowParticles(true);
      }, idleDelay);
    };

    const getNowIsMobile = () => mq.matches;

    const handleViewportCheck = () => {
      const width = window.innerWidth;
      const nextIsMobile = getNowIsMobile();
      const targetIsMobile = viewSwitchTargetRef.current
        ? viewSwitchTargetRef.current === 'mobile'
        : isMobileRef.current;

      // Viewport matches current idle mode (or in-flight switch target): keep state/transition intact
      if (nextIsMobile === targetIsMobile) {
        clearTimeout(switchDebounceRef.current);
        if (!viewSwitchTargetRef.current) {
          committedWidthRef.current = width;
        }
        return;
      }

      clearTimeout(switchDebounceRef.current);
      const isAbruptJump = isAbruptViewportJump(width, nextIsMobile);

      // First crossing when idle: start immediately at 0ms
      if (!viewSwitchTargetRef.current && nextIsMobile !== isMobileRef.current) {
        runSwitch(nextIsMobile, isAbruptJump);
        return;
      }

      // Mid-switch reversal/dragging: short 70ms debounce avoids jitter loops
      switchDebounceRef.current = setTimeout(() => {
        const latestWidth = window.innerWidth;
        const latestIsMobile = getNowIsMobile();
        if (latestIsMobile === isMobileRef.current) {
          committedWidthRef.current = latestWidth;
          if (viewSwitchTargetRef.current && switchPhaseRef.current !== 'opening') {
            const gen = ++switchGenRef.current;
            clearSwitchTimers();
            switchPhaseRef.current = 'opening';
            setSwitchPhase('opening');
            setRevealPhase('revealing');
            scheduleTimer(() => {
              if (switchGenRef.current !== gen) return;
              viewSwitchTargetRef.current = null;
              setViewSwitchTarget(null);
              setRevealPhase('idle');
              setShowParticles(true);
            }, 680);
            if (suppressAnalyticsRef.current) {
              scheduleAnalyticsReset(800);
            }
          } else {
            setRevealPhase('idle');
            setShowParticles(true);
          }
          return;
        }
        runSwitch(latestIsMobile, isAbruptViewportJump(latestWidth, latestIsMobile));
      }, 70);
    };

    mq.addEventListener('change', handleViewportCheck);
    window.addEventListener('resize', handleViewportCheck, { passive: true });
    return () => {
      mq.removeEventListener('change', handleViewportCheck);
      window.removeEventListener('resize', handleViewportCheck);
      clearTimeout(switchDebounceRef.current);
      clearTimeout(analyticsResetTimerRef.current);
      clearSwitchTimers();
      ++switchGenRef.current;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  useEffect(() => {
    if (location.pathname === '/') {
      if (isMobile) {
        window.history.replaceState({ section: 'home' }, '', '/home');
      } else {
        navigate('/home', { replace: true });
      }
    }
  }, [location.pathname, navigate, isMobile]);

  useEffect(() => {
    if (!isMobile && !suppressAnalyticsRef.current) {
      trackPageView(`/${routeSection}`);
    }
  }, [isMobile, routeSection]);

  useEffect(() => {
    if (!isMobile) return undefined;
    const scheduleTrack = (sectionId) => {
      if (suppressAnalyticsRef.current) return;
      clearTimeout(analyticsTimerRef.current);
      analyticsTimerRef.current = setTimeout(() => {
        if (!suppressAnalyticsRef.current) {
          trackPageView(`/${sectionId}`);
        }
      }, 1500);
    };
    scheduleTrack(mobileActiveSectionRef.current);
    const onSec = (e) => {
      if (e?.detail) scheduleTrack(e.detail);
    };
    window.addEventListener('mcf-active-section', onSec);
    return () => {
      clearTimeout(analyticsTimerRef.current);
      window.removeEventListener('mcf-active-section', onSec);
    };
  }, [isMobile]);

  // Browser back/forward inside mobile continuous feed
  useEffect(() => {
    if (!isMobile) return;
    const onPopState = () => {
      if (typeof window.__mcfIgnorePopUntil === 'number' && Date.now() < window.__mcfIgnorePopUntil) {
        return;
      }
      const next = getSectionFromPath(window.location.pathname);
      if (SECTIONS.some(s => s.id === next)) {
        mobileActiveSectionRef.current = next;
        window.dispatchEvent(new CustomEvent('mcf-active-section', { detail: next }));
        setScrollRequest({ id: next, mode: 'pop', seq: Date.now() });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isMobile, SECTIONS]);

  const handleSpyChange = useCallback((sectionId) => {
    if (mobileActiveSectionRef.current === sectionId) return;
    mobileActiveSectionRef.current = sectionId;
    window.dispatchEvent(new CustomEvent('mcf-active-section', { detail: sectionId }));
    const targetPath = `/${sectionId}`;
    if (window.location.pathname !== targetPath) {
      window.history.replaceState({ section: sectionId }, '', targetPath);
    }
  }, []);

  const handleNavClick = useCallback((id) => {
    if (isMobile) {
      if (!ALL_PAGES.includes(id)) return;
      mobileActiveSectionRef.current = id;
      window.dispatchEvent(new CustomEvent('mcf-active-section', { detail: id }));
      const targetPath = `/${id}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ section: id }, '', targetPath);
      }
      setScrollRequest({ id, mode: 'push', seq: Date.now() });
      return;
    }

    if (id === routeSection) return;

    const curIdx = ALL_PAGES.indexOf(routeSection);
    const nextIdx = ALL_PAGES.indexOf(id);
    const dir = (curIdx !== -1 && nextIdx !== -1)
      ? (nextIdx > curIdx ? 1 : -1)
      : 0;

    setSlideDirection(dir);
    setIsNavActive(true);

    const targetPath = `/${id}`;
    navigate(targetPath);

    if (scrollRef.current) scrollRef.current.scrollTo({ top: 0, behavior: 'auto' });

    clearTimeout(navTimerRef.current);
    navTimerRef.current = setTimeout(() => setIsNavActive(false), 500);
  }, [isMobile, routeSection, ALL_PAGES, navigate]);

  const handleNavClickRef = useRef(handleNavClick);
  handleNavClickRef.current = handleNavClick;

  useEffect(() => {
    const onNavigate = (e) => {
      const { section, highlight } = e.detail || {};
      if (section) {
        if (section !== 'resume') handleNavClickRef.current(section);
        if (highlight) {
          const kw = e.detail?.keyword || '';
          setSpotlightSection(null);
          setSpotlightKeyword('');
          setTimeout(() => {
            setSpotlightSection(section);
            setSpotlightKeyword(kw);
          }, 150);
        }
      }
    };
    const onOpenNav = () => setIsNavDrawerOpen(true);
    const onOpenGithub = () => setIsGithubSheetOpen(true);
    const onOpenSiteInfo = () => setIsSiteInfoOpen(true);
    const onOpenLiveMetrics = () => setIsLiveMetricsOpen(true);
    const onOpenAiRuntime = () => setIsAiRuntimeOpen(true);
    const onOpenSecurityPosture = () => setIsSecurityPostureOpen(true);
    const onOpenPlatformStack = () => setIsPlatformStackOpen(true);
    const onOpenProfile = () => setIsProfileOpen(true);
    const onOpenResume = () => {
      if (isMobileRef.current) setIsMobileResumeOpen(true);
    };

    window.addEventListener('navigate-section', onNavigate);
    window.addEventListener('open-mobile-nav', onOpenNav);
    window.addEventListener('open-mobile-github', onOpenGithub);
    window.addEventListener('open-site-info', onOpenSiteInfo);
    window.addEventListener('open-live-metrics', onOpenLiveMetrics);
    window.addEventListener('open-ai-runtime', onOpenAiRuntime);
    window.addEventListener('open-security-posture', onOpenSecurityPosture);
    window.addEventListener('open-platform-stack', onOpenPlatformStack);
    window.addEventListener('open-mobile-profile', onOpenProfile);
    window.addEventListener('open-resume', onOpenResume);
    return () => {
      window.removeEventListener('navigate-section', onNavigate);
      window.removeEventListener('open-mobile-nav', onOpenNav);
      window.removeEventListener('open-mobile-github', onOpenGithub);
      window.removeEventListener('open-site-info', onOpenSiteInfo);
      window.removeEventListener('open-live-metrics', onOpenLiveMetrics);
      window.removeEventListener('open-ai-runtime', onOpenAiRuntime);
      window.removeEventListener('open-security-posture', onOpenSecurityPosture);
      window.removeEventListener('open-platform-stack', onOpenPlatformStack);
      window.removeEventListener('open-mobile-profile', onOpenProfile);
      window.removeEventListener('open-resume', onOpenResume);
    };
  }, []);

  const handleCopyEmail = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText('sujithreddy1546@gmail.com').catch(() => { });
    }
    try {
      import('../utils/conversionTracker').then(({ trackRecruiterIntent }) => {
        trackRecruiterIntent('email_copy', 'Recruiter copied contact email');
      });
    } catch (_) {}
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 2000);
  };

  const ctaMap = {
    home: { label: 'Hire Me', icon: Briefcase, action: () => handleNavClick('contact'), style: 'accent' },
    about: { label: 'Resume', icon: FileText, action: () => window.dispatchEvent(new CustomEvent('open-resume')), style: 'ghost' },
    skills: { label: 'Resume', icon: FileText, action: () => window.dispatchEvent(new CustomEvent('open-resume')), style: 'ghost' },
    projects: { label: 'GitHub', icon: FaGithub, action: () => window.open('https://github.com/sujith1546', '_blank'), style: 'ghost' },
    education: { label: 'Resume', icon: FileText, action: () => window.dispatchEvent(new CustomEvent('open-resume')), style: 'ghost' },
    experience: { label: 'Resume', icon: FileText, action: () => window.dispatchEvent(new CustomEvent('open-resume')), style: 'ghost' },
    certifications: { label: 'Resume', icon: FileText, action: () => window.dispatchEvent(new CustomEvent('open-resume')), style: 'ghost' },
    moments: { label: 'Contact Me', icon: Mail, action: () => handleNavClick('contact'), style: 'ghost' },
    contact: { label: emailCopied ? 'Copied!' : 'Copy Email', icon: emailCopied ? Check : Mail, action: handleCopyEmail, style: emailCopied ? 'success' : 'ghost' },
  };
  const cta = ctaMap[activeSection] || ctaMap.home;

  const currentSectionDef = SECTIONS.find(s => s.id === activeSection) || SECTIONS[0];
  const isCurrentModuleEnabled = !currentSectionDef?.moduleKey || isModuleEnabled(currentSectionDef.moduleKey);
  const ActiveComponent = currentSectionDef?.Component ?? Home;

  const revealEase = [0.22, 1, 0.36, 1];
  const getRevealProps = (step) => {
    if (reducedMotion || revealPhase === 'idle') {
      return { initial: false, animate: { opacity: 1, y: 0 }, transition: { duration: 0 } };
    }
    if (revealPhase === 'hidden') {
      return { initial: false, animate: { opacity: 0, y: 14 }, transition: { duration: 0 } };
    }
    return {
      initial: false,
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.4, delay: step * 0.055, ease: revealEase },
    };
  };

  return (
    <ViewportContext.Provider value={viewportCtxValue}>
    <div className="layout">
      <span
        role="status"
        aria-live="polite"
        style={{
          position: 'fixed',
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        {switchAnnouncement}
      </span>
      <ViewSwitchVeil
        key={switchRunId}
        target={viewSwitchTarget}
        phase={switchPhase}
        reducedMotion={reducedMotion}
        startClosed={switchStartClosed}
      />
      {/* Desktop Scroll Progress Bar */}
      {!isMobile && scrollProgress > 0 && (
        <div style={{
          position: 'fixed', top: 0, left: 0, zIndex: 9999,
          height: 2, background: 'linear-gradient(90deg, var(--primary-blue), #8b5cf6)',
          width: `${scrollProgress * 100}%`,
          transition: 'width 0.1s linear',
          boxShadow: '0 0 8px var(--primary-blue)',
        }} />
      )}
      {isMobile && (
        <div className="mcf-top-progress-track" aria-hidden="true">
          <m.div
            className="mcf-top-progress-fill"
            style={{ scaleX: mobileScrollScale }}
          />
        </div>
      )}

      <m.header
        className="mobile-top-header"
        {...(isMobile ? getRevealProps(0) : {})}
      >
        <div className="mh-left">
          <div className="mh-beacon-wrap">
            <m.button
              className="mh-avatar-btn"
              onClick={() => setIsStatusOpen(true)}
              aria-label="Availability status"
              whileTap={reducedMotion ? undefined : { scale: 0.93 }}
              style={{
                position: 'relative',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                width: 36,
                height: 36,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {/* Static Black and White ST Monogram Badge */}
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: 'linear-gradient(145deg, #18181b 0%, #09090b 100%)',
                  border: '1.5px solid rgba(255, 255, 255, 0.22)',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Subtle glass gloss highlight */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '46%',
                    borderRadius: '50% 50% 0 0',
                    background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 100%)',
                    pointerEvents: 'none',
                  }}
                />
                <span
                  style={{
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: 12.5,
                    letterSpacing: '0.06em',
                    fontFamily: "'Space Grotesk', 'Inter', -apple-system, sans-serif",
                    lineHeight: 1,
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.8)',
                    userSelect: 'none',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  ST
                </span>
              </div>

              {/* Status beacon dot with GPU composited ring */}
              <span
                className="mh-status-dot"
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: 9.5,
                  height: 9.5,
                  borderRadius: '50%',
                  background: '#22c55e',
                  border: '2px solid var(--bg-primary, #ffffff)',
                  zIndex: 4,
                }}
              >
                <span className="mh-dot-pulse-ring" aria-hidden="true" />
              </span>
            </m.button>
          </div>
          <MobileHeaderBreadcrumb
            isMobile={isMobile}
            routeSection={routeSection}
            initialMobileSection={initialMobileTargetRef.current}
            allPages={ALL_PAGES}
            reducedMotion={reducedMotion}
            onOpenNav={() => setIsNavDrawerOpen(true)}
          />
        </div>

        <div className="mh-right">
          {!isMobile && (
            <AnimatePresence mode="wait">
              <m.button
                key={activeSection + (emailCopied ? '-copied' : '')}
                className={`mh-cta mh-cta--${cta.style}`}
                onClick={cta.action}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                whileTap={{ scale: 0.93 }}
              >
                <cta.icon size={13} />
                <span>{cta.label}</span>
              </m.button>
            </AnimatePresence>
          )}
          {isMobile && (
            <>
              <button
                type="button"
                className="mh-search-btn"
                onClick={() => {
                  haptic.light();
                  window.dispatchEvent(new CustomEvent('toggle-command-palette'));
                }}
                aria-label="Search portfolio"
              >
                <Search size={15} aria-hidden="true" />
              </button>
              <DarkModeToggle />
              <button
                type="button"
                className={`mh-menu-btn${isNavDrawerOpen ? ' is-open' : ''}`}
                onClick={() => {
                  haptic.light();
                  setIsNavDrawerOpen((prev) => !prev);
                }}
                aria-label={isNavDrawerOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isNavDrawerOpen}
                aria-controls="mobile-nav-drawer"
              >
                {isNavDrawerOpen ? <CloseIcon size={18} /> : <Menu size={18} />}
              </button>
            </>
          )}
        </div>
      </m.header>

      {/* GPU-composited status beacon pulse ring */}
      <style>{`
        .mh-avatar-btn::after {
          display: none !important;
        }
        .mh-dot-pulse-ring {
          position: absolute;
          inset: -2px;
          border-radius: 50%;
          border: 1.5px solid rgba(34, 197, 94, 0.72);
          pointer-events: none;
          will-change: transform, opacity;
          animation: mh-dot-ring 2.2s ease-out infinite;
        }
        @keyframes mh-dot-ring {
          0%   { transform: scale(0.95); opacity: 0.78; }
          70%  { transform: scale(2.05); opacity: 0; }
          100% { transform: scale(2.05); opacity: 0; }
        }
        :root[data-tier="low"] .mh-dot-pulse-ring {
          animation: none !important;
          display: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .mh-dot-pulse-ring { animation: none !important; display: none; }
        }
      `}</style>

      {!isMobile && (
        <m.div
          style={{ gridColumn: 1, gridRow: 1, minHeight: 0, height: '100%' }}
          {...getRevealProps(0)}
        >
          <Suspense
            fallback={
              <aside className="sidebar" aria-hidden="true">
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, paddingTop: 12 }}>
                  <div style={{ width: 92, height: 92, borderRadius: '50%', background: 'var(--border-color)', opacity: 0.45 }} />
                  <div style={{ width: 130, height: 16, borderRadius: 6, background: 'var(--border-color)', opacity: 0.45 }} />
                  <div style={{ width: 160, height: 12, borderRadius: 6, background: 'var(--border-color)', opacity: 0.35 }} />
                  <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} style={{ width: '100%', height: 34, borderRadius: 10, background: 'var(--border-color)', opacity: 0.35 }} />
                    ))}
                  </div>
                </div>
              </aside>
            }
          >
            <Sidebar activeSection={routeSection} onNavClick={handleNavClick} />
          </Suspense>
        </m.div>
      )}
      {!isMobile && showParticles && (
        <Suspense fallback={null}>
          <ParticleCanvas />
        </Suspense>
      )}

      <m.main
        className="main-content"
        ref={scrollRef}
        {...getRevealProps(isMobile ? 1 : 2)}
        onTouchStart={(e) => {
          handlePullTouchStart(e);
        }}
        onTouchMove={handlePullTouchMove}
        onTouchEnd={() => {
          handlePullTouchEnd();
        }}
        onTouchCancel={handlePullTouchCancel}
      >
        {/* Zero-Re-Render Stretch-and-Rotate GPU Pull-To-Refresh Indicator */}
        {isMobile && (showPullUi || isRefreshing) && (
          <div className="mcf-ptr-float" aria-live="polite" aria-label={isRefreshing ? 'Refreshing content' : 'Pull to refresh'}>
            <div
              ref={ptrPillRef}
              className={`mcf-ptr-pill${isRefreshing ? ' is-ready' : ''}`}
              style={{
                opacity: isRefreshing ? 1 : 0.25,
                transform: isRefreshing ? 'translate3d(0, 4px, 0) scale(1, 1)' : 'translate3d(0, 0px, 0) scale(1.06, 0.88)',
              }}
            >
              <svg
                ref={ptrSvgRef}
                className={`mcf-ptr-svg${isRefreshing ? ' mcf-ptr-spinner' : ''}`}
                viewBox="0 0 18 18"
                aria-hidden="true"
              >
                <circle
                  cx="9"
                  cy="9"
                  r="6"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.2"
                  strokeWidth="2"
                />
                <circle
                  ref={ptrCircleRef}
                  cx="9"
                  cy="9"
                  r="6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 6}
                  strokeDashoffset={isRefreshing ? 2 * Math.PI * 6 * 0.35 : 2 * Math.PI * 6}
                />
              </svg>
              <span ref={ptrLabelRef}>{isRefreshing ? 'Syncing…' : 'Pull to refresh'}</span>
            </div>
          </div>
        )}

        <div className="scroll-container">
          {isMobile ? (
            <MobileContinuousFeed
              sections={SECTIONS}
              sectionMeta={SECTION_HEADERS}
              scrollRef={scrollRef}
              initialTarget={initialMobileTargetRef.current}
              scrollRequest={scrollRequest}
              suppressSpyRef={suppressSpyRef}
              isModuleEnabled={isModuleEnabled}
              onSpyChange={handleSpyChange}
              onNavClick={handleNavClick}
              utilities={mobileUtilities}
              onOpenGithub={() => setIsGithubSheetOpen(true)}
              onOpenProfile={() => setIsProfileOpen(true)}
              onOpenSiteInfo={() => setIsSiteInfoOpen(true)}
              onOpenLiveMetrics={() => setIsLiveMetricsOpen(true)}
              onOpenAiRuntime={() => setIsAiRuntimeOpen(true)}
              onOpenSecurityPosture={() => setIsSecurityPostureOpen(true)}
              onOpenPlatformStack={() => setIsPlatformStackOpen(true)}
            />
          ) : (
            <AnimatePresence mode="wait" initial={false} custom={slideDirection}>
              <m.div
                key={activeSection}
                id={activeSection}
                custom={slideDirection}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeInOut' }}
                style={{
                  width: '100%',
                  minHeight: '100%',
                  position: 'relative',
                  willChange: 'transform',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                }}
                className={`text-content
                  ${activeSection === 'home' ? ' home-content' : ''}
                  ${['contact', 'education', 'about', 'skills', 'experience', 'projects', 'certifications', 'moments'].includes(activeSection) ? ' wide-content' : ''}
                `}
              >
                <ErrorBoundary resetKey={routeSection}>
                  <Suspense fallback={
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', width: '100%', flexDirection: 'column', gap: 16 }}>
                      <div className="spinner" />
                      <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading...</span>
                    </div>
                  }>
                    {isCurrentModuleEnabled ? (
                      <ActiveComponent onNavClick={handleNavClick} />
                    ) : (
                      <DisabledModuleGate
                        moduleId={currentSectionDef?.moduleKey}
                        moduleTitle={currentSectionDef?.moduleTitle}
                        onNavClick={handleNavClick}
                      />
                    )}
                  </Suspense>
                </ErrorBoundary>
              </m.div>
            </AnimatePresence>
          )}
        </div>
      </m.main>

      {shouldLoadWelcome && (
        <Suspense fallback={null}>
          <WelcomeModal onNavClick={handleNavClick} />
        </Suspense>
      )}

      {spotlightSection && (
        <Suspense fallback={null}>
          <SectionSpotlight
            section={spotlightSection}
            keyword={spotlightKeyword}
            onDismiss={() => { setSpotlightSection(null); setSpotlightKeyword(''); }}
          />
        </Suspense>
      )}

      {!isMobile && SECTION_HEADERS[activeSection] && (
        <m.div
          {...getRevealProps(1)}
          style={{
            position: 'fixed',
            top: '14px',
            left: '320px',
            zIndex: 1900,
            display: 'flex',
            flexDirection: 'column',
            pointerEvents: 'none',
          }}
        >
          <AnimatePresence mode="wait">
            <m.div
              key={activeSection}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}
            >
              <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.2px', lineHeight: 1.2 }}>
                {SECTION_HEADERS[activeSection].title}
              </span>
              <span style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--text-secondary)', lineHeight: 1.2 }}>
                {SECTION_HEADERS[activeSection].subtitle}
              </span>
            </m.div>
          </AnimatePresence>
        </m.div>
      )}

      {!isMobile && (
        <m.div
          {...getRevealProps(3)}
          style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 2000 }}
        >
          <Suspense fallback={null}>
            <TimezoneStatus />
          </Suspense>
        </m.div>
      )}

      <LazyEventWidget
        loader={loadChatBot}
        eager={!isMobile}
        listenEvents={['open-chatbot', 'toggle-chatbot-visibility', 'trigger-chatbot', 'clear-chat']}
      />
      <LazyEventWidget
        loader={loadCommandPalette}
        listenKeyK={true}
        listenEvents={['toggle-command-palette']}
      />
      <LazyEventWidget
        loader={loadSettingsSidebar}
        listenEvents={['open-all-settings']}
      />

      <Suspense fallback={null}>
        {mountSiteInfo && (
          <MobileSiteInfoSheet
            isOpen={isSiteInfoOpen}
            onClose={() => setIsSiteInfoOpen(false)}
          />
        )}
        {mountLiveMetrics && (
          <MobileLiveMetricsSheet
            isOpen={isLiveMetricsOpen}
            onClose={() => setIsLiveMetricsOpen(false)}
          />
        )}
        {mountAiRuntime && (
          <MobileAIRuntimeSheet
            isOpen={isAiRuntimeOpen}
            onClose={() => setIsAiRuntimeOpen(false)}
          />
        )}
        {mountSecurityPosture && (
          <MobileSecurityPostureSheet
            isOpen={isSecurityPostureOpen}
            onClose={() => setIsSecurityPostureOpen(false)}
          />
        )}
        {mountPlatformStack && (
          <MobilePlatformStackSheet
            isOpen={isPlatformStackOpen}
            onClose={() => setIsPlatformStackOpen(false)}
          />
        )}
        {isMobile && mountStatus && (
          <MobileStatusPanel isOpen={isStatusOpen} onClose={() => setIsStatusOpen(false)} />
        )}
        {isMobile && mountNavDrawer && (
          <MobileNavDrawer
            isOpen={isNavDrawerOpen}
            onClose={() => setIsNavDrawerOpen(false)}
            activeSection={mobileActiveSectionRef.current}
            onNavigate={handleNavClick}
            utilities={mobileUtilities}
            onOpenGithub={() => setIsGithubSheetOpen(true)}
            onOpenProfile={() => setIsProfileOpen(true)}
          />
        )}
        {isMobile && mountGithub && (
          <MobileGitHubSheet
            isOpen={isGithubSheetOpen}
            onClose={() => setIsGithubSheetOpen(false)}
          />
        )}
        {isMobile && mountProfile && (
          <AdvancedProfile
            isOpen={isProfileOpen}
            onClose={() => setIsProfileOpen(false)}
            playSound={playSound}
            triggerEvent={(eventName) => window.dispatchEvent(new CustomEvent(eventName))}
            handleExploreClick={(target) => {
              setIsProfileOpen(false);
              if (target === 'github') {
                setIsGithubSheetOpen(true);
                return;
              }
              handleNavClick(target);
            }}
          />
        )}
        {isMobile && isMobileResumeOpen && (
          <ResumeQuickLook
            fileUrl="/resume.pdf"
            fileName="Thota_Sujith_Resume.pdf"
            onClose={() => setIsMobileResumeOpen(false)}
            onDownload={() => {
              const link = document.createElement('a');
              link.href = '/resume.pdf';
              link.download = 'Thota_Sujith_Resume.pdf';
              document.body.appendChild(link);
              link.click();
              link.parentNode?.removeChild(link);
              triggerIsland?.({
                title: 'Download Started',
                subtitle: 'Thota_Sujith_Resume.pdf',
                color: '#10b981',
                duration: 2400,
              });
            }}
            onShare={async () => {
              try {
                const res = await fetch('/resume.pdf');
                const blob = await res.blob();
                const file = new File([blob], 'Thota_Sujith_Resume.pdf', { type: 'application/pdf' });
                if (navigator.canShare?.({ files: [file] })) {
                  await navigator.share({ files: [file], title: 'Sujith Thota - Resume', text: "Hi! Here's my resume." });
                  return;
                }
              } catch {
                // Fall back to WhatsApp share URL
              }
              const resumeUrl = `${window.location.origin}/resume.pdf`;
              window.open(`https://wa.me/?text=${encodeURIComponent(`Hi! Here's my resume: ${resumeUrl}`)}`, '_blank');
            }}
          />
        )}
      </Suspense>
    </div>
    </ViewportContext.Provider>
  );
}
