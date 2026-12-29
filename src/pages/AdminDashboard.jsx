import React, { useEffect, useState, useRef, lazy, Suspense } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from '../context/AuthContext';
import { useIsMobile } from '../context/ViewportContext';
import {
  ExternalLink, Lock, Zap, RefreshCw, LogOut, Search, Download,
  AlertTriangle, Monitor, Smartphone, ChevronDown,
  Home, BarChart3, Activity, Inbox, MessageSquareText, Sparkles,
  Palette, Briefcase, Star, BadgeCheck, GraduationCap, Award,
  Images, Eye, Settings, ShieldCheck, Bug, Bell, Command
} from 'lucide-react';
import { subscribeDiagnostics } from '../core/diagnostics/diagnosticsEngine';
import { NAV_GROUPS, ALL_NAV_ITEMS } from '../components/admin/shared/constants';
import { useDashboardStats } from '../components/admin/shared/useDashboardStats';
import { useSiteStatus } from '../components/SiteDisabledGate';
import useSessionLifecycle from '../hooks/useSessionLifecycle';
import PanelSkeleton from '../components/admin/shared/PanelSkeleton';
import AdminNotificationsPopover from '../components/admin/shared/AdminNotificationsPopover';
import AdminModeTransitionHUD from '../components/admin/shared/AdminModeTransitionHUD';
import { exportPortfolioSnapshot } from '../lib/snapshotManager';
import { motion, AnimatePresence } from 'framer-motion';
import '../components/admin/shared/adminCompact.css';

/* ── Lazy-loaded panels & shells (splits the 557 KB Admin monolith!) ── */
const loadMobileShell       = () => import('../components/admin/mobile/MobileShell');
const loadHome              = () => import('../components/admin/panels/HomePanel');
const loadAnalytics         = () => import('../components/admin/panels/AnalyticsPanel');
const loadHealth            = () => import('../components/admin/panels/PortfolioHealthPanel');
const loadInboxCrm          = () => import('../components/admin/panels/InboxCrmPanel');
const loadAiChats           = () => import('../components/admin/panels/AiChatsPanel');
const loadAiCopilot         = () => import('../components/admin/panels/AiCopilotPanel');
const loadNotifications     = () => import('../components/admin/panels/NotificationsPanel');
const loadThemeStudio       = () => import('../components/admin/panels/ThemeStudioPanel');
const loadProjects          = () => import('../components/admin/panels/ProjectsPanel');
const loadUpdates           = () => import('../components/admin/panels/UpdatesPanel');
const loadSkills            = () => import('../components/admin/panels/SkillsPanel');
const loadExperience        = () => import('../components/admin/panels/ExperiencePanel');
const loadEducation         = () => import('../components/admin/panels/EducationPanel');
const loadCertifications    = () => import('../components/admin/panels/CertificationsPanel');
const loadMoments           = () => import('../components/admin/panels/MomentsPanel');
const loadPreview           = () => import('../components/admin/panels/PortfolioPreviewPanel');
const loadSettings          = () => import('../components/admin/panels/SettingsPanel');
const loadAuthSecurity      = () => import('../components/admin/panels/AuthSecurityPanel');
const loadDiagnostics       = () => import('../components/admin/panels/DiagnosticsPanel');

const MobileShell           = lazy(loadMobileShell);
const HomePanel             = lazy(loadHome);
const AnalyticsPanel        = lazy(loadAnalytics);
const PortfolioHealthPanel  = lazy(loadHealth);
const InboxCrmPanel         = lazy(loadInboxCrm);
const AiChatsPanel          = lazy(loadAiChats);
const AiCopilotPanel        = lazy(loadAiCopilot);
const NotificationsPanel    = lazy(loadNotifications);
const ThemeStudioPanel      = lazy(loadThemeStudio);
const ProjectsPanel         = lazy(loadProjects);
const UpdatesPanel          = lazy(loadUpdates);
const SkillsPanel           = lazy(loadSkills);
const ExperiencePanel       = lazy(loadExperience);
const EducationPanel        = lazy(loadEducation);
const CertificationsPanel   = lazy(loadCertifications);
const MomentsPanel          = lazy(loadMoments);
const PortfolioPreviewPanel = lazy(loadPreview);
const SettingsPanel         = lazy(loadSettings);
const AuthSecurityPanel     = lazy(loadAuthSecurity);
const DiagnosticsPanel      = lazy(loadDiagnostics);
const AdminCommandPalette   = lazy(() => import('../components/admin/shared/AdminCommandPalette'));
const AdminLockScreen       = lazy(() => import('../components/admin/shared/AdminLockScreen'));

