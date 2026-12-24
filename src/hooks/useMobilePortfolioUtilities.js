import { useCallback, useEffect, useRef, useState } from 'react';
import { globalDataCache, fetchPromises } from './useRealtimeData';
import { useIsland } from '../context/IslandContext';
import haptic from '../lib/haptics';

const PORTFOLIO_EMAIL = 'sujithreddy1546@gmail.com';
const PORTFOLIO_URL = 'https://sujith-thota.vercel.app/';
const RELOAD_REPORT_KEY = 'pcms_hard_reload_report';
const PROBE_TIMEOUT_MS = 4000;

let reloadReportConsumed = false;

function formatRelativeSync(timestamp, now) {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}

function clearLocalApiCaches() {
  let removed = 0;
  try {
    const keys = Object.keys(localStorage);
    for (const key of keys) {
      if (key.startsWith('swr_cache_') || key.startsWith('cache_')) {
        localStorage.removeItem(key);
        removed += 1;
      }
    }
  } catch {
    // Ignore storage access errors in private mode
  }
  const memKeys = Object.keys(globalDataCache);
  removed += memKeys.length;
  memKeys.forEach((k) => delete globalDataCache[k]);
  Object.keys(fetchPromises).forEach((k) => delete fetchPromises[k]);
  return removed;
}

/**
 * Shared mobile utility handlers extracted from the legacy bottom nav bar
 * so the top-bar nav drawer, hero actions, and directory footer stay DRY.
 */
