import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { LazyMotion, domAnimation, MotionConfig } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import useDeviceTier from '../hooks/useDeviceTier';
import useStickyOpen from '../hooks/useStickyOpen';
import AppProviders from './AppProviders';
import AppRoutes from './routes';
import DynamicIsland from '../components/layout/DynamicIsland';
import DevToolsDetector from '../components/dev/DevToolsDetector';
import SEOHelmet from '../components/layout/SEOHelmet';
import AnnouncementBanner from '../components/layout/AnnouncementBanner';
import AppAutoUpdater from '../components/common/AppAutoUpdater';
import { trackPageView } from '../lib/analyticsTracker';
import { prefetchTable } from '../hooks/useRealtimeData';
import SiteDisabledGate from '../components/SiteDisabledGate';
import { useDevSecurityShield } from '../hooks/useDevSecurityShield';
import useSeoMeta from '../hooks/useSeoMeta';
import ErrorBoundary from '../shared/feedback/ErrorBoundary';
import { clearBodyScrollLockIfIdle } from '../lib/bodyScrollLock';

import { heroSectionLoader } from '../pages/Home';
import { sidebarLoader, timezoneStatusLoader } from '../pages/PortfolioLayout';
const PWAInstallPrompt = lazy(() => import('../components/widgets/PWAInstallPrompt'));
const AdminLoginModal = lazy(() => import('../components/admin/AdminLoginModal'));
const DevInspector = lazy(() => import('../components/dev/DevInspector'));

function GlobalAdminModal() {
  const [isOpen, setIsOpen] = useState(false);
  const shouldMount = useStickyOpen(isOpen);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setIsOpen(true);
      }
    };
    window.addEventListener('open-admin-login', handleOpen);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('open-admin-login', handleOpen);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (!shouldMount) return null;

  return (
    <Suspense fallback={null}>
      <AdminLoginModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </Suspense>
  );
}

function RoutedAppShell() {
  const location = useLocation();

  // Track visited pages for 404 breadcrumb trail & analytics
  useEffect(() => {
    try {
      const trail = JSON.parse(sessionStorage.getItem("visited_trail") || "[]");
      if (trail[trail.length - 1] !== location.pathname) {
        trail.push(location.pathname);
        sessionStorage.setItem("visited_trail", JSON.stringify(trail.slice(-6)));
      }
    } catch (err) {
      // Ignore storage errors on restrictive browsers
    }
    
    // Log page view to analytics (exclude admin pages)
    if (!location.pathname.startsWith('/admin')) {
      trackPageView(location.pathname);
    }
  }, [location.pathname]);

  return (
    <>
      <SEOHelmet />
      <AppRoutes location={location} />
    </>
  );
}

