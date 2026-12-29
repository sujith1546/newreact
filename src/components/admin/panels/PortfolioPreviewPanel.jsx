import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSiteStatus } from '../../SiteDisabledGate';
import { Monitor, Tablet, Smartphone, Columns2, RefreshCw, ExternalLink, Eye, Wrench, ShieldAlert } from 'lucide-react';

const PREVIEW_TOKEN_KEY = 'pcms_admin_preview_bypass';
const TOKEN_TTL_MS = 5 * 60 * 1000;

function injectPreviewToken() {
  const token = `preview_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const expires = Date.now() + TOKEN_TTL_MS;
  sessionStorage.setItem(PREVIEW_TOKEN_KEY, JSON.stringify({ token, expires }));
  return token;
}

const VIEWPORTS = [
  { id: 'desktop', label: 'Desktop', Icon: Monitor, width: '100%', height: '100%' },
  { id: 'tablet', label: 'Tablet', Icon: Tablet, width: '768px', height: '1024px' },
  { id: 'mobile', label: '393×685', Icon: Smartphone, width: '393px', height: '685px' },
  { id: 'split', label: 'Compare', Icon: Columns2, width: '100%', height: '100%' },
];

const ROUTES = [
  { path: '/', label: 'Home' },
  { path: '/about', label: 'About' },
  { path: '/skills', label: 'Skills' },
  { path: '/projects', label: 'Projects' },
  { path: '/education', label: 'Education' },
  { path: '/experience', label: 'Experience' },
  { path: '/certifications', label: 'Certifications' },
  { path: '/moments', label: 'Moments' },
  { path: '/updates', label: 'Updates' },
  { path: '/contact', label: 'Contact' },
];

export default function PortfolioPreviewPanel() {
  const status = useSiteStatus();
  const iframeRef = useRef(null);
  const mobileIframeRef = useRef(null);
  const [viewport, setViewport] = useState('desktop');
  const [routePath, setRoutePath] = useState('/');
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [previewUrl, setPreviewUrl] = useState('');

  const isLocked = status.siteDisabled || status.maintenance;
  const lockType = status.siteDisabled ? 'disabled' : status.maintenance ? 'maintenance' : null;

  const buildPreviewUrl = useCallback(() => {
    injectPreviewToken();
    const cleanPath = routePath.startsWith('/') ? routePath : `/${routePath}`;
    return `${window.location.origin}${cleanPath}?admin_preview=1&_t=${Date.now()}`;
  }, [routePath]);

  useEffect(() => {
    setLoading(true);
    setPreviewUrl(buildPreviewUrl());
    // Never trap the preview behind the loader if an iframe load event is missed
    const safety = setTimeout(() => setLoading(false), 8000);
    return () => clearTimeout(safety);
  }, [refreshKey, buildPreviewUrl]);

  const sendPreviewToken = (frame) => {
    try {
      const targetWindow = frame?.contentWindow;
      if (targetWindow) {
        const stored = JSON.parse(sessionStorage.getItem(PREVIEW_TOKEN_KEY) || '{}');
        targetWindow.postMessage(
          { type: 'PCMS_ADMIN_PREVIEW', token: stored.token, expires: stored.expires },
          window.location.origin
        );
      }
    } catch {}
  };

  const handleIframeLoad = () => {
    setLoading(false);
    sendPreviewToken(iframeRef.current);
  };

  const handleRefresh = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  const handleOpenExternal = () => {
    injectPreviewToken();
    const url = `${routePath}?admin_preview=1`;
    // Omit `noopener` so browsers clone same-origin sessionStorage (needed when site is locked);
    // immediately clear opener reference for security.
    const win = window.open(url, '_blank');
    if (win) {
      try { win.opener = null; } catch {}
    }
  };

  const vp = VIEWPORTS.find((v) => v.id === viewport) || VIEWPORTS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Unified compact browser toolbar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: '7px 12px',
        background: 'var(--pcms-panel)',
        borderBottom: '1px solid var(--pcms-line)',
        flexShrink: 0,
        flexWrap: 'wrap',
      }}>
        <div className="ac-seg" role="group" aria-label="Preview viewport">
          {VIEWPORTS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              className={`ac-seg-btn${viewport === id ? ' is-active' : ''}`}
            >
              <Icon size={12.5} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Route deep-link bar */}
        <div style={{
          flex: 1,
          minWidth: 190,
          height: 28,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '0 8px',
          borderRadius: 7,
          background: 'var(--pcms-panel-2)',
          border: '1px solid var(--pcms-line)',
          fontSize: 11,
          color: 'var(--pcms-muted)',
        }} className="ac-mono">
          {isLocked ? (
            lockType === 'disabled'
              ? <ShieldAlert size={12} color="#EF4444" style={{ flexShrink: 0 }} />
              : <Wrench size={12} color="#D97706" style={{ flexShrink: 0 }} />
          ) : (
            <Eye size={12} color="#10B981" style={{ flexShrink: 0 }} />
          )}
          <span style={{ whiteSpace: 'nowrap', opacity: 0.7 }}>{window.location.origin}</span>
          <select
            aria-label="Preview route"
            value={routePath}
            onChange={(e) => setRoutePath(e.target.value)}
            style={{
              flex: 1,
              minWidth: 90,
              border: 0,
              background: 'transparent',
              color: 'var(--pcms-text)',
              fontFamily: 'inherit',
              fontSize: 11,
              fontWeight: 600,
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            {ROUTES.map((r) => (
              <option key={r.path} value={r.path}>{r.path} — {r.label}</option>
            ))}
          </select>
          <span className={`ac-pill ${isLocked ? (lockType === 'disabled' ? 'is-red' : 'is-amber') : 'is-green'}`} style={{ height: 18, fontSize: 9.5, padding: '0 6px' }}>
            {isLocked ? (lockType === 'disabled' ? 'Admin bypass' : 'Maintenance') : 'Live'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button type="button" className="ac-icon-btn" onClick={handleRefresh} title="Refresh preview" aria-label="Refresh preview">
            <RefreshCw size={13} className={loading ? 'spin' : undefined} />
          </button>
          <button type="button" className="ac-btn is-primary" onClick={handleOpenExternal}>
            <ExternalLink size={12} /> Open
          </button>
        </div>
      </div>

      {/* Iframe stage */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: viewport === 'desktop' || viewport === 'split' ? 'stretch' : 'flex-start',
        justifyContent: 'center',
        gap: viewport === 'split' ? 14 : 0,
        background: viewport === 'desktop' ? 'var(--pcms-bg)' : 'var(--pcms-panel-2)',
        overflowX: viewport === 'split' ? 'auto' : viewport === 'desktop' ? 'hidden' : 'auto',
        overflowY: viewport === 'desktop' ? 'hidden' : 'auto',
        position: 'relative',
        padding: viewport === 'desktop' ? 0 : viewport === 'split' ? 12 : 20,
        minHeight: 0,
      }}>
        {loading && (
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--pcms-panel)',
            flexDirection: 'column',
            gap: 10,
            zIndex: 2,
          }}>
            <RefreshCw size={18} className="spin" style={{ color: 'var(--pcms-accent)' }} />
            <span style={{ fontSize: 12, color: 'var(--pcms-muted)' }}>Loading {routePath}…</span>
          </div>
        )}

        <div style={{
          width: viewport === 'split' ? 'auto' : vp.width,
          flex: viewport === 'split' ? 1 : 'none',
          height: viewport === 'desktop' || viewport === 'split' ? '100%' : 'auto',
          minHeight: viewport !== 'desktop' && viewport !== 'split' ? vp.height : 0,
          minWidth: 0,
          flexShrink: viewport === 'split' ? 1 : 0,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: viewport !== 'desktop' ? '0 12px 32px rgba(0,0,0,0.2)' : 'none',
          borderRadius: viewport !== 'desktop' ? 12 : 0,
          border: viewport !== 'desktop' ? '1px solid var(--pcms-line)' : 'none',
          overflow: 'hidden',
          background: '#fff',
          transition: 'width 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
        }}>
          {previewUrl && (
            <iframe
              key={`${refreshKey}-${routePath}-main`}
              ref={iframeRef}
              src={previewUrl}
              onLoad={handleIframeLoad}
              title="Portfolio Preview"
              style={{
                flex: 1,
                width: '100%',
                height: viewport === 'desktop' || viewport === 'split' ? '100%' : vp.height,
                minHeight: viewport === 'desktop' || viewport === 'split' ? 0 : vp.height,
                border: 'none',
                display: 'block',
              }}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"
            />
          )}
        </div>

        {viewport === 'split' && previewUrl && (
          <div style={{
            width: 393,
            height: '100%',
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 12px 32px rgba(0,0,0,0.22)',
            borderRadius: 14,
            border: '1px solid var(--pcms-line)',
            overflow: 'hidden',
            background: '#fff',
          }}>
            <div style={{ height: 24, background: 'var(--pcms-panel)', borderBottom: '1px solid var(--pcms-line)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 600, color: 'var(--pcms-muted)' }} className="ac-mono">
              Mobile · 393px
            </div>
            <iframe
              key={`${refreshKey}-${routePath}-mobile`}
              ref={mobileIframeRef}
              src={previewUrl}
              onLoad={() => sendPreviewToken(mobileIframeRef.current)}
              title="Mobile Portfolio Preview"
              style={{ flex: 1, width: '100%', border: 'none', display: 'block' }}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"
            />
          </div>
        )}
      </div>
    </div>
  );
}
