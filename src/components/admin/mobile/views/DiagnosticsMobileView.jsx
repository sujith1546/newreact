import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle, CheckCircle2, RefreshCw, Download, Bug,
  ShieldCheck, Trash2, Copy, Check, ChevronDown, ChevronUp,
  ExternalLink
} from 'lucide-react';
import {
  subscribeDiagnostics,
  runComprehensiveDeepScan,
  resolveIssue,
  dismissIssue,
  clearAllIssues,
  simulateTestIssue,
  exportDiagnosticsReport,
  calculateHealthScore
} from '../../../../core/diagnostics/diagnosticsEngine';
import haptic from '../../../../lib/haptics';
import { useNavigate } from 'react-router-dom';

function buildAiPrompt(issue) {
  return [
    'Please diagnose and fix this issue detected by Portfolio CMS Bug Radar:',
    `Title: ${issue.title || 'Untitled issue'}`,
    `Severity: ${issue.severity || 'unknown'}`,
    `Layer/Type: ${issue.type || 'runtime'}`,
    issue.source ? `Source: ${issue.source}` : null,
    issue.message ? `Message: ${issue.message}` : null,
    issue.count > 1 ? `Occurrences: ${issue.count}x` : null,
    issue.stack ? `\nStack trace:\n${String(issue.stack).slice(0, 1200)}` : null,
  ].filter(Boolean).join('\n');
}