export function useMobilePortfolioUtilities() {
  const { triggerIsland } = useIsland();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isFullReloading, setIsFullReloading] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [lastSyncedAt, setLastSyncedAt] = useState(() => Date.now());
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [reloadProgress, setReloadProgress] = useState(0);
  const [reloadStatus, setReloadStatus] = useState('');
  const [reloadTone, setReloadTone] = useState('info'); // info | warn | error | ok

  const copyTimerRef = useRef(null);
  const syncTimerRef = useRef(null);
  const reloadTimerRef = useRef(null);
  const statusTimerRef = useRef(null);
  const reportTimerRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleOnline = () => {
      setIsOnline(true);
      setReloadStatus('');
    };
    const handleOffline = () => {
      setIsOnline(false);
      setReloadTone('warn');
      setReloadStatus('Offline — keeping cached copy');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const tickId = setInterval(() => setNowTick(Date.now()), 30000);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(tickId);
    };
  }, []);

  // Cleanup all pending timers & abort controllers on unmount
  useEffect(() => () => {
    clearTimeout(copyTimerRef.current);
    clearTimeout(syncTimerRef.current);
    clearTimeout(reloadTimerRef.current);
    clearTimeout(statusTimerRef.current);
    clearTimeout(reportTimerRef.current);
    abortRef.current?.abort();
  }, []);

  // Confirm post-reload freshness via Dynamic Island once preloader closes
  useEffect(() => {
    if (reloadReportConsumed || typeof window === 'undefined') return undefined;
    let raw = null;
    try {
      raw = sessionStorage.getItem(RELOAD_REPORT_KEY);
    } catch {
      return undefined;
    }
    if (!raw) return undefined;

    reloadReportConsumed = true;
    try {
      sessionStorage.removeItem(RELOAD_REPORT_KEY);
    } catch {
      // Ignore storage errors
    }

    let report = null;
    try {
      report = JSON.parse(raw);
    } catch {
      return undefined;
    }

    const showToast = () => {
      const parts = [];
      if (report?.cacheCount) parts.push(`${report.cacheCount} cache${report.cacheCount === 1 ? '' : 's'}`);
      if (report?.swCount) parts.push(`${report.swCount} SW`);
      const subtitle = parts.length > 0
        ? `Cleared ${parts.join(', ')} · Up to date`
        : 'All assets refreshed from network';
      triggerIsland?.({
        title: 'Fresh Copy Loaded',
        subtitle,
        color: '#10b981',
        duration: 2800,
      });
    };

    const preloaderPresent = Boolean(document.getElementById('preloader'));
    if (window.__preloaderDone || !preloaderPresent) {
      reportTimerRef.current = setTimeout(showToast, 260);
      return () => clearTimeout(reportTimerRef.current);
    }

    const onClosed = () => {
      reportTimerRef.current = setTimeout(showToast, 220);
    };
    window.addEventListener('preloader-closed', onClosed, { once: true });
    return () => {
      window.removeEventListener('preloader-closed', onClosed);
      clearTimeout(reportTimerRef.current);
    };
  }, [triggerIsland]);

  const scheduleStatusClear = useCallback((ms = 4000) => {
    clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => {
      setReloadStatus('');
      setReloadProgress(0);
    }, ms);
  }, []);

  const handleCopyEmail = useCallback(() => {
    haptic.light();
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(PORTFOLIO_EMAIL).catch(() => {});
    }
    try {
      import('../utils/conversionTracker').then(({ trackRecruiterIntent }) => {
        trackRecruiterIntent('email_copy', 'Visitor copied contact email on mobile');
      });
    } catch {
      // Optional telemetry
    }
    setCopiedEmail(true);
    triggerIsland?.({
      title: 'Email Copied',
      subtitle: PORTFOLIO_EMAIL,
      color: '#10b981',
      duration: 2000,
    });
    clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedEmail(false), 1800);
  }, [triggerIsland]);

  const handleShare = useCallback(async () => {
    haptic.light();
    const shareData = {
      title: 'Sujith Thota | Portfolio',
      text: "Check out Sujith Thota's AI/ML & Full-Stack engineering portfolio.",
      url: typeof window !== 'undefined' ? window.location.origin : PORTFOLIO_URL,
    };

    if (
      typeof navigator !== 'undefined' &&
      navigator.share &&
      navigator.canShare?.(shareData)
    ) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User cancelled or native share unsupported
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareData.url).catch(() => {});
      triggerIsland?.({
        title: 'Link Copied',
        subtitle: shareData.url,
        color: '#2563eb',
        duration: 2000,
      });
    }
  }, [triggerIsland]);

  const handleDownloadVCard = useCallback(() => {
    haptic.light();
    const vcard = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Thota;Sujith;;;',
      'FN:Sujith Thota',
      'TITLE:Data Science & Full-Stack Developer',
      `EMAIL;TYPE=PREFER,INTERNET:${PORTFOLIO_EMAIL}`,
      `URL:${PORTFOLIO_URL}`,
      'X-SOCIALPROFILE;TYPE=github:https://github.com/sujith1546',
      'END:VCARD',
    ].join('\n');

    const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sujith_thota.vcf');
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    URL.revokeObjectURL(url);

    triggerIsland?.({
      title: 'vCard Saved',
      subtitle: 'sujith_thota.vcf downloaded',
      color: '#10b981',
      duration: 2000,
    });
  }, [triggerIsland]);

  const handleInstallClick = useCallback(async () => {
    haptic.light();
    if (!deferredPrompt) {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      triggerIsland?.({
        title: isIOS ? 'Add to Home Screen' : 'PWA Install Ready',
        subtitle: isIOS
          ? "Tap Share and select 'Add to Home Screen'"
          : 'Use browser menu to install or open anytime offline',
        color: '#2563eb',
        duration: 2800,
      });
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  }, [deferredPrompt, triggerIsland]);

  const handleSoftSync = useCallback(() => {
    if (isSyncing || isFullReloading) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      haptic.warning?.();
      setReloadTone('warn');
      setReloadStatus('Offline — showing cached data');
      scheduleStatusClear(3500);
      return;
    }

    haptic.medium();
    clearTimeout(statusTimerRef.current);
    setIsSyncing(true);
    setReloadTone('info');
    setReloadStatus('Refreshing live feed…');

    const cleared = clearLocalApiCaches();
    window.dispatchEvent(new CustomEvent('pcms_force_refresh'));

    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      const now = Date.now();
      setIsSyncing(false);
      setLastSyncedAt(now);
      setNowTick(now);
      setReloadTone('ok');
      setReloadStatus(cleared > 0 ? `Synced · ${cleared} cached item${cleared === 1 ? '' : 's'} refreshed` : 'Live feed synced');
      scheduleStatusClear(3000);
      haptic.success();
      triggerIsland?.({
        title: 'Data Synced',
        subtitle: 'Live portfolio feed updated',
        color: '#10b981',
        duration: 1800,
      });
    }, 520);
  }, [isFullReloading, isSyncing, scheduleStatusClear, triggerIsland]);

  const handleFullWebsiteRefresh = useCallback(async () => {
    if (isFullReloading) return;

    // 1. Offline guard: never wipe offline PWA cache when disconnected
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      haptic.warning?.();
      setReloadTone('warn');
      setReloadProgress(0);
      setReloadStatus('Offline — keeping cached copy');
      return;
    }

    clearTimeout(statusTimerRef.current);
    setIsFullReloading(true);
    setReloadTone('info');
    setReloadProgress(18);
    setReloadStatus('Checking server connection…');
    haptic.medium();

    // 2. Reachability probe + true HTTP cache refresh BEFORE deleting SW/Cache Storage
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const probeTimeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

    try {
      const probeUrl = `${window.location.pathname}${window.location.search}`;
      const res = await fetch(probeUrl, {
        method: 'GET',
        cache: 'reload',
        credentials: 'same-origin',
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch {
      clearTimeout(probeTimeout);
      setIsFullReloading(false);
      setReloadProgress(0);
      setReloadTone('error');
      setReloadStatus("Can't reach server — cache kept");
      haptic.warning?.();
      scheduleStatusClear(4500);
      return;
    }
    clearTimeout(probeTimeout);

    let swCount = 0;
    let cacheCount = 0;
    let localCount = 0;

    // 3. Unregister service workers
    setReloadProgress(45);
    setReloadStatus('Removing service workers…');
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const r of regs) {
          const ok = await r.unregister();
          if (ok) swCount += 1;
        }
      }
    } catch {
      // Continue safely
    }

    // 4. Delete PWA Cache Storage entries
    setReloadProgress(72);
    setReloadStatus('Clearing cached assets…');
    try {
      if ('caches' in window) {
        const names = await caches.keys();
        for (const n of names) {
          const ok = await caches.delete(n);
          if (ok) cacheCount += 1;
        }
      }
    } catch {
      // Continue safely
    }

    // 5. Clear cached API data only (preserves theme, accent, settings, auth)
    setReloadProgress(92);
    setReloadStatus('Resetting local feed cache…');
    localCount = clearLocalApiCaches();
    window.dispatchEvent(new CustomEvent('pcms_force_refresh'));

    try {
      sessionStorage.setItem(
        RELOAD_REPORT_KEY,
        JSON.stringify({ swCount, cacheCount, localCount, ts: Date.now() })
      );
    } catch {
      // Ignore storage errors
    }

    setReloadProgress(100);
    setReloadTone('ok');
    setReloadStatus('Loading fresh copy…');
    haptic.success();

    clearTimeout(reloadTimerRef.current);
    reloadTimerRef.current = setTimeout(() => {
      window.location.reload();
    }, 240);
  }, [isFullReloading, scheduleStatusClear]);

  return {
    PORTFOLIO_EMAIL,
    copiedEmail,
    canInstallPwa: Boolean(deferredPrompt),
    isOnline,
    isSyncing,
    isFullReloading,
    lastSyncedAt,
    lastSyncedLabel: formatRelativeSync(lastSyncedAt, nowTick),
    reloadProgress,
    reloadStatus,
    reloadTone,
    handleCopyEmail,
    handleShare,
    handleDownloadVCard,
    handleInstallClick,
    handleSoftSync,
    handleFullWebsiteRefresh,
  };
}

export default useMobilePortfolioUtilities;
