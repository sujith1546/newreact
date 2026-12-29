import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  Settings, Bug, ShieldCheck, BarChart3, Activity,
  RefreshCw, Trash2, CheckCircle2, Database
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
  const [diag, setDiag] = useState({ count: 0, healthScore: 100 });

  useEffect(() => {
    return subscribeDiagnostics((state) => {
      const issues = state?.issues || [];
      setDiag({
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
      setClearFeedback('ok');
      haptic.success();
    } catch {
      setClearFeedback('err');
    }
    setIsClearingCache(false);
    setTimeout(() => setClearFeedback(null), 2200);
  }, []);

  return (
    <div className="am-view">
      <div className="am-subbar" role="tablist" aria-label="System sections">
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
              className={`am-subtab${isActive ? ' is-active' : ''}`}
            >
              {isActive && (
                <motion.span
                  layoutId="systemSubTabPill"
                  className="am-subtab-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  aria-hidden="true"
                />
              )}
              <span className="am-subtab-inner">
                <Icon size={12.5} aria-hidden="true" />
                <span>{label}</span>
                {key === 'diagnostics' && diag.count > 0 && (
                  <span className="am-badge-count">{diag.count}</span>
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
      ) : (
        <div className="am-scroll">
          {activeSubTab === 'settings' && (
            <div className="ac-bar" style={{
              padding: '8px 11px',
              borderRadius: 11,
              background: 'var(--pcms-panel)',
              border: '1px solid var(--pcms-line)',
            }}>
              <div className="ac-bar-left" style={{ gap: 6 }}>
                <span className="ac-pill is-green">
                  <Database size={10} /> DB {stats.dbLatencyMs != null ? `${stats.dbLatencyMs}ms` : 'Live'}
                </span>
                <span className={`ac-pill ${diag.count > 0 ? 'is-red' : 'is-green'}`}>
                  Health {diag.healthScore}%
                </span>
              </div>
              <button
                type="button"
                className="ac-btn"
                onClick={handleClearCache}
                disabled={isClearingCache}
                style={{ height: 26, fontSize: 11, padding: '0 9px' }}
              >
                {isClearingCache ? (
                  <RefreshCw size={11} className="spin" />
                ) : clearFeedback === 'ok' ? (
                  <CheckCircle2 size={11} color="#10b981" />
                ) : (
                  <Trash2 size={11} />
                )}
                <span>{clearFeedback === 'ok' ? 'Cleared' : 'Clear Cache'}</span>
              </button>
            </div>
          )}

          <Suspense fallback={<PanelSkeleton />}>
            {activeSubTab === 'settings' && <SettingsPanel />}
            {activeSubTab === 'auth_security' && <AuthSecurityPanel />}
            {activeSubTab === 'analytics' && <AnalyticsPanel />}
            {activeSubTab === 'health' && <PortfolioHealthPanel />}
          </Suspense>
        </div>
      )}
    </div>
  );
}