const PREFETCH_MAP = {
  home: loadHome,
  analytics: loadAnalytics,
  health: loadHealth,
  messages: loadInboxCrm,
  crm: loadInboxCrm,
  chats: loadAiChats,
  copilot: loadAiCopilot,
  notifications: loadNotifications,
  theme_studio: loadThemeStudio,
  projects: loadProjects,
  updates: loadUpdates,
  skills: loadSkills,
  experience: loadExperience,
  education: loadEducation,
  certifications: loadCertifications,
  moments: loadMoments,
  preview: loadPreview,
  settings: loadSettings,
  auth_security: loadAuthSecurity,
  diagnostics: loadDiagnostics,
};

const LUCIDE_MAP = {
  Home,
  BarChart3,
  Activity,
  Inbox,
  MessageSquareText,
  Sparkles,
  Palette,
  Briefcase,
  Zap,
  Star,
  BadgeCheck,
  GraduationCap,
  Award,
  Images,
  Eye,
  Settings,
  ShieldCheck,
  Bug,
  Bell,
};

function NavIcon({ name, color, className = 'pcms-nav-glyph-svg', size = 14.5 }) {
  const Icon = LUCIDE_MAP[name] || Home;
  return <Icon size={size} className={className} style={color ? { color } : undefined} strokeWidth={1.9} aria-hidden="true" />;
}

function DiagnosticsBadge() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    return subscribeDiagnostics((state) => {
      setCount((state?.issues || []).filter((i) => !i.resolved).length);
    });
  }, []);

  if (count === 0) return null;

  return (
    <span style={{
      background: 'rgba(244, 63, 94, 0.15)',
      border: '1px solid rgba(244, 63, 94, 0.35)',
      color: '#f43f5e',
      fontSize: 10,
      fontWeight: 800,
      padding: '1px 6px',
      borderRadius: 10,
      display: 'inline-flex',
      alignItems: 'center',
      fontVariantNumeric: 'tabular-nums',
    }}>
      {count}
    </span>
  );
}