function AppContent() {
  const { reduceMotion, devMode } = useTheme();
  const auth = useAuth();
  const canUseDevInspector = Boolean(import.meta.env.DEV || auth?.session || auth?.user);
  useDeviceTier();
  const isSim = typeof window !== 'undefined' && (
    window.location.search.includes('preview=mobile') ||
    window.location.search.includes('sim=1')
  );
  const isMobileInitial = typeof window !== 'undefined' && window.innerWidth <= 900;
  useDevSecurityShield();
  useSeoMeta();

  useEffect(() => {
    let mounted = true;
    let signaled = false;

    const signalAppReady = () => {
      if (signaled || !mounted) return;
      signaled = true;
      clearBodyScrollLockIfIdle();
      // Wait 2 painted frames so Sidebar, HeroSection, and fonts are flushed behind #preloader
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.__markAppReady?.();
        });
      });
    };

    if (isSim) {
      window.__skipPreloader?.();
      signalAppReady();
      prefetchTable('site_settings', { single: true, filter: { column: 'id', value: 1 } }).catch(() => {});
      return () => { mounted = false; };
    }

    // Safety fallback beneath #preloader's 8000ms hard cap so slow API calls never stall reveal
    const safetyTimer = setTimeout(signalAppReady, 4000);

    async function prefetchData() {
      try {
        const conn = typeof navigator !== 'undefined' ? (navigator.connection || navigator.mozConnection || navigator.webkitConnection) : null;
        const effectiveType = conn?.effectiveType || '4g';
        const saveData = conn?.saveData || false;
        const isFastNetwork = effectiveType === '4g' && !saveData;
        const isMobileViewport = window.innerWidth <= 900;
        const hasWarmCache = Boolean(typeof window !== 'undefined' && window.__hasWarmCache);

        // On returning mobile visits with warm localStorage SWR cache, revalidate
        // site_settings in the background instead of blocking initial reveal.
        const corePromises = [];
        const settingsPromise = prefetchTable('site_settings', { single: true, filter: { column: 'id', value: 1 } });
        if (isMobileViewport && hasWarmCache) {
          settingsPromise.catch(() => {});
        } else {
          corePromises.push(settingsPromise);
        }

        // On mobile, warm WelcomeModal chunk behind #preloader so its iframe mounts immediately
        if (isMobileViewport) {
          try {
            const dismissed = localStorage.getItem('welcome_dismissed_forever');
            if (dismissed !== 'true' && dismissed !== '1') {
              import('../components/widgets/WelcomeModal').catch(() => {});
            }
          } catch (_) {}
        }

        // On desktop, warm critical above-the-fold UI chunks behind the preloader
        // so Sidebar, HeroSection, and top-right controls render synchronously before reveal.
        if (!isMobileViewport) {
          corePromises.push(
            sidebarLoader.load().catch(() => {}),
            heroSectionLoader.load().catch(() => {}),
            timezoneStatusLoader.load().catch(() => {})
          );
        }

        // Wait briefly for web fonts without letting an unreachable CDN stall startup
        if (!(isMobileViewport && hasWarmCache) && typeof document !== 'undefined' && document.fonts?.ready) {
          corePromises.push(
            Promise.race([
              document.fonts.ready.catch(() => {}),
              new Promise((resolve) => setTimeout(resolve, 400)),
            ])
          );
        }

        if (isFastNetwork && !isMobileViewport) {
          corePromises.push(
            prefetchTable('projects', { orderColumn: 'created_at', ascending: true }),
            prefetchTable('experience', { orderColumn: 'display_order', ascending: true }),
            prefetchTable('skills', { orderColumn: 'order_index', ascending: true }),
            prefetchTable('education', { orderColumn: 'display_order', ascending: true }),
            prefetchTable('certifications', { orderColumn: 'display_order', ascending: true })
          );
        } else {
          const path = window.location.pathname;
          if (path.startsWith('/projects')) {
            corePromises.push(prefetchTable('projects', { orderColumn: 'created_at', ascending: true }));
          } else if (path.startsWith('/experience')) {
            corePromises.push(prefetchTable('experience', { orderColumn: 'display_order', ascending: true }));
          } else if (path.startsWith('/skills')) {
            corePromises.push(prefetchTable('skills', { orderColumn: 'order_index', ascending: true }));
          } else if (path.startsWith('/education')) {
            corePromises.push(prefetchTable('education', { orderColumn: 'display_order', ascending: true }));
          } else if (path.startsWith('/certifications')) {
            corePromises.push(prefetchTable('certifications', { orderColumn: 'display_order', ascending: true }));
          }
        }

        await Promise.all(corePromises);
      } catch (e) {
        // Ignore prefetch failures
      } finally {
        clearTimeout(safetyTimer);
        signalAppReady();

        if (window.innerWidth > 900) {
          setTimeout(async () => {
            try {
              await Promise.all([
                prefetchTable('projects', { orderColumn: 'created_at', ascending: true }),
                prefetchTable('experience', { orderColumn: 'display_order', ascending: true }),
                prefetchTable('skills', { orderColumn: 'order_index', ascending: true }),
                prefetchTable('education', { orderColumn: 'display_order', ascending: true }),
                prefetchTable('certifications', { orderColumn: 'display_order', ascending: true })
              ]);
            } catch (err) {}
          }, 800);
        }
      }
    }

    prefetchData();

    return () => {
      mounted = false;
      clearTimeout(safetyTimer);
    };
  }, [isSim]);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
        <BrowserRouter>
          <SiteDisabledGate>
            <AnnouncementBanner />
            <DynamicIsland />
            <DevToolsDetector />
            <AppAutoUpdater />
            {!isMobileInitial && (
              <Suspense fallback={null}>
                <PWAInstallPrompt />
              </Suspense>
            )}
            <ErrorBoundary>
              <RoutedAppShell />
            </ErrorBoundary>
          </SiteDisabledGate>
          <GlobalAdminModal />
          {canUseDevInspector && devMode && (
            <Suspense fallback={null}>
              <DevInspector />
            </Suspense>
          )}
        </BrowserRouter>
      </MotionConfig>
    </LazyMotion>
  );
}

export default function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}
