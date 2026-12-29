import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

const CURRENT_VERSION =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';
const CHECK_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes while tab is visible
const AUTO_RELOAD_DELAY_MS = 2200; // 2.2s pill toast when actively browsing
const RELOAD_COOLDOWN_MS = 15_000; // Guard against accidental reload loops

function isUserEditing() {
  if (typeof document === 'undefined') return false;
  if (window.location.pathname.startsWith('/admin')) return true;
  if (document.querySelector('.rt-back')) return true; // RatingModal open
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  return false;
}

function canAutoReloadFor(version) {
  try {
    const lastVer = sessionStorage.getItem('__lastAutoReloadVersion');
    const lastAt = Number(sessionStorage.getItem('__lastAutoReloadAt') || '0');
    if (Date.now() - lastAt < RELOAD_COOLDOWN_MS) return false;
    if (version && lastVer === version) return false;
    return true;
  } catch {
    return true;
  }
}

function markAutoReload(version) {
  try {
    sessionStorage.setItem('__lastAutoReloadVersion', version || 'sw-change');
    sessionStorage.setItem('__lastAutoReloadAt', String(Date.now()));
    sessionStorage.setItem('__skipWelcomeOnce', '1');
    sessionStorage.setItem('__restoreScrollY', String(window.scrollY || 0));
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

/**
 * Headless global updater + subtle status pill for BOTH mobile and desktop.
 * Detects new deploys via:
 *  1. Uncached /version.json polling (works reliably on iOS Safari PWAs)
 *  2. Service Worker controllerchange (ignored on very first install)
 *  3. vite:preloadError (stale hashed chunk after a deploy)
 *  4. BroadcastChannel('pwa-update') cross-tab sync
 *
 * Silently reloads on tab resume when safe, shows a brief pill when actively
 * browsing, and defers reload when typing or inside Admin/RatingModal.
 */
export default function AppAutoUpdater() {
  // 'idle' | 'updating' | 'deferred'
  const [status, setStatus] = useState('idle');
  const pendingVersionRef = useRef(null);
  const reloadTimerRef = useRef(null);
  const deferredPollRef = useRef(null);
  const dismissedRef = useRef(false);
  const reloadingRef = useRef(false);
  const hiddenAtRef = useRef(0);
  const channelRef = useRef(null);

  // Restore scroll position seamlessly after an automatic update reload
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    try {
      sessionStorage.removeItem('__skipWelcomeOnce');
      const savedY = sessionStorage.getItem('__restoreScrollY');
      if (savedY !== null) {
        sessionStorage.removeItem('__restoreScrollY');
        const y = Number(savedY);
        if (Number.isFinite(y) && y > 0) {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              window.scrollTo({ top: y, behavior: 'auto' });
            });
          });
        }
      }
    } catch {
      // Ignore storage access errors
    }
    return undefined;
  }, []);

  const performReload = useCallback((version) => {
    if (reloadingRef.current) return;
    if (!canAutoReloadFor(version)) return;
    reloadingRef.current = true;
    markAutoReload(version);
    try {
      channelRef.current?.postMessage({ type: 'RELOAD', version });
    } catch {
      // Ignore BroadcastChannel errors
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          reg?.waiting?.postMessage({ type: 'SKIP_WAITING' });
        })
        .catch(() => {})
        .finally(() => {
          window.location.reload();
        });
      return;
    }
    window.location.reload();
  }, []);

  const triggerUpdate = useCallback(
    (version, { silent = false } = {}) => {
      if (reloadingRef.current || dismissedRef.current) return;
      if (!canAutoReloadFor(version)) return;
      pendingVersionRef.current = version || 'new';

      if (isUserEditing()) {
        setStatus('deferred');
        clearInterval(deferredPollRef.current);
        deferredPollRef.current = setInterval(() => {
          if (reloadingRef.current || dismissedRef.current) {
            clearInterval(deferredPollRef.current);
            return;
          }
          if (!isUserEditing()) {
            clearInterval(deferredPollRef.current);
            setStatus('updating');
            clearTimeout(reloadTimerRef.current);
            reloadTimerRef.current = setTimeout(
              () => performReload(pendingVersionRef.current),
              AUTO_RELOAD_DELAY_MS
            );
          }
        }, 1500);
        return;
      }

      if (silent) {
        performReload(pendingVersionRef.current);
        return;
      }

      setStatus('updating');
      clearTimeout(reloadTimerRef.current);
      reloadTimerRef.current = setTimeout(
        () => performReload(pendingVersionRef.current),
        AUTO_RELOAD_DELAY_MS
      );
    },
    [performReload]
  );

  // Guarded recovery for stale hashed lazy chunks after a deploy (runs in dev & prod)
  useEffect(() => {
    const onPreloadError = (event) => {
      event.preventDefault?.();
      performReload('preload-error');
    };
    window.addEventListener('vite:preloadError', onPreloadError);
    return () => window.removeEventListener('vite:preloadError', onPreloadError);
  }, [performReload]);

  // Production deploy checks: version.json + SW update/controllerchange + BroadcastChannel
  useEffect(() => {
    if (import.meta.env.DEV || typeof window === 'undefined') return undefined;

    const hadController = Boolean(navigator.serviceWorker?.controller);
    let cancelled = false;
    let pollId = null;

    if ('BroadcastChannel' in window) {
      try {
        const ch = new BroadcastChannel('pwa-update');
        channelRef.current = ch;
        ch.onmessage = (event) => {
          const { type, version } = event.data || {};
          if (type === 'RELOAD' && !isUserEditing()) {
            performReload(version || 'broadcast');
          }
        };
      } catch {
        // BroadcastChannel unsupported
      }
    }

    const checkForUpdates = async ({ silentOnHit = false } = {}) => {
      if (cancelled || reloadingRef.current || !navigator.onLine) return;

      // 1. Trigger Workbox SW update check in parallel
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .getRegistration()
          .then((reg) => reg?.update?.())
          .catch(() => {});
      }

      // 2. Fetch uncached build stamp (reliable even on iOS Safari PWAs)
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (
          data &&
          typeof data.version === 'string' &&
          data.version !== CURRENT_VERSION
        ) {
          triggerUpdate(data.version, { silent: silentOnHit });
        }
      } catch {
        // Ignore transient offline/network failures
      }
    };

    const onControllerChange = () => {
      // Skip on very first SW install so new visitors never double-load
      if (!hadController) return;
      const silent = document.visibilityState === 'hidden' || Date.now() - hiddenAtRef.current < 5000;
      triggerUpdate(`sw-${Date.now()}`, { silent });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        return;
      }
      const hiddenFor = hiddenAtRef.current ? Date.now() - hiddenAtRef.current : 0;
      checkForUpdates({ silentOnHit: hiddenFor > 3000 });
    };

    const onOnline = () => {
      checkForUpdates({ silentOnHit: false });
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    }
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);

    // Delay initial check slightly so it never competes with first paint / #preloader
    const startupTimer = setTimeout(() => {
      checkForUpdates({ silentOnHit: false });
    }, 4500);

    pollId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkForUpdates({ silentOnHit: false });
      }
    }, CHECK_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearTimeout(startupTimer);
      clearTimeout(reloadTimerRef.current);
      clearInterval(pollId);
      clearInterval(deferredPollRef.current);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      }
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      if (channelRef.current) {
        channelRef.current.close();
        channelRef.current = null;
      }
    };
  }, [performReload, triggerUpdate]);

  const handleDismiss = () => {
    dismissedRef.current = true;
    clearTimeout(reloadTimerRef.current);
    clearInterval(deferredPollRef.current);
    setStatus('idle');
  };

  if (status === 'idle') return null;

  return (
    <div
      className="app-update-pill"
      role="status"
      aria-live="polite"
      data-status={status}
    >
      <style>{`
        .app-update-pill{
          position:fixed;left:50%;bottom:calc(74px + env(safe-area-inset-bottom,0px));
          transform:translateX(-50%);z-index:10000001;
          display:inline-flex;align-items:center;gap:8px;
          max-width:calc(100vw - 24px);padding:8px 10px 8px 12px;
          border:1px solid rgba(15,23,42,.12);border-radius:999px;
          background:rgba(15,23,42,.92);color:#f8fafc;
          box-shadow:0 12px 30px -12px rgba(0,0,0,.45);
          backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
          font:600 12px/1.2 var(--font-sans,Inter,system-ui,sans-serif);
          white-space:nowrap;animation:aup-in .25s cubic-bezier(.22,1,.36,1) both
        }
        [data-theme="dark"] .app-update-pill,.dark .app-update-pill{
          background:rgba(248,250,252,.94);color:#0f172a;border-color:rgba(255,255,255,.2)
        }
        .app-update-pill svg.aup-spin{animation:aup-spin 1s linear infinite}
        .app-update-pill button{
          display:inline-flex;align-items:center;justify-content:center;
          border:0;background:transparent;color:inherit;cursor:pointer;padding:0;font:inherit
        }
        .app-update-pill .aup-go{
          padding:4px 9px;border-radius:999px;
          background:rgba(255,255,255,.16);color:inherit;font-size:11.5px;font-weight:700
        }
        [data-theme="dark"] .app-update-pill .aup-go,.dark .app-update-pill .aup-go{
          background:rgba(15,23,42,.1)
        }
        .app-update-pill .aup-x{width:22px;height:22px;border-radius:50%;opacity:.75}
        .app-update-pill .aup-x:hover{opacity:1}
        @media (min-width:901px){.app-update-pill{bottom:24px}}
        @keyframes aup-in{from{opacity:0;transform:translate(-50%,10px) scale(.96)}}
        @keyframes aup-spin{to{transform:rotate(360deg)}}
        @media (prefers-reduced-motion:reduce){
          .app-update-pill,.app-update-pill svg.aup-spin{animation:none!important}
        }
      `}</style>
      <RefreshCw
        size={13}
        className={status === 'updating' ? 'aup-spin' : undefined}
        aria-hidden="true"
      />
      <span>
        {status === 'updating'
          ? 'Updating to latest version…'
          : 'New version available'}
      </span>
      {status === 'deferred' && (
        <button
          type="button"
          className="aup-go"
          onClick={() => performReload(pendingVersionRef.current)}
        >
          Refresh
        </button>
      )}
      <button
        type="button"
        className="aup-x"
        aria-label="Dismiss update notification"
        onClick={handleDismiss}
      >
        <X size={13} aria-hidden="true" />
      </button>
    </div>
  );
}
