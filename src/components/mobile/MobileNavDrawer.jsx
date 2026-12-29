import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'framer-motion';
import {
  Atom,
  Check,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Lock,
  Mail,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import useBottomSheetBehavior from '../../hooks/useBottomSheetBehavior';
import useModuleStatus from '../../hooks/useModuleStatus';
import { usePersona } from '../../context/PersonaContext';
import { PRESS_TAP, SPRINGS, useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';
import './MobileNavDrawer.css';

const BASE_DIRECTORY = [
  { id: 'home', title: 'Overview' },
  { id: 'about', title: 'About Me' },
  { id: 'skills', title: 'Skills & Stack' },
  { id: 'projects', title: 'Selected Projects' },
  { id: 'experience', title: 'Experience', moduleKey: 'experience' },
  { id: 'education', title: 'Education' },
  { id: 'certifications', title: 'Verified Credentials', moduleKey: 'certifications' },
  { id: 'moments', title: 'Moments' },
  { id: 'contact', title: 'Direct Contact' },
];

/**
 * Stripe + Groww inspired full-height mobile navigation drawer.
 * Houses the numbered section directory, instant CommandPalette search trigger,
 * and every utility shortcut previously tucked into the removed bottom dock.
 */
export default function MobileNavDrawer({
  isOpen,
  onClose,
  activeSection,
  onNavigate,
  utilities,
  onOpenGithub,
  onOpenProfile,
}) {
  const reducedMotion = useReducedMotion();
  const drawerRef = useRef(null);
  const { isModuleEnabled, notifyModuleDisabled } = useModuleStatus();
  const { getSectionOrder } = usePersona();
  const [liveSection, setLiveSection] = useState(activeSection);
  const [ctaLaunching, setCtaLaunching] = useState(false);
  const [justSynced, setJustSynced] = useState(false);
  const wasSyncingRef = useRef(false);
  const syncedTimerRef = useRef(null);
  const ctaTimerRef = useRef(null);
  const eventTimerRef = useRef(null);

  useEffect(() => {
    if (wasSyncingRef.current && !utilities.isSyncing && utilities.isOnline && utilities.reloadTone !== 'error') {
      setJustSynced(true);
      clearTimeout(syncedTimerRef.current);
      syncedTimerRef.current = setTimeout(() => setJustSynced(false), 1600);
    }
    wasSyncingRef.current = Boolean(utilities.isSyncing);
  }, [utilities.isSyncing, utilities.isOnline, utilities.reloadTone]);

  useEffect(() => {
    if (!isOpen) {
      clearTimeout(ctaTimerRef.current);
      setCtaLaunching(false);
    }
  }, [isOpen]);

  useEffect(() => () => {
    clearTimeout(ctaTimerRef.current);
    clearTimeout(eventTimerRef.current);
    clearTimeout(syncedTimerRef.current);
  }, []);

  useEffect(() => {
    setLiveSection(activeSection);
  }, [activeSection]);

  useEffect(() => {
    const onSectionChange = (e) => {
      if (e?.detail) setLiveSection(e.detail);
    };
    window.addEventListener('mcf-active-section', onSectionChange);
    return () => window.removeEventListener('mcf-active-section', onSectionChange);
  }, []);

  useBottomSheetBehavior({
    open: isOpen,
    onClose,
    sheetRef: drawerRef,
    sheetKey: 'mobile-nav-drawer',
  });

  const directoryItems = useMemo(() => {
    const ordered = getSectionOrder(BASE_DIRECTORY);
    return ordered.map((item, idx) => ({
      ...item,
      num: String(idx).padStart(2, '0'),
    }));
  }, [getSectionOrder]);

  const handleSelectSection = (item) => {
    if (item.moduleKey && !isModuleEnabled(item.moduleKey)) {
      notifyModuleDisabled(item.moduleKey);
      return;
    }
    haptic.light();
    onClose();
    onNavigate(item.id);
  };

  const runCustomEvent = (eventName) => {
    haptic.light();
    onClose();
    clearTimeout(eventTimerRef.current);
    eventTimerRef.current = setTimeout(() => {
      window.dispatchEvent(new CustomEvent(eventName));
    }, 60);
  };

  const handleOpenGithub = () => {
    haptic.light();
    // Hand off the active drawer history entry to MobileGitHubSheet so Back doesn't need two presses
    if (typeof window !== 'undefined' && window.history.state?.__sheet?.startsWith?.('mobile-nav-drawer-')) {
      try {
        window.history.replaceState(
          { ...(window.history.state || {}), __sheet: `mobile-github-${Date.now()}` },
          '',
          window.location.href
        );
      } catch {
        // Ignore restricted history environments
      }
    }
    onClose();
    onOpenGithub?.();
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="mnd-portal-root">
      <AnimatePresence>
        {isOpen && (
          <React.Fragment key="mobile-nav-drawer-layer">
            <m.div
              key="mnd-backdrop"
              className="mnd-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
              onClick={onClose}
              aria-hidden="true"
            />

            <m.aside
              key="mnd-drawer"
              id="mobile-nav-drawer"
              ref={drawerRef}
              className="mnd-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Portfolio navigation menu"
              tabIndex={-1}
              initial={reducedMotion ? { opacity: 0 } : { x: '100%' }}
              animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { x: '100%' }}
              transition={reducedMotion ? { duration: 0.01 } : SPRINGS.snappy}
            >
              <header className="mnd-head">
                <div className="mnd-brand-row">
                  <img
                    src="/avatar-sm.webp"
                    alt="Sujith Thota"
                    className="mnd-avatar"
                    width={34}
                    height={34}
                    loading="eager"
                    decoding="async"
                  />
                  <div className="mnd-brand-copy">
                    <span className="mnd-brand-name">Sujith Thota</span>
                    <span className="mnd-brand-status">
                      <span className="mnd-status-dot" aria-hidden="true" />
                      Available for full-time &amp; AI roles
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="mnd-close-btn"
                  onClick={onClose}
                  aria-label="Close navigation menu"
                >
                  <X size={16} strokeWidth={1.9} />
                </button>
              </header>

              <div className="mnd-scroll">
                <m.button
                  type="button"
                  className="mnd-search-trigger"
                  whileTap={reducedMotion ? undefined : PRESS_TAP}
                  onClick={() => runCustomEvent('toggle-command-palette')}
                >
                  <Search size={15} aria-hidden="true" />
                  <span>Search sections, projects, or AI…</span>
                  <span className="mnd-search-kbd">⌘K</span>
                </m.button>

                <div
                  className={`mnd-sync-bar${!utilities.isOnline ? ' is-offline' : ''}${utilities.isFullReloading || utilities.isSyncing ? ' is-busy' : ''}${utilities.reloadTone === 'error' ? ' is-error' : ''}`}
                >
                  <div className="mnd-sync-top">
                    <div className="mnd-sync-meta">
                      <span className="mnd-sync-info">
                        <span
                          className={`mnd-status-dot${utilities.isOnline && !utilities.isSyncing && !utilities.isFullReloading && utilities.reloadTone !== 'error' ? ' is-live' : ''}${!utilities.isOnline ? ' is-offline' : ''}${utilities.isSyncing || utilities.isFullReloading ? ' is-busy' : ''}${utilities.reloadTone === 'error' ? ' is-error' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{utilities.isOnline ? 'Live cloud sync' : 'Offline · saved copy'}</span>
                      </span>
                      <span className="mnd-sync-sub">
                        {utilities.isOnline
                          ? `Updated ${String(utilities.lastSyncedLabel || 'just now').replace(/^([A-Z])/, (_, c) => c.toLowerCase())}`
                          : 'Read-only until reconnected'}
                      </span>
                    </div>
                    <div className="mnd-sync-actions">
                      <button
                        type="button"
                        className={`mnd-sync-btn mnd-sync-btn--primary${justSynced ? ' is-done' : ''}`}
                        onClick={utilities.handleSoftSync}
                        disabled={utilities.isSyncing || utilities.isFullReloading || !utilities.isOnline}
                        aria-label="Sync latest data"
                      >
                        {justSynced && !utilities.isSyncing ? (
                          <Check size={12} strokeWidth={2.3} aria-hidden="true" />
                        ) : (
                          <RefreshCw size={11.5} strokeWidth={2} className={utilities.isSyncing ? 'mgh-spin' : ''} aria-hidden="true" />
                        )}
                        <span>{utilities.isSyncing ? 'Syncing' : justSynced ? 'Synced' : 'Sync'}</span>
                      </button>
                      <button
                        type="button"
                        className="mnd-sync-btn mnd-sync-btn--ghost"
                        onClick={utilities.handleFullWebsiteRefresh}
                        disabled={utilities.isFullReloading || utilities.isSyncing || !utilities.isOnline}
                        aria-label="Hard reload and clear cache"
                        title={!utilities.isOnline ? 'Reconnect to reload safely without losing cached files' : 'Verify connection, clear PWA cache, and reload fresh copy'}
                      >
                        <RotateCcw size={11.5} strokeWidth={2} className={utilities.isFullReloading ? 'mgh-spin' : ''} aria-hidden="true" />
                        <span>{utilities.isFullReloading ? 'Reloading' : 'Reload'}</span>
                      </button>
                    </div>
                  </div>

                  {(utilities.reloadStatus || utilities.isFullReloading) && (
                    <div className={`mnd-sync-feedback is-${utilities.reloadTone || 'info'}`} aria-live="polite">
                      {utilities.reloadProgress > 0 && (
                        <div className="mnd-sync-track" aria-hidden="true">
                          <div
                            className="mnd-sync-fill"
                            style={{ transform: `scaleX(${Math.min(1, utilities.reloadProgress / 100)})` }}
                          />
                        </div>
                      )}
                      {utilities.reloadStatus && (
                        <span className="mnd-sync-msg">{utilities.reloadStatus}</span>
                      )}
                    </div>
                  )}
                </div>

                <nav className="mnd-dir-section" aria-labelledby="mnd-dir-title">
                  <h2 id="mnd-dir-title" className="mnd-tools-title">Directory</h2>
                  <div className="mnd-dir-list">
                    {directoryItems.map((item) => {
                      const isActive = liveSection === item.id;
                      const locked = item.moduleKey && !isModuleEnabled(item.moduleKey);

                      return (
                        <a
                          key={item.id}
                          href={`/${item.id}`}
                          className={`mnd-dir-row${isActive ? ' is-active' : ''}${locked ? ' is-locked' : ''}`}
                          aria-current={isActive ? 'page' : undefined}
                          aria-disabled={locked || undefined}
                          onClick={(e) => {
                            e.preventDefault();
                            handleSelectSection(item);
                          }}
                        >
                          <span className="mnd-dir-num tnum">{item.num}</span>
                          <span className="mnd-dir-title">{item.title}</span>
                          {locked ? (
                            <Lock size={14} strokeWidth={2} className="mnd-dir-chevron" aria-hidden="true" />
                          ) : (
                            <ChevronRight size={14} strokeWidth={2} className="mnd-dir-chevron" aria-hidden="true" />
                          )}
                        </a>
                      );
                    })}
                  </div>
                </nav>

                <section className="mnd-tools-panel" aria-labelledby="mnd-tools-title">
                  <h2 id="mnd-tools-title" className="mnd-tools-title">Tools &amp; actions</h2>

                  <div className="mnd-tools-grid">
                    <button
                      type="button"
                      className="mnd-tool-btn"
                      data-action="resume"
                      onClick={() => runCustomEvent('open-resume')}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        <FileText size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                      </span>
                      <span>Resume</span>
                    </button>

                    <button
                      type="button"
                      className="mnd-tool-btn"
                      data-action="ask-ai"
                      aria-label="Ask Atom AI"
                      onClick={() => runCustomEvent('open-chatbot')}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        <Atom size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                      </span>
                      <span>Atom AI</span>
                    </button>

                    <button
                      type="button"
                      className="mnd-tool-btn"
                      data-action="github"
                      aria-label="GitHub log"
                      onClick={handleOpenGithub}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        <svg
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="mnd-tool-ico"
                          aria-hidden="true"
                        >
                          <path d="M9 19c-4.5 1.5-4.5-2.5-6-3m12 6v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 3.8 5.4 4.1 5.4 4.1a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 10.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22" />
                        </svg>
                      </span>
                      <span>GitHub</span>
                    </button>

                    <button
                      type="button"
                      className={`mnd-tool-btn${utilities.copiedEmail ? ' is-confirmed' : ''}`}
                      data-action="copy-email"
                      aria-label={utilities.copiedEmail ? 'Email copied' : 'Copy email'}
                      onClick={utilities.handleCopyEmail}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        {utilities.copiedEmail ? (
                          <Check size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                        ) : (
                          <Copy size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                        )}
                      </span>
                      <span>{utilities.copiedEmail ? 'Copied' : 'Email'}</span>
                    </button>

                    <button
                      type="button"
                      className="mnd-tool-btn"
                      data-action="save-vcard"
                      aria-label="Save vCard"
                      onClick={() => {
                        onClose();
                        utilities.handleDownloadVCard();
                      }}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        <UserPlus size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                      </span>
                      <span>vCard</span>
                    </button>

                    <button
                      type="button"
                      className="mnd-tool-btn"
                      data-action="share"
                      aria-label="Share link"
                      onClick={() => {
                        onClose();
                        utilities.handleShare();
                      }}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        <Share2 size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                      </span>
                      <span>Share</span>
                    </button>

                    <button
                      type="button"
                      className="mnd-tool-btn"
                      data-action="profile"
                      aria-label="Profile card"
                      onClick={() => {
                        haptic.light();
                        onClose();
                        onOpenProfile?.();
                      }}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        <User size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                      </span>
                      <span>Profile</span>
                    </button>

                    <button
                      type="button"
                      className="mnd-tool-btn"
                      data-action="preferences"
                      aria-label="Settings and preferences"
                      onClick={() => runCustomEvent('open-all-settings')}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        <Settings size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                      </span>
                      <span>Settings</span>
                    </button>

                    <button
                      type="button"
                      className="mnd-tool-btn"
                      data-action="install"
                      aria-label="Install app"
                      onClick={() => {
                        onClose();
                        utilities.handleInstallClick();
                      }}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        <Download size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                      </span>
                      <span>Install</span>
                    </button>

                    <button
                      type="button"
                      className="mnd-tool-btn"
                      data-action="admin"
                      aria-label="Admin console"
                      onClick={() => runCustomEvent('open-admin-login')}
                    >
                      <span className="mnd-tool-ico-box" aria-hidden="true">
                        <Shield size={17} strokeWidth={1.9} className="mnd-tool-ico" />
                      </span>
                      <span>Admin</span>
                    </button>
                  </div>

                  <div className="mnd-tools-footer">
                    <m.button
                      type="button"
                      className={`mnd-drawer-cta${ctaLaunching ? ' is-launching' : ''}`}
                      data-action="contact"
                      disabled={ctaLaunching}
                      whileTap={reducedMotion || ctaLaunching ? undefined : PRESS_TAP}
                      onClick={() => {
                        if (ctaLaunching) return;
                        haptic.medium();
                        if (reducedMotion) {
                          onClose();
                          onNavigate('contact');
                          return;
                        }
                        setCtaLaunching(true);
                        clearTimeout(ctaTimerRef.current);
                        ctaTimerRef.current = setTimeout(() => {
                          window.__contactSpotlightUntil = Date.now() + 2800;
                          window.dispatchEvent(new CustomEvent('contact-spotlight'));
                          onClose();
                          onNavigate('contact');
                        }, 170);
                      }}
                    >
                      <span className="mnd-cta-ico" aria-hidden="true">
                        <Mail size={15} strokeWidth={1.75} className="mnd-cta-mail" />
                        <Send size={14} strokeWidth={1.75} className="mnd-cta-send" />
                      </span>
                      <span className="mnd-cta-label">
                        {ctaLaunching ? 'Opening Contact…' : 'Start a Conversation'}
                      </span>
                    </m.button>
                  </div>
                </section>
              </div>
            </m.aside>
          </React.Fragment>
        )}
      </AnimatePresence>
    </div >,
    document.body
  );
}
