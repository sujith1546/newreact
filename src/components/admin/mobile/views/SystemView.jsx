import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  Settings, Bug, ShieldCheck, BarChart3, Activity,
  Database, Globe, CheckCircle2, RefreshCw, Trash2,
  Zap, Server, ExternalLink, ChevronRight
} from 'lucide-react';
import { globalDataCache, fetchPromises } from '../../../../hooks/useRealtimeData';
import { subscribeDiagnostics, calculateHealthScore } from '../../../../core/diagnostics/diagnosticsEngine';
import { useDashboardStats } from '../../shared/useDashboardStats';
import { invalidateCache } from '../../shared/adminQueryCache';
import PanelSkeleton from '../../shared/PanelSkeleton';
import haptic from '../../../../lib/haptics';

const SettingsPanel = lazy(() => import('../../panels/SettingsPanel'));
const AuthSecurityPanel = lazy(() => import('../../panels/AuthSecurityPanel'));
const DiagnosticsMobileView = lazy(() => import('./DiagnosticsMobileView'));
const AnalyticsPanel = lazy(() => import('../../panels/AnalyticsPanel'));
const PortfolioHealthPanel = lazy(() => import('../../panels/PortfolioHealthPanel'));

// ── Animated circular ring for metric scores (restored from previous mobile Settings) ──
function MetricRing({ value, displayText, max = 100, color, label, sublabel, size = 68 }) {
  const pct = value == null ? 0 : Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  const R = size / 2 - 5.5;
  const circ = 2 * Math.PI * R;
  const dash = circ * (1 - pct / 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`${label}: ${displayText ?? `${pct}%`}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={R}
          fill="none"
          stroke="var(--pcms-line)"
          strokeWidth={5}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={R}
          fill="none"
          stroke={color}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: dash }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text
          x="50%"
          y="47%"
          dominantBaseline="middle"
          textAnchor="middle"
          fill="var(--pcms-text)"
          fontSize={displayText ? size * 0.2 : size * 0.23}
          fontWeight={700}
        >
          {displayText ?? pct}
        </text>
        {!displayText && (
          <text
            x="50%"
            y="68%"
            dominantBaseline="middle"
            textAnchor="middle"
            fill="var(--pcms-muted)"
            fontSize={size * 0.13}
            fontWeight={600}
          >
            %
          </text>
        )}
      </svg>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--pcms-text)' }}>{label}</div>
        {sublabel && <div style={{ fontSize: 9.5, color: 'var(--pcms-muted)', marginTop: 1 }}>{sublabel}</div>}
      </div>
    </div>
  );
}

// ── Live latency badge (real DB timing) ──
function LatencyBadge({ ms }) {
  if (ms == null) {
    return (
      <span className="ac-pill is-green" style={{ height: 24, padding: '0 10px', fontSize: 10.5 }}>
        <span className="ac-dot" />
        <span>Connected · Measuring</span>
      </span>
    );
  }
  const color = ms < 250 ? '#10b981' : ms < 700 ? '#f59e0b' : '#ef4444';
  const label = ms < 250 ? 'Fast' : ms < 700 ? 'Good' : 'Slow';
  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '4px 11px',
      borderRadius: 999,
      background: 'var(--pcms-panel-2)',
      border: '1px solid var(--pcms-line)',
      fontSize: 10.5,
      fontWeight: 600,
      color: 'var(--pcms-text)',
      fontVariantNumeric: 'tabular-nums',
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, boxShadow: `0 0 6px ${color}` }} />
      <span>{ms}ms · {label}</span>
    </span>
  );
}

const SYSTEM_SUBTABS = [
  { key: 'settings', label: 'Settings', Icon: Settings },
  { key: 'diagnostics', label: 'Bug Radar', Icon: Bug },
  { key: 'auth_security', label: 'Security', Icon: ShieldCheck },
  { key: 'analytics', label: 'Analytics', Icon: BarChart3 },
  { key: 'health', label: 'Health', Icon: Activity },
];

export default function SystemView({ activeSubTab = 'settings', onSelectSubTab }) {
  const stats = useDashboardStats();
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [clearFeedback, setClearFeedback] = useState(null);
  const [cacheUsedKb, setCacheUsedKb] = useState(0);
  const [diagnosticsSummary, setDiagnosticsSummary] = useState({ count: 0, healthScore: 100 });

  useEffect(() => {
    let total = 0;
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('swr_cache_') || key.startsWith('cache_')) {
        try { total += (localStorage.getItem(key) || '').length * 2; } catch (_) {}
      }
    }
    setCacheUsedKb(Math.round(total / 1024));
  }, []);

  useEffect(() => {
    return subscribeDiagnostics((state) => {
      const issues = state?.issues || [];
      setDiagnosticsSummary({
        count: issues.filter((i) => !i.resolved).length,
        healthScore: calculateHealthScore(issues),
      });
    });
  }, []);

  const handleClearCache = useCallback(async () => {
    haptic.medium();
    setIsClearingCache(true);
    setClearFeedback(null);
    try {
      invalidateCache();
      Object.keys(globalDataCache).forEach((k) => delete globalDataCache[k]);
      Object.keys(fetchPromises).forEach((k) => delete fetchPromises[k]);
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('swr_cache_') || key.startsWith('cache_')) {
          localStorage.removeItem(key);
        }
      });
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n)));
      }
      window.dispatchEvent(new CustomEvent('pcms_force_refresh'));
      await new Promise((r) => setTimeout(r, 450));
      setCacheUsedKb(0);
      setClearFeedback('success');
      haptic.success();
    } catch {
      setClearFeedback('error');
    }
    setIsClearingCache(false);
    setTimeout(() => setClearFeedback(null), 2500);
  }, []);

  const maxCacheKb = 512;
  const cacheHealthPct = Math.max(0, Math.min(100, 100 - Math.round((cacheUsedKb / maxCacheKb) * 100)));
  const speedPct = stats.dbLatencyMs == null
    ? null
    : Math.max(15, Math.min(100, Math.round(100 - (stats.dbLatencyMs / 1000) * 70)));

  return (
    <div className="am-view">
      <div className="amx-subbar" role="tablist" aria-label="System sections">
        {SYSTEM_SUBTABS.map(({ key, label, Icon }) => {
          const isActive = activeSubTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                haptic.light();
                onSelectSubTab?.(key);
              }}
              className={`amx-subtab${isActive ? ' is-active' : ''}`}
            >
              {isActive && (
                <motion.span
                  layoutId="systemSubTabPill"
                  className="amx-subtab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  aria-hidden="true"
                />
              )}
              <span className="amx-subtab-inner">
                <Icon size={13} aria-hidden="true" />
                <span>{label}</span>
                {key === 'diagnostics' && diagnosticsSummary.count > 0 && (
                  <span className="am-badge-count">{diagnosticsSummary.count}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {activeSubTab === 'diagnostics' ? (
        <Suspense fallback={<div className="am-scroll"><PanelSkeleton /></div>}>
          <DiagnosticsMobileView />
        </Suspense>
      ) : activeSubTab === 'auth_security' ? (
        <div className="am-scroll">
          <Suspense fallback={<PanelSkeleton />}>
            <AuthSecurityPanel isMobileView={true} />
          </Suspense>
        </div>
      ) : activeSubTab === 'analytics' ? (
        <div className="am-scroll">
          <Suspense fallback={<PanelSkeleton />}>
            <AnalyticsPanel />
          </Suspense>
        </div>
      ) : activeSubTab === 'health' ? (
        <div className="am-scroll">
          <Suspense fallback={<PanelSkeleton />}>
            <PortfolioHealthPanel />
          </Suspense>
        </div>
      ) : (
        <div className="am-scroll" style={{ gap: 14 }}>
          {/* ── Restored Bug & Issue Radar Banner Card ── */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            whileTap={{ scale: 0.985 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              haptic.light();
              onSelectSubTab?.('diagnostics');
            }}
            style={{
              width: '100%',
              padding: '13px 15px',
              borderRadius: 16,
              background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.08) 0%, rgba(99, 102, 241, 0.08) 100%)',
              border: '1px solid rgba(244, 63, 94, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              textAlign: 'left',
              fontFamily: 'inherit',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <div style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'rgba(244, 63, 94, 0.14)',
                border: '1px solid rgba(244, 63, 94, 0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#f43f5e',
                flexShrink: 0,
              }}>
                <Bug size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--pcms-text)' }}>
                    Bug &amp; Issue Radar
                  </span>
                  <span style={{
                    fontSize: 9,
                    fontWeight: 800,
                    padding: '1px 6px',
                    borderRadius: 8,
                    background: diagnosticsSummary.healthScore >= 90 ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.14)',
                    color: diagnosticsSummary.healthScore >= 90 ? '#10b981' : '#d97706',
                    fontVariantNumeric: 'tabular-nums',
                  }}>
                    {diagnosticsSummary.healthScore}% HEALTH
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--pcms-muted)', marginTop: 2 }}>
                  {diagnosticsSummary.count === 0
                    ? 'Zero errors · Tap to run deep scan'
                    : `${diagnosticsSummary.count} issue(s) flagged · Tap to inspect`}
                </div>
              </div>
            </div>
            <ChevronRight size={16} color="var(--pcms-muted)" style={{ flexShrink: 0 }} />
          </motion.button>

          {/* ── Restored System Architecture + 3-Ring Telemetry Card ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={{
              padding: '14px 15px',
              borderRadius: 16,
              background: 'var(--pcms-panel)',
              border: '1px solid var(--pcms-line)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={16} style={{ color: 'var(--pcms-accent, #6366f1)' }} />
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--pcms-text)' }}>
                  System Architecture
                </span>
              </div>
              <span className="ac-pill is-green" style={{ height: 20, fontSize: 9.5, fontWeight: 700 }}>
                <span className="ac-dot" />
                ONLINE
              </span>
            </div>

            {/* Status Chips */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { Icon: Database, label: 'Supabase DB' },
                { Icon: Globe, label: 'Edge CDN' },
                { Icon: CheckCircle2, label: 'Auth Ready' },
              ].map(({ Icon, label }) => (
                <span
                  key={label}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '4px 9px',
                    borderRadius: 999,
                    background: 'var(--pcms-panel-2)',
                    border: '1px solid var(--pcms-line)',
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: 'var(--pcms-text)',
                  }}
                >
                  <Icon size={11.5} color="var(--pcms-accent, #6366f1)" />
                  {label}
                </span>
              ))}
            </div>

            {/* 3 Animated Metric Rings */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
              paddingTop: 6,
              borderTop: '1px solid var(--pcms-line)',
            }}>
              <MetricRing
                value={diagnosticsSummary.healthScore}
                color="#10b981"
                label="Health"
                sublabel="Live scan"
              />
              <MetricRing
                value={cacheHealthPct}
                color="var(--pcms-accent, #6366f1)"
                label="Cache"
                sublabel={`${cacheUsedKb}KB used`}
              />
              <MetricRing
                value={speedPct}
                displayText={stats.dbLatencyMs == null ? '—' : undefined}
                color="#f59e0b"
                label="Speed"
                sublabel={stats.dbLatencyMs != null ? `${stats.dbLatencyMs}ms DB` : 'Measuring'}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <LatencyBadge ms={stats.dbLatencyMs} />
            </div>
          </motion.div>

          {/* ── Restored Maintenance Actions Card ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={{
              padding: '13px 15px',
              borderRadius: 16,
              background: 'var(--pcms-panel)',
              border: '1px solid var(--pcms-line)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Zap size={12.5} style={{ color: 'var(--pcms-accent, #6366f1)' }} />
              <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--pcms-muted)' }}>
                Maintenance
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={handleClearCache}
                disabled={isClearingCache}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--pcms-panel-2)',
                  border: '1px solid var(--pcms-line)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontFamily: 'inherit',
                  width: '100%',
                }}
              >
                <div style={{
                  width: 30,
                  height: 30,
                  borderRadius: 9,
                  background: clearFeedback === 'success' ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: clearFeedback === 'success' ? '#10b981' : '#ef4444',
                  flexShrink: 0,
                }}>
                  {clearFeedback === 'success' ? <CheckCircle2 size={15} /> : <Trash2 size={15} />}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--pcms-text)' }}>
                    {isClearingCache ? 'Clearing...' : clearFeedback === 'success' ? 'Cache Cleared!' : 'Purge Cache & Refresh'}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--pcms-muted)', marginTop: 1 }}>
                    {cacheUsedKb > 0 ? `${cacheUsedKb}KB in storage + service worker` : 'Purges client-side SWR & cache'}
                  </div>
                </div>
                {isClearingCache && <RefreshCw size={13} color="var(--pcms-muted)" className="spinning" style={{ flexShrink: 0 }} />}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => { haptic.light(); window.open('https://supabase.com/dashboard', '_blank', 'noopener,noreferrer'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--pcms-panel-2)',
                  border: '1px solid var(--pcms-line)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontFamily: 'inherit',
                  width: '100%',
                }}
              >
                <div style={{
                  width: 30,
                  height: 30,
                  borderRadius: 9,
                  background: 'color-mix(in srgb, var(--pcms-accent, #6366f1) 12%, transparent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--pcms-accent, #6366f1)',
                  flexShrink: 0,
                }}>
                  <Server size={15} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--pcms-text)' }}>Open Supabase Console</div>
                  <div style={{ fontSize: 10, color: 'var(--pcms-muted)', marginTop: 1 }}>Tables, authentication, and database</div>
                </div>
                <ExternalLink size={12.5} color="var(--pcms-muted)" style={{ flexShrink: 0 }} />
              </motion.button>
            </div>
          </motion.div>

          {/* ── Restored Apple-Style Mobile Settings Panel ── */}
          <Suspense fallback={<PanelSkeleton />}>
            <SettingsPanel isMobileView={true} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
