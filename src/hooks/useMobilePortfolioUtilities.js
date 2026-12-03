import { useCallback, useEffect, useState } from 'react';
import { globalDataCache, fetchPromises } from './useRealtimeData';
import { useIsland } from '../context/IslandContext';
import haptic from '../lib/haptics';

const PORTFOLIO_EMAIL = 'sujithreddy1546@gmail.com';
const PORTFOLIO_URL = 'https://sujith-thota.vercel.app/';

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
  const [lastSyncedAt, setLastSyncedAt] = useState(() => Date.now());

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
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
    setTimeout(() => setCopiedEmail(false), 1800);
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
    haptic.medium();
    setIsSyncing(true);
    Object.keys(globalDataCache).forEach((k) => delete globalDataCache[k]);
    Object.keys(fetchPromises).forEach((k) => delete fetchPromises[k]);
    window.dispatchEvent(new CustomEvent('pcms_force_refresh'));
    setTimeout(() => {
      setIsSyncing(false);
      setLastSyncedAt(Date.now());
      haptic.success();
      triggerIsland?.({
        title: 'Data Synced',
        subtitle: 'Live portfolio feed updated',
        color: '#10b981',
        duration: 1800,
      });
    }, 520);
  }, [triggerIsland]);

  const handleFullWebsiteRefresh = useCallback(async () => {
    haptic.success();
    setIsFullReloading(true);
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const r of regs) await r.unregister();
      }
      if ('caches' in window) {
        const names = await caches.keys();
        for (const n of names) await caches.delete(n);
      }
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('swr_cache_') || key.startsWith('cache_')) {
          localStorage.removeItem(key);
        }
      });
      Object.keys(globalDataCache).forEach((k) => delete globalDataCache[k]);
      Object.keys(fetchPromises).forEach((k) => delete fetchPromises[k]);
      window.dispatchEvent(new CustomEvent('pcms_force_refresh'));
    } catch {
      // Safe fallback reload
    }
    setTimeout(() => {
      window.location.reload();
    }, 550);
  }, []);

  return {
    PORTFOLIO_EMAIL,
    copiedEmail,
    canInstallPwa: Boolean(deferredPrompt),
    isSyncing,
    isFullReloading,
    lastSyncedAt,
    handleCopyEmail,
    handleShare,
    handleDownloadVCard,
    handleInstallClick,
    handleSoftSync,
    handleFullWebsiteRefresh,
  };
}

export default useMobilePortfolioUtilities;