function UnreadCountPill({ count }) {
  if (!count) return null;
  return (
    <span style={{
      background: 'var(--pcms-red, #EF4444)',
      color: '#fff',
      fontSize: 10,
      fontWeight: 700,
      padding: '1px 6px',
      borderRadius: 999,
      lineHeight: 1.4,
      fontVariantNumeric: 'tabular-nums',
    }}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

const VALID_TABS = ALL_NAV_ITEMS.map((n) => n.key);

function AdminDashboardDesktop({ modePreference = 'auto', onSetModePreference }) {
  const navigate = useNavigate();
  const { tab } = useParams();
  const { user, logout } = useAuth();
  const siteStatus = useSiteStatus();
  const stats = useDashboardStats();
  const [lastLogin, setLastLogin] = useState(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupToast, setBackupToast] = useState(null);
  const prefetchedRef = useRef(new Set());

  const isLocked = siteStatus.siteDisabled || siteStatus.maintenance;
  const activeTab = VALID_TABS.includes(tab) ? tab : 'home';

  const prefetchTab = (key) => {
    if (prefetchedRef.current.has(key)) return;
    const loader = PREFETCH_MAP[key];
    if (loader) {
      prefetchedRef.current.add(key);
      loader().catch(() => prefetchedRef.current.delete(key));
    }
  };

  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    }
    function handleCustomOpen() {
      setIsCommandPaletteOpen(true);
    }
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-admin-command-palette', handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-admin-command-palette', handleCustomOpen);
    };
  }, []);

  const handleExportBackup = async () => {
    setIsBackingUp(true);
    try {
      await exportPortfolioSnapshot();
      setBackupToast('Backup saved!');
      setTimeout(() => setBackupToast(null), 2500);
    } catch {}
    setIsBackingUp(false);
  };

  const handleToggleStealthMode = async () => {
    const nextState = !siteStatus.siteDisabled;
    if (!window.confirm(nextState
      ? 'Activate Emergency Stealth Mode? The live portfolio will be immediately locked into maintenance.'
      : 'Deactivate Stealth Mode? The portfolio will become publicly visible.')) {
      return;
    }
    try {
      await supabase.from('site_settings').update({ site_disabled: nextState }).eq('id', 1);
      window.dispatchEvent(new CustomEvent('pcms_data_updated', { detail: { table: 'site_settings' } }));
    } catch {}
  };

  useEffect(() => {
    if (!tab || !VALID_TABS.includes(tab)) {
      navigate('/admin/dashboard/home', { replace: true });
    }
  }, [tab, navigate]);

  const setActiveTab = (newTab) => {
    if (newTab !== tab) navigate(`/admin/dashboard/${newTab}`);
  };

  useEffect(() => {
    async function fetchLastLogin() {
      if (!user?.id) return;
      const { data } = await supabase
        .from('login_history')
        .select('logged_in_at')
        .eq('user_id', user.id)
        .eq('success', true)
        .order('logged_in_at', { ascending: false })
        .limit(2);
      if (data && data.length > 1) setLastLogin(data[1]);
    }
    fetchLastLogin();
  }, [user]);

  const {
    isLocked: isSessionScreenLocked,
    unlocking,
    unlockError,
    lockoutTimer,
    biometricSupported,
    lockSession,
    unlockWithPin,
    unlockWithBiometrics,
    handleEmergencySignOut,
  } = useSessionLifecycle();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const activeNavItem = ALL_NAV_ITEMS.find((n) => n.key === activeTab);
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const toggleGroup = (label) => setCollapsedGroups((prev) => ({ ...prev, [label]: !prev[label] }));

  return (
    <div className="pcms-scope">
      {/* ─── Sidebar ─── */}
      <aside className="pcms-sidebar" aria-label="CMS navigation">
        <div className="pcms-brand">
          <div className="pcms-brand-mark" aria-hidden="true">
            <Command size={13} strokeWidth={2.2} />
          </div>
          <div className="pcms-brand-copy">
            <div className="pcms-brand-t1">Portfolio CMS</div>
            <div className="pcms-brand-t2">Command Center</div>
          </div>
          <button
            type="button"
            className="pcms-brand-cmd"
            onClick={() => setIsCommandPaletteOpen(true)}
            title="Quick Search (Ctrl+K)"
            aria-label="Open command palette"
          >
            ⌘K
          </button>
        </div>

        <nav className="pcms-sidebar-scroll" aria-label="Sections">
          {NAV_GROUPS.map((group) => {
            const isCollapsed = collapsedGroups[group.label];
            return (
              <div key={group.label} className="pcms-nav-group">
                <button
                  type="button"
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleGroup(group.label)}
                  className="pcms-nav-label"
                  title="Collapse or expand group"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    size={11}
                    className={`pcms-nav-chev${isCollapsed ? ' is-collapsed' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {!isCollapsed && group.items.map((item) => {
                  const isActive = activeTab === item.key || (item.key === 'messages' && activeTab === 'crm');
                  return (
                    <button
                      type="button"
                      key={item.key}
                      onClick={() => setActiveTab(item.key)}
                      onMouseEnter={() => prefetchTab(item.key)}
                      onFocus={() => prefetchTab(item.key)}
                      className={`pcms-nav-item${isActive ? ' is-active' : ''}`}
                      style={{ '--item-color': item.color }}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <NavIcon name={item.lucide} color={isActive ? item.color : undefined} />
                      <span className="pcms-nav-text">{item.label}</span>
                      {item.key === 'messages' && (
                        <span className="pcms-nav-badge">
                          <UnreadCountPill count={stats.unreadMessages} />
                        </span>
                      )}
                      {item.key === 'diagnostics' && (
                        <span className="pcms-nav-badge">
                          <DiagnosticsBadge />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="pcms-sidebar-foot">
          <div className="pcms-user-row" title={user?.email || 'sujithreddy1546@gmail.com'}>
            <div className="pcms-user-avatar-wrap">
              <img
                src="/profile_photo.png"
                alt=""
                className="pcms-user-photo"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'flex';
                }}
              />
              <div className="pcms-user-fallback" aria-hidden="true">S</div>
              <span className="pcms-user-dot" aria-hidden="true" />
            </div>

            <div className="pcms-user-meta">
              <div className="pcms-user-name">Sujith Thota</div>
              <div className="pcms-user-role">Super Admin</div>
            </div>

            <button
              onClick={handleLogout}
              type="button"
              className="pcms-user-exit"
              title="Sign Out"
              aria-label="Sign out"
            >
              <LogOut size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* ─── Main Content ─── */}
      <main className="pcms-main">
        <header className="pcms-topbar">
          <div className="pcms-topbar-left">
            <NavIcon
              name={activeNavItem?.lucide || 'Home'}
              color={activeNavItem?.color || 'var(--pcms-accent, #6366f1)'}
              className="pcms-topbar-glyph"
              size={15.5}
            />
            <h1 className="pcms-topbar-title">
              {activeNavItem?.label || 'Home'}
            </h1>
            <span className="pcms-topbar-sep" aria-hidden="true" />
            <span
              className="pcms-topbar-status"
              title={
                lastLogin
                  ? `Last active: ${new Date(lastLogin.logged_in_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}`
                  : 'Active Supabase connection'
              }
            >
              <span className="pcms-topbar-status-dot" aria-hidden="true" />
              <span>Live</span>
              {stats.dbLatencyMs != null && (
                <span className="pcms-topbar-latency">{stats.dbLatencyMs}ms</span>
              )}
            </span>
          </div>

          <div className="pcms-topbar-right">
            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              className="pcms-tb-search"
              title="Quick Search (Ctrl+K or ⌘K)"
              aria-label="Open command palette"
            >
              <Search size={13} aria-hidden="true" />
              <span>Search</span>
              <kbd>⌘K</kbd>
            </button>

            <div className="pcms-tb-seg" role="group" aria-label="Viewport mode">
              <button
                type="button"
                onClick={() => onSetModePreference?.('auto')}
                title="Auto Responsive Mode"
                aria-pressed={modePreference === 'auto'}
                className={`pcms-tb-seg-btn${modePreference === 'auto' ? ' is-active' : ''}`}
              >
                Auto
              </button>
              <button
                type="button"
                onClick={() => onSetModePreference?.('desktop')}
                title="Force Desktop Workspace"
                aria-label="Desktop view"
                aria-pressed={modePreference === 'desktop'}
                className={`pcms-tb-seg-btn is-icon${modePreference === 'desktop' ? ' is-active' : ''}`}
              >
                <Monitor size={13} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onSetModePreference?.('mobile')}
                title="Switch to Mobile View"
                aria-label="Mobile view"
                aria-pressed={modePreference === 'mobile'}
                className={`pcms-tb-seg-btn is-icon${modePreference === 'mobile' ? ' is-active' : ''}`}
              >
                <Smartphone size={13} aria-hidden="true" />
              </button>
            </div>

            <span className="pcms-topbar-sep" aria-hidden="true" />

            <div className="pcms-tb-utils">
              <AdminNotificationsPopover
                unreadCount={stats.unreadMessages}
                onNavigate={(route) => setActiveTab(route)}
              />

              <button
                type="button"
                onClick={handleExportBackup}
                disabled={isBackingUp}
                className={`pcms-tb-icon-btn${backupToast ? ' is-success' : ''}`}
                title={backupToast || 'Export JSON Backup'}
                aria-label="Export JSON backup"
              >
                {isBackingUp ? <RefreshCw size={13.5} className="spin" aria-hidden="true" /> : <Download size={13.5} aria-hidden="true" />}
              </button>

              <button
                type="button"
                onClick={handleToggleStealthMode}
                className={siteStatus.siteDisabled ? 'pcms-tb-alert-pill' : 'pcms-tb-icon-btn is-warn'}
                title={siteStatus.siteDisabled ? 'Stealth Mode is Active (Site is Locked)' : 'Emergency Stealth Switch'}
                aria-label={siteStatus.siteDisabled ? 'Disable stealth mode' : 'Enable stealth mode'}
              >
                <AlertTriangle size={13.5} aria-hidden="true" />
                {siteStatus.siteDisabled && <span>Stealth ON</span>}
              </button>

              <button
                type="button"
                onClick={() => lockSession('manual')}
                className="pcms-tb-icon-btn"
                title="Lock Admin Session"
                aria-label="Lock session"
              >
                <Lock size={13.5} aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('/admin/dashboard/projects')}
              onMouseEnter={() => prefetchTab('projects')}
              className="pcms-tb-cta"
              title="Add or manage projects"
            >
              <Zap size={12.5} aria-hidden="true" />
              <span>Project</span>
            </button>

            {isLocked ? (
              <button
                type="button"
                onClick={() => navigate('/admin/dashboard/preview')}
                className="pcms-tb-live is-locked"
                title="Site is locked — open Portfolio Preview tab"
              >
                <Lock size={12} aria-hidden="true" />
                <span>Preview</span>
              </button>
            ) : (
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="pcms-tb-live"
                title="Open live portfolio"
              >
                <ExternalLink size={12} aria-hidden="true" />
                <span>Live</span>
              </a>
            )}
          </div>
        </header>

        <div className={`admin-body${activeTab === 'preview' ? ' no-padding' : ''}`}>
          <Suspense fallback={<PanelSkeleton />}>
            {activeTab === 'home'           && <HomePanel />}
            {activeTab === 'analytics'      && <AnalyticsPanel />}
            {activeTab === 'health'         && <PortfolioHealthPanel />}
            {activeTab === 'messages'       && <InboxCrmPanel initialView="list" />}
            {activeTab === 'crm'            && <InboxCrmPanel initialView="pipeline" />}
            {activeTab === 'chats'          && <AiChatsPanel />}
            {activeTab === 'copilot'        && <AiCopilotPanel />}
            {activeTab === 'notifications'  && <NotificationsPanel />}
            {activeTab === 'theme_studio'   && <ThemeStudioPanel />}
            {activeTab === 'preview'        && <PortfolioPreviewPanel />}
            {activeTab === 'projects'       && <ProjectsPanel />}
            {activeTab === 'updates'        && <UpdatesPanel />}
            {activeTab === 'skills'         && <SkillsPanel />}
            {activeTab === 'experience'     && <ExperiencePanel />}
            {activeTab === 'education'      && <EducationPanel />}
            {activeTab === 'certifications' && <CertificationsPanel />}
            {activeTab === 'moments'        && <MomentsPanel />}
            {activeTab === 'settings'       && <SettingsPanel />}
            {activeTab === 'auth_security'  && <AuthSecurityPanel />}
            {activeTab === 'diagnostics'    && <DiagnosticsPanel />}
          </Suspense>
        </div>
      </main>

      {isCommandPaletteOpen && (
        <Suspense fallback={null}>
          <AdminCommandPalette
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            onLockSession={lockSession}
          />
        </Suspense>
      )}

      {isSessionScreenLocked && (
        <Suspense fallback={null}>
          <AdminLockScreen
            userEmail={user?.email}
            unlocking={unlocking}
            unlockError={unlockError}
            lockoutTimer={lockoutTimer}
            biometricSupported={biometricSupported}
            onUnlockPin={unlockWithPin}
            onUnlockBiometrics={unlockWithBiometrics}
            onSignOut={handleEmergencySignOut}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const [modePreference, setModePreference] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('pcms_device_mode_pref') || 'auto';
    }
    return 'auto';
  });

  const responsiveIsMobile = useIsMobile();

  useEffect(() => {
    document.documentElement.classList.add('admin-mode');
    document.body.classList.add('admin-mode');
    return () => {
      document.documentElement.classList.remove('admin-mode');
      document.body.classList.remove('admin-mode');
    };
  }, []);

  const effectiveIsMobile = modePreference === 'mobile'
    ? true
    : modePreference === 'desktop'
    ? false
    : responsiveIsMobile;

  const [showHud, setShowHud] = useState(false);
  const isInitialMount = useRef(true);
  const prevModeRef = useRef(effectiveIsMobile);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (prevModeRef.current !== effectiveIsMobile) {
      prevModeRef.current = effectiveIsMobile;
      setShowHud(true);
      const timer = setTimeout(() => setShowHud(false), 750);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [effectiveIsMobile]);

  const handleSetModePreference = (pref) => {
    setModePreference(pref);
    try {
      localStorage.setItem('pcms_device_mode_pref', pref);
    } catch {}
  };

  useEffect(() => {
    const handleExternalSet = (e) => {
      if (e.detail?.mode) handleSetModePreference(e.detail.mode);
    };
    window.addEventListener('pcms_set_device_mode', handleExternalSet);
    return () => window.removeEventListener('pcms_set_device_mode', handleExternalSet);
  }, []);

  return (
    <>
      <AdminModeTransitionHUD
        targetMode={effectiveIsMobile ? 'mobile' : 'desktop'}
        isVisible={showHud}
      />

      <AnimatePresence mode="wait" initial={false}>
        {effectiveIsMobile ? (
          <motion.div
            key="admin-mobile-shell"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}
          >
            <Suspense fallback={<div style={{ padding: 20 }}><PanelSkeleton /></div>}>
              <MobileShell onSwitchToDesktop={() => handleSetModePreference('desktop')} />
            </Suspense>
          </motion.div>
        ) : (
          <motion.div
            key="admin-desktop-shell"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}
          >
            <AdminDashboardDesktop
              modePreference={modePreference}
              onSetModePreference={handleSetModePreference}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
