import React, { useState, useRef, useEffect, Suspense, lazy, useCallback } from 'react';
import { motion, m, AnimatePresence, useMotionValue } from 'framer-motion';
import { FileText, Mail, Briefcase, Check, RefreshCw, Sparkles, CheckCircle2, Activity, Search, Menu, X as CloseIcon, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { globalDataCache, fetchPromises } from '../hooks/useRealtimeData';
import { subscribeToRealtimeSync } from '../lib/broadcastSyncEngine';
import haptic from '../lib/haptics';
import { FaGithub } from 'react-icons/fa';
import {
  Sidebar,
  WelcomeModal,
  DarkModeToggle,
  SettingsSidebar,
  TimezoneStatus,
  ChatBot,
  CommandPalette,
  MobileStatusPanel,
  ParticleCanvas,
  SectionSpotlight
} from '../components';
import MobileNavDrawer from '../components/mobile/MobileNavDrawer';
import MobileGitHubSheet from '../components/mobile/MobileGitHubSheet';
import MobileSiteInfoSheet from '../components/mobile/MobileSiteInfoSheet';
import MobileLiveMetricsSheet from '../components/mobile/MobileLiveMetricsSheet';
import MobileAIRuntimeSheet from '../components/mobile/MobileAIRuntimeSheet';
import AdvancedProfile from '../components/widgets/AdvancedProfile';
import useMobilePortfolioUtilities from '../hooks/useMobilePortfolioUtilities';
import ErrorBoundary from '../components/ui/ErrorBoundary';

const Home = lazy(() => import('./Home'));
const About = lazy(() => import('./About'));
const Skills = lazy(() => import('./Skills'));
const Projects = lazy(() => import('./Projects'));
const Education = lazy(() => import('./Education'));
const Experience = lazy(() => import('./Experience'));
const Certifications = lazy(() => import('./Certifications'));
const Moments = lazy(() => import('./Moments'));
const Contact = lazy(() => import('./Contact'));
const MobileSecurityPostureSheet = lazy(() => import('../components/mobile/MobileSecurityPostureSheet'));
import DisabledModuleGate from '../components/common/DisabledModuleGate';
import useModuleStatus from '../hooks/useModuleStatus';
import { useTheme } from '../context/ThemeContext';
import { usePersona } from '../context/PersonaContext';
import useRealtimeData from '../hooks/useRealtimeData';
import { trackPageView } from '../lib/analyticsTracker';
import MobileContinuousFeed from '../components/mobile/MobileContinuousFeed';
import { SPRINGS, DURATIONS, useReducedMotion } from '../styles/motion';
import { useLocation, useNavigate } from 'react-router-dom';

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

const mobilePageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

export default function PortfolioLayout() {
  const { data: dbSettings } = useRealtimeData('site_settings', { single: true, filter: { column: 'id', value: 1 } });
  const { isModuleEnabled } = useModuleStatus();
  const { getSectionOrder } = usePersona();
  const location = useLocation();
  const navigate = useNavigate();

  // All sections remain visible; disabled sections show the DisabledModuleGate
  const baseSections = SECTIONS_DEF;

  const SECTIONS = getSectionOrder(baseSections);
  const ALL_PAGES = SECTIONS.map(s => s.id);

  const getSectionFromPath = (path) => {
    const cleanPath = path.replace(/^\//, '');
    return cleanPath || 'home';
  };
  const routeSection = getSectionFromPath(location.pathname);

  const [isMobile, setIsMobile] = useState(window.innerWidth <= 900);
  const reducedMotion = useReducedMotion();
  const [mobileActiveSection, setMobileActiveSection] = useState(() =>
    SECTIONS_DEF.some(s => s.id === routeSection) ? routeSection : 'home'
  );
  const initialMobileTargetRef = useRef(
    window.innerWidth <= 900 && SECTIONS_DEF.some(s => s.id === routeSection)
      ? routeSection
      : 'home'
  );
  const [scrollRequest, setScrollRequest] = useState(null);
  const suppressSpyRef = useRef(false);
  const mobileScrollScale = useMotionValue(0);

  const activeSection = isMobile ? mobileActiveSection : routeSection;

  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);
  const [isGithubSheetOpen, setIsGithubSheetOpen] = useState(false);
  const [isSiteInfoOpen, setIsSiteInfoOpen] = useState(false);
  const [isLiveMetricsOpen, setIsLiveMetricsOpen] = useState(false);
  const [isAiRuntimeOpen, setIsAiRuntimeOpen] = useState(false);
  const [isSecurityPostureOpen, setIsSecurityPostureOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const mobileUtilities = useMobilePortfolioUtilities();
  const { playSound } = useTheme();
  const [slideDirection, setSlideDirection] = useState(0);
  const [isNavActive, setIsNavActive] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [spotlightSection, setSpotlightSection] = useState(null);
  const [spotlightKeyword, setSpotlightKeyword] = useState('');
  const scrollRef = useRef(null);
  const navTimerRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  // ── Public Realtime Sync & Pull-To-Refresh State ──
  const [liveNotification, setLiveNotification] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDist, setPullDist] = useState(0);
  const touchStartY = useRef(0);
  const isPullingRef = useRef(false);

  // 1. Inter-Tab & Supabase Realtime Listener for Visitors
  useEffect(() => {
    const channel = supabase
      .channel('public_portfolio_realtime')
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
      supabase.removeChannel(channel);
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

  // 3. Liquid Touch Pull-To-Refresh Handlers
  const handlePullTouchStart = useCallback((e) => {
    if (!isMobile) return;
    if (scrollRef.current && scrollRef.current.scrollTop <= 2) {
      touchStartY.current = e.touches[0].clientY;
      isPullingRef.current = true;
    }
  }, [isMobile]);

  const handlePullTouchMove = useCallback((e) => {
    if (!isMobile || !isPullingRef.current) return;
    const currentY = e.touches[0].clientY;
    const dy = currentY - touchStartY.current;
    if (dy > 0 && scrollRef.current && scrollRef.current.scrollTop <= 2) {
      const damped = Math.min(80, dy * 0.45);
      setPullDist(damped);
    }
  }, [isMobile]);

  const handlePullTouchEnd = useCallback(() => {
    if (!isMobile || !isPullingRef.current) return;
    if (pullDist >= 55) {
      handleSoftRefresh();
    }
    setPullDist(0);
    isPullingRef.current = false;
  }, [isMobile, pullDist, handleSoftRefresh]);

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

  // Scroll progress: desktop uses state; mobile drives transform: scaleX via MotionValue (zero scroll re-renders)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const total = scrollHeight - clientHeight;
      const ratio = total > 0 ? Math.max(0, Math.min(1, scrollTop / total)) : 0;
      if (isMobile) {
        mobileScrollScale.set(ratio);
      } else {
        setScrollProgress(ratio);
      }
    };
    handleScroll();
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [isMobile, activeSection, mobileScrollScale]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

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
    trackPageView(`/${activeSection}`);
  }, [activeSection]);

  // Browser back/forward inside mobile continuous feed
  useEffect(() => {
    if (!isMobile) return;
    const onPopState = () => {
      if (typeof window.__mcfIgnorePopUntil === 'number' && Date.now() < window.__mcfIgnorePopUntil) {
        return;
      }
      const next = getSectionFromPath(window.location.pathname);
      if (SECTIONS.some(s => s.id === next)) {
        setMobileActiveSection(next);
        setScrollRequest({ id: next, mode: 'pop', seq: Date.now() });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isMobile, SECTIONS]);

  const handleSpyChange = useCallback((sectionId) => {
    setMobileActiveSection(sectionId);
    const targetPath = `/${sectionId}`;
    if (window.location.pathname !== targetPath) {
      window.history.replaceState({ section: sectionId }, '', targetPath);
    }
  }, []);

  const handleNavClick = useCallback((id) => {
    if (isMobile) {
      if (!ALL_PAGES.includes(id)) return;
      setMobileActiveSection(id);
      const targetPath = `/${id}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ section: id }, '', targetPath);
      }
      setScrollRequest({ id, mode: 'push', seq: Date.now() });
      return;
    }

    if (id === activeSection) return;

    const curIdx = ALL_PAGES.indexOf(activeSection);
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
  }, [isMobile, activeSection, ALL_PAGES, navigate]);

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
    const onOpenProfile = () => setIsProfileOpen(true);

    window.addEventListener('navigate-section', onNavigate);
    window.addEventListener('open-mobile-nav', onOpenNav);
    window.addEventListener('open-mobile-github', onOpenGithub);
    window.addEventListener('open-site-info', onOpenSiteInfo);
    window.addEventListener('open-live-metrics', onOpenLiveMetrics);
    window.addEventListener('open-ai-runtime', onOpenAiRuntime);
    window.addEventListener('open-security-posture', onOpenSecurityPosture);
    window.addEventListener('open-mobile-profile', onOpenProfile);
    return () => {
      window.removeEventListener('navigate-section', onNavigate);
      window.removeEventListener('open-mobile-nav', onOpenNav);
      window.removeEventListener('open-mobile-github', onOpenGithub);
      window.removeEventListener('open-site-info', onOpenSiteInfo);
      window.removeEventListener('open-live-metrics', onOpenLiveMetrics);
      window.removeEventListener('open-ai-runtime', onOpenAiRuntime);
      window.removeEventListener('open-security-posture', onOpenSecurityPosture);
      window.removeEventListener('open-mobile-profile', onOpenProfile);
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

  const touchStartRef = useRef(null);

  const handleTouchStart = (e) => {
    if (!isMobile) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
    };
  };

  const handleTouchEnd = (e) => {
    if (!isMobile || !touchStartRef.current) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    const dt = Date.now() - touchStartRef.current.time;

    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 2 && dt < 500) {
      const SWIPE_PAGES = ['home', 'skills', 'projects', 'contact'];
      const idx = SWIPE_PAGES.indexOf(activeSection);
      if (idx !== -1) {
        if (dx < 0 && idx < SWIPE_PAGES.length - 1) handleNavClick(SWIPE_PAGES[idx + 1]);
        else if (dx > 0 && idx > 0) handleNavClick(SWIPE_PAGES[idx - 1]);
      }
    }
    touchStartRef.current = null;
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

  const mobileTransition = {
    type: 'tween',
    ease: NAV_EASE,
    duration: NAV_DURATION,
  };

  return (
    <div className="layout">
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

      <header className="mobile-top-header">
        <div className="mh-left">
          <div className="mh-beacon-wrap">
            <motion.button
              className="mh-avatar-btn"
              onClick={() => setIsStatusOpen(true)}
              aria-label="Availability status"
              whileTap={{ scale: 0.93 }}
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

              {/* Status beacon dot */}
              <span
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: 9.5,
                  height: 9.5,
                  borderRadius: '50%',
                  background: '#22c55e',
                  border: '2px solid var(--bg-primary, #ffffff)',
                  animation: 'mh-dot-pulse 2.2s infinite',
                  zIndex: 4,
                }}
              />
            </motion.button>
          </div>
          <div className="mh-title-wrap">
            <button
              type="button"
              className="mh-breadcrumb-btn"
              onClick={() => setIsNavDrawerOpen(true)}
              aria-label="Open section navigation menu"
            >
              <AnimatePresence mode="wait">
                {activeSection === 'home' ? (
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
                    key={activeSection}
                    className="mh-section-label-pill"
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 7 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -7 }}
                    transition={reducedMotion ? { duration: 0.01 } : { duration: DURATIONS.fast, ease: NAV_EASE }}
                  >
                    <span className="mh-sec-idx tnum">
                      {String(Math.max(1, ALL_PAGES.indexOf(activeSection))).padStart(2, '0')}
                    </span>
                    <span className="mh-section-label">{SECTION_LABELS[activeSection]}</span>
                    <ChevronDown size={12} className="mh-sec-chev" aria-hidden="true" />
                  </m.div>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>

        <div className="mh-right">
          {!isMobile && (
            <AnimatePresence mode="wait">
              <motion.button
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
              </motion.button>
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
      </header>

      {/* Status beacon pulse animation */}
      <style>{`
        .mh-avatar-btn::after {
          display: none !important;
        }
        @keyframes mh-dot-pulse {
          0%   { box-shadow: 0 0 0 0 rgba(34,197,94,0.6); }
          70%  { box-shadow: 0 0 0 5px rgba(34,197,94,0); }
          100% { box-shadow: 0 0 0 0 rgba(34,197,94,0); }
        }
      `}</style>

      <ParticleCanvas />
      <Sidebar activeSection={activeSection} onNavClick={handleNavClick} />

      <main
        className="main-content"
        ref={scrollRef}
        onTouchStart={(e) => {
          handlePullTouchStart(e);
        }}
        onTouchMove={handlePullTouchMove}
        onTouchEnd={() => {
          handlePullTouchEnd();
        }}
      >
        {/* Stretch-and-Rotate GPU Pull-To-Refresh Indicator */}
        {isMobile && (pullDist > 2 || isRefreshing) && (() => {
          const progress = isRefreshing ? 1 : Math.min(1, pullDist / 55);
          const ready = pullDist >= 55 || isRefreshing;
          const circumference = 2 * Math.PI * 6;
          const dashOffset = circumference * (1 - progress);
          const yShift = isRefreshing ? 4 : Math.min(28, pullDist * 0.42);
          const stretchY = isRefreshing ? 1 : 0.88 + progress * 0.18;
          const scaleX = isRefreshing ? 1 : 1.06 - progress * 0.08;
          const rotateDeg = isRefreshing ? 0 : Math.round(progress * 220);

          return (
            <div className="mcf-ptr-float" aria-live="polite" aria-label={isRefreshing ? 'Refreshing content' : 'Pull to refresh'}>
              <div
                className={`mcf-ptr-pill${ready ? ' is-ready' : ''}`}
                style={{
                  opacity: Math.max(0.25, progress),
                  transform: `translate3d(0, ${yShift}px, 0) scale(${scaleX}, ${stretchY})`,
                }}
              >
                <svg
                  className={`mcf-ptr-svg${isRefreshing ? ' mcf-ptr-spinner' : ''}`}
                  viewBox="0 0 18 18"
                  style={isRefreshing ? undefined : { transform: `rotate(${rotateDeg}deg)` }}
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
                    cx="9"
                    cy="9"
                    r="6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={isRefreshing ? circumference * 0.35 : dashOffset}
                  />
                </svg>
                <span>{isRefreshing ? 'Syncing…' : ready ? 'Release to sync' : 'Pull to refresh'}</span>
              </div>
            </div>
          );
        })()}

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
            />
          ) : (
            <AnimatePresence mode="wait" initial={false} custom={slideDirection}>
              <motion.div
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
                <ErrorBoundary>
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
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </main>

      <WelcomeModal onNavClick={handleNavClick} />

      <SectionSpotlight
        section={spotlightSection}
        keyword={spotlightKeyword}
        onDismiss={() => { setSpotlightSection(null); setSpotlightKeyword(''); }}
      />

      {!isMobile && SECTION_HEADERS[activeSection] && (
        <div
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
            <motion.div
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
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {!isMobile && <TimezoneStatus />}
      <ChatBot />
      <CommandPalette />
      <SettingsSidebar />
      <MobileSiteInfoSheet
        isOpen={isSiteInfoOpen}
        onClose={() => setIsSiteInfoOpen(false)}
      />
      <MobileLiveMetricsSheet
        isOpen={isLiveMetricsOpen}
        onClose={() => setIsLiveMetricsOpen(false)}
      />
      <MobileAIRuntimeSheet
        isOpen={isAiRuntimeOpen}
        onClose={() => setIsAiRuntimeOpen(false)}
      />
      <Suspense fallback={null}>
        <MobileSecurityPostureSheet
          isOpen={isSecurityPostureOpen}
          onClose={() => setIsSecurityPostureOpen(false)}
        />
      </Suspense>

      {isMobile && <MobileStatusPanel isOpen={isStatusOpen} onClose={() => setIsStatusOpen(false)} />}
      {isMobile && (
        <>
          <MobileNavDrawer
            isOpen={isNavDrawerOpen}
            onClose={() => setIsNavDrawerOpen(false)}
            activeSection={activeSection}
            onNavigate={handleNavClick}
            utilities={mobileUtilities}
            onOpenGithub={() => setIsGithubSheetOpen(true)}
            onOpenProfile={() => setIsProfileOpen(true)}
          />
          <MobileGitHubSheet
            isOpen={isGithubSheetOpen}
            onClose={() => setIsGithubSheetOpen(false)}
          />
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
        </>
      )}
    </div>
  );
}