function formatLastScan(ts) {
  if (!ts) return 'No scan run yet';
  const sec = Math.floor((Date.now() - ts) / 1000);
  if (sec < 10) return 'Scanned just now';
  if (sec < 60) return `Scanned ${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `Scanned ${min}m ago`;
  return `Scanned ${new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function DiagnosticsMobileView() {
  const navigate = useNavigate();
  const [diagState, setDiagState] = useState({
    issues: [],
    isScanning: false,
    scanProgress: 0,
    scanStep: '',
    lastScanTime: null,
  });

  const [activeFilter, setActiveFilter] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    const unsub = subscribeDiagnostics((state) => {
      setDiagState(state);
    });
    return () => unsub();
  }, []);

  const healthScore = useMemo(() => calculateHealthScore(diagState.issues), [diagState.issues]);
  const unresolved = useMemo(() => diagState.issues.filter((i) => !i.resolved), [diagState.issues]);

  const counts = useMemo(() => ({
    all: unresolved.length,
    critical: unresolved.filter((i) => i.severity === 'critical' || i.severity === 'error').length,
    warning: unresolved.filter((i) => i.severity === 'warning').length,
    resolved: diagState.issues.filter((i) => i.resolved).length,
  }), [diagState.issues, unresolved]);

  const filteredIssues = useMemo(() => diagState.issues.filter((issue) => {
    if (activeFilter === 'resolved') return issue.resolved;
    if (issue.resolved) return false;
    if (activeFilter === 'critical') return issue.severity === 'critical' || issue.severity === 'error';
    if (activeFilter === 'warning') return issue.severity === 'warning';
    return true;
  }), [diagState.issues, activeFilter]);

  const handleScan = async () => {
    haptic.medium();
    await runComprehensiveDeepScan();
    haptic.success();
  };

  const handleSimulate = () => {
    haptic.light();
    simulateTestIssue('error');
  };

  const handleResolve = (id, e) => {
    e?.stopPropagation();
    haptic.success();
    resolveIssue(id);
  };

  const handleDismiss = (id, e) => {
    e?.stopPropagation();
    haptic.light();
    dismissIssue(id);
  };

  const handleClearAll = () => {
    if (!diagState.issues.length) return;
    if (!window.confirm(`Clear all ${diagState.issues.length} diagnostic log(s)?`)) return;
    haptic.medium();
    clearAllIssues();
  };

  const handleCopyPrompt = async (issue, e) => {
    e?.stopPropagation();
    haptic.light();
    try {
      await navigator.clipboard.writeText(buildAiPrompt(issue));
      setCopiedId(issue.id);
      setTimeout(() => setCopiedId((prev) => (prev === issue.id ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const scoreTone = healthScore >= 85 ? 'is-green' : healthScore >= 60 ? 'is-amber' : 'is-red';
  const scoreColor = healthScore >= 85 ? '#10b981' : healthScore >= 60 ? '#d97706' : '#ef4444';
  const gaugeSize = 72;
  const gaugeR = gaugeSize / 2 - 6;
  const gaugeCirc = 2 * Math.PI * gaugeR;
  const gaugeOffset = gaugeCirc * (1 - Math.max(0, Math.min(100, healthScore)) / 100);

  return (
    <div className="am-view">
      <div className="am-scroll">
        {/* Visual Bug Radar Hero Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="amx-hero"
          style={{ gap: 10, padding: '14px 15px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--pcms-text)', letterSpacing: '-0.02em' }}>
                  Bug Radar
                </span>
                <span className={`ac-pill ${unresolved.length === 0 ? 'is-green' : 'is-red'}`} style={{ height: 18, fontSize: 9.5, padding: '0 6px' }}>
                  <span className="ac-dot" />
                  {diagState.isScanning ? 'Scanning' : unresolved.length === 0 ? 'Clean' : `${unresolved.length} open`}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--pcms-muted)', lineHeight: 1.4 }}>
                {formatLastScan(diagState.lastScanTime)}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8, fontSize: 10.5, fontWeight: 600, color: 'var(--pcms-muted)', fontVariantNumeric: 'tabular-nums' }}>
                <span><strong style={{ color: '#ef4444' }}>{counts.critical}</strong> critical</span>
                <span><strong style={{ color: '#d97706' }}>{counts.warning}</strong> warnings</span>
                <span><strong style={{ color: '#10b981' }}>{counts.resolved}</strong> fixed</span>
              </div>
            </div>

            {/* Animated SVG Health Gauge + Radar Sweep */}
            <div style={{ position: 'relative', width: gaugeSize, height: gaugeSize, flexShrink: 0 }}>
              <svg width={gaugeSize} height={gaugeSize} viewBox={`0 0 ${gaugeSize} ${gaugeSize}`} aria-label={`Health score ${healthScore}%`}>
                <circle
                  cx={gaugeSize / 2}
                  cy={gaugeSize / 2}
                  r={gaugeR}
                  fill="none"
                  stroke="var(--pcms-line)"
                  strokeWidth={5.5}
                />
                <motion.circle
                  cx={gaugeSize / 2}
                  cy={gaugeSize / 2}
                  r={gaugeR}
                  fill="none"
                  stroke={scoreColor}
                  strokeWidth={5.5}
                  strokeLinecap="round"
                  strokeDasharray={gaugeCirc}
                  initial={{ strokeDashoffset: gaugeCirc }}
                  animate={{ strokeDashoffset: gaugeOffset }}
                  transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                  transform={`rotate(-90 ${gaugeSize / 2} ${gaugeSize / 2})`}
                />
                {diagState.isScanning && (
                  <motion.circle
                    cx={gaugeSize / 2}
                    cy={gaugeSize / 2}
                    r={gaugeR - 6}
                    fill="none"
                    stroke="var(--pcms-accent, #6366f1)"
                    strokeWidth={2}
                    strokeDasharray="10 14"
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1.6, ease: 'linear' }}
                    style={{ originX: '50%', originY: '50%' }}
                  />
                )}
              </svg>
              <div style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <span className={scoreTone} style={{ fontSize: 16, fontWeight: 800, color: scoreColor, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                  {healthScore}
                </span>
                <span style={{ fontSize: 7.5, fontWeight: 700, color: 'var(--pcms-muted)', letterSpacing: '0.06em', marginTop: 2 }}>
                  HEALTH
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Action Strip */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleScan}
            disabled={diagState.isScanning}
            className="ac-btn ac-btn-primary"
            style={{ flex: 1, height: 34, justifyContent: 'center', fontSize: 12, fontWeight: 600 }}
          >
            <RefreshCw size={13} className={diagState.isScanning ? 'spin' : ''} />
            <span>{diagState.isScanning ? 'Scanning...' : 'Deep Scan'}</span>
          </motion.button>

          <button
            type="button"
            onClick={handleSimulate}
            className="ac-btn"
            style={{ height: 34, padding: '0 10px', fontSize: 11.5 }}
            title="Simulate test error"
          >
            <Bug size={13} color="#ef4444" />
            <span>Test</span>
          </button>

          <button
            type="button"
            onClick={() => { haptic.light(); exportDiagnosticsReport(); }}
            className="ac-btn"
            style={{ height: 34, width: 34, padding: 0, justifyContent: 'center' }}
            aria-label="Export diagnostics report"
            title="Export JSON report"
          >
            <Download size={13} />
          </button>

          {diagState.issues.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="ac-btn"
              style={{ height: 34, width: 34, padding: 0, justifyContent: 'center', color: '#ef4444' }}
              aria-label="Clear all diagnostics"
              title="Clear all"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>

        {/* Scan Progress */}
        {diagState.isScanning && (
          <div style={{
            padding: '9px 12px',
            borderRadius: 10,
            background: 'var(--pcms-panel)',
            border: '1px solid var(--pcms-line)',
            fontSize: 11,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--pcms-muted)', marginBottom: 5 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{diagState.scanStep}</span>
              <span style={{ fontWeight: 700, color: 'var(--pcms-text)', fontVariantNumeric: 'tabular-nums' }}>
                {diagState.scanProgress}%
              </span>
            </div>
            <div style={{ height: 3, borderRadius: 2, background: 'var(--pcms-panel-2)', overflow: 'hidden' }}>
              <div style={{
                width: `${diagState.scanProgress}%`,
                height: '100%',
                background: 'var(--pcms-accent, #6366f1)',
                transition: 'width 0.2s ease',
              }} />
            </div>
          </div>
        )}

        {/* Filter Chips */}
        <div style={{ display: 'flex', gap: 5, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 1 }}>
          {[
            { key: 'all', label: `Active (${counts.all})` },
            { key: 'critical', label: `Critical (${counts.critical})` },
            { key: 'warning', label: `Warnings (${counts.warning})` },
            { key: 'resolved', label: `Resolved (${counts.resolved})` },
          ].map((pill) => {
            const isActive = activeFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => { haptic.light(); setActiveFilter(pill.key); }}
                style={{
                  height: 27,
                  padding: '0 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: isActive ? 600 : 500,
                  border: `1px solid ${isActive ? 'var(--pcms-text)' : 'var(--pcms-line)'}`,
                  background: isActive ? 'var(--pcms-text)' : 'var(--pcms-panel)',
                  color: isActive ? 'var(--pcms-bg)' : 'var(--pcms-muted)',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Issues List */}
        {filteredIssues.length === 0 ? (
          <div style={{
            padding: '32px 18px',
            borderRadius: 12,
            background: 'var(--pcms-panel)',
            border: '1px dashed var(--pcms-line)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
          }}>
            <ShieldCheck size={28} color="#10b981" />
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--pcms-text)' }}>
              No issues in this view
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--pcms-muted)', maxWidth: 260, lineHeight: 1.45 }}>
              Run a Deep Scan to verify runtime logs, schema health, and API connectivity.
            </div>
          </div>
        ) : (
          <div style={{
            borderRadius: 12,
            background: 'var(--pcms-panel)',
            border: '1px solid var(--pcms-line)',
            overflow: 'hidden',
          }}>
            {filteredIssues.map((issue, idx) => {
              const isExpanded = expandedId === issue.id;
              const isCopied = copiedId === issue.id;
              const sevColor = issue.resolved
                ? '#10b981'
                : issue.severity === 'critical'
                  ? '#ef4444'
                  : issue.severity === 'error'
                    ? '#f43f5e'
                    : issue.severity === 'warning'
                      ? '#d97706'
                      : '#0284c7';

              return (
                <div
                  key={issue.id}
                  onClick={() => setExpandedId(isExpanded ? null : issue.id)}
                  style={{
                    padding: '11px 12px',
                    borderBottom: idx === filteredIssues.length - 1 ? 'none' : '1px solid var(--pcms-line)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                    <div style={{
                      width: 24,
                      height: 24,
                      borderRadius: 7,
                      background: `${sevColor}18`,
                      border: `1px solid ${sevColor}33`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: sevColor,
                      flexShrink: 0,
                      marginTop: 1,
                    }}>
                      {issue.resolved ? <CheckCircle2 size={12.5} /> : <AlertTriangle size={12.5} />}
                    </div>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0, flexWrap: 'wrap' }}>
                          <span style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: issue.resolved ? 'var(--pcms-muted)' : 'var(--pcms-text)',
                            textDecoration: issue.resolved ? 'line-through' : 'none',
                            lineHeight: 1.3,
                          }}>
                            {issue.title}
                          </span>
                          {(issue.count || 1) > 1 && (
                            <span style={{
                              fontSize: 9,
                              fontWeight: 700,
                              padding: '1px 5px',
                              borderRadius: 999,
                              background: `${sevColor}1f`,
                              color: sevColor,
                              fontVariantNumeric: 'tabular-nums',
                            }}>
                              {issue.count}x
                            </span>
                          )}
                        </div>
                        {issue.stack && (
                          <span style={{ color: 'var(--pcms-muted)', flexShrink: 0 }}>
                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </span>
                        )}
                      </div>

                      {issue.message && (
                        <div style={{
                          fontSize: 11,
                          color: 'var(--pcms-muted)',
                          lineHeight: 1.4,
                          marginTop: 2,
                          wordBreak: 'break-word',
                        }}>
                          {issue.message}
                        </div>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                        <span className="ac-pill" style={{ height: 20, fontSize: 9.5, textTransform: 'uppercase', padding: '0 6px' }}>
                          {issue.type || 'runtime'}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => handleCopyPrompt(issue, e)}
                          className="ac-btn"
                          style={{ height: 22, padding: '0 7px', fontSize: 10.5 }}
                          title="Copy AI debugging prompt"
                        >
                          {isCopied ? <Check size={10.5} color="#10b981" /> : <Copy size={10.5} />}
                          <span>{isCopied ? 'Copied' : 'AI Prompt'}</span>
                        </button>

                        {issue.fixTab && !issue.resolved && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              haptic.light();
                              navigate(`/admin/dashboard/${issue.fixTab}`);
                            }}
                            className="ac-btn"
                            style={{ height: 22, padding: '0 7px', fontSize: 10.5, color: 'var(--pcms-accent, #6366f1)' }}
                          >
                            <ExternalLink size={10} />
                            <span>{issue.fixActionLabel || 'Fix'}</span>
                          </button>
                        )}

                        {!issue.resolved && (
                          <button
                            type="button"
                            onClick={(e) => handleResolve(issue.id, e)}
                            className="ac-btn"
                            style={{ height: 22, padding: '0 7px', fontSize: 10.5, color: '#10b981' }}
                          >
                            <Check size={10.5} />
                            <span>Resolve</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => handleDismiss(issue.id, e)}
                          aria-label="Dismiss issue"
                          style={{
                            marginLeft: 'auto',
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--pcms-muted)',
                            padding: 4,
                            display: 'inline-flex',
                            alignItems: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {isExpanded && issue.stack && (
                    <pre style={{
                      margin: '9px 0 0',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--pcms-panel-2)',
                      border: '1px solid var(--pcms-line)',
                      fontSize: 10,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                      color: 'var(--pcms-text)',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      maxHeight: 140,
                      overflowY: 'auto',
                    }}>
                      {issue.stack}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
