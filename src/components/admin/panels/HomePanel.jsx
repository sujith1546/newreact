import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseClient';
import { useDashboardStats } from '../shared/useDashboardStats';
import { useAuth } from '../../../context/AuthContext';
import { motion } from 'framer-motion';
import {
  MessageSquare, Briefcase, Zap, Brain, Star,
  ArrowRight, Globe, Shield, Activity,
  Plus, Loader2, AlertCircle, ExternalLink,
  Sparkles, BarChart2, Users, Heart
} from 'lucide-react';
import RecruiterFunnelWidget from './RecruiterFunnelWidget';
import SecurityShieldWidget from './SecurityShieldWidget';
import { fetchCached } from '../shared/adminQueryCache';
import { subscribeDiagnostics } from '../../../core/diagnostics/diagnosticsEngine';

/* ── Animated counter hook ── */
function useCounter(end, duration = 850, loading = false) {
  const [value, setValue] = useState(0);
  const startRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    if (loading || end === 0) { setValue(end); return undefined; }
    startRef.current = performance.now();
    const step = (now) => {
      const elapsed = now - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * end));
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [end, loading, duration]);

  return value;
}

/* ── Compact KPI Cell ── */
function KpiCell({ label, value, icon: Icon, color, delta, loading, onClick }) {
  const animated = useCounter(value, 850, loading);
  return (
    <button type="button" className="ah-kpi" onClick={onClick}>
      <div className="ah-kpi-top">
        <span className="ah-kpi-label">{label}</span>
        <Icon size={13} style={{ color }} strokeWidth={2} aria-hidden="true" />
      </div>
      <div className="ah-kpi-val">
        {loading ? <Loader2 size={16} className="spin" style={{ color: 'var(--pcms-accent)' }} /> : animated}
      </div>
      {delta && <div className="ah-kpi-meta">{delta}</div>}
    </button>
  );
}

/* ── CSS scoped to HomePanel (.ah-*) ── */
const HOME_CSS = `
.ah-root {
  width: 100%;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-sizing: border-box;
  overflow-x: hidden;
}

/* Compact greeting row */
.ah-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.ah-head-left {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;
}
.ah-greeting {
  margin: 0;
  font-family: 'Space Grotesk', sans-serif;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--pcms-text);
  line-height: 1.2;
}
.ah-date {
  font-size: 11.5px;
  color: var(--pcms-muted);
  white-space: nowrap;
}
.ah-head-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.ah-status-pill {
  height: 26px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid rgba(16, 185, 129, 0.25);
  background: rgba(16, 185, 129, 0.09);
  color: #10b981;
}
.ah-status-pill.is-locked {
  border-color: rgba(239, 68, 68, 0.28);
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
}
.ah-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.ah-head-link {
  height: 26px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid var(--pcms-line);
  background: var(--pcms-panel);
  color: var(--pcms-muted);
  font-size: 11.5px;
  font-weight: 500;
  text-decoration: none;
  transition: color 0.14s ease, border-color 0.14s ease, background-color 0.14s ease;
}
.ah-head-link:hover {
  color: var(--pcms-text);
  border-color: var(--pcms-muted);
  background: var(--pcms-panel-2);
}

/* Unified horizontal KPI strip */
.ah-kpi-strip {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  border: 1px solid var(--pcms-line);
  border-radius: 12px;
  background: var(--pcms-panel);
  overflow: hidden;
}
.ah-kpi {
  padding: 12px 14px;
  border: 0;
  border-right: 1px solid var(--pcms-line);
  background: transparent;
  text-align: left;
  cursor: pointer;
  font-family: inherit;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  transition: background-color 0.14s ease;
}
.ah-kpi:last-child { border-right: none; }
.ah-kpi:hover { background: var(--pcms-panel-2); }
.ah-kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ah-kpi-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--pcms-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ah-kpi-val {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: var(--pcms-text);
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
}
.ah-kpi-meta {
  font-size: 10.5px;
  color: var(--pcms-muted-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ah-kpi-strip.is-mobile {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.ah-kpi-strip.is-mobile .ah-kpi {
  border-bottom: 1px solid var(--pcms-line);
}
.ah-kpi-strip.is-mobile .ah-kpi:nth-child(2n) { border-right: none; }
.ah-kpi-strip.is-mobile .ah-kpi:last-child {
  grid-column: span 2;
  border-right: none;
  border-bottom: none;
}

/* Balanced 2x2 Bento Grid */
.ah-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.ah-grid.is-mobile {
  grid-template-columns: 1fr;
}

.ah-card {
  border: 1px solid var(--pcms-line);
  border-radius: 12px;
  background: var(--pcms-panel);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}
.ah-card-head {
  height: 38px;
  padding: 0 14px;
  border-bottom: 1px solid var(--pcms-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
}
.ah-card-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--pcms-text);
  white-space: nowrap;
}
.ah-card-link {
  border: 0;
  background: transparent;
  padding: 0;
  color: var(--pcms-muted);
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.14s ease;
}
.ah-card-link:hover { color: var(--pcms-text); }
.ah-card-body {
  padding: 12px 14px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

/* Quick Actions — crisp 2-col compact tiles */
.ah-qa-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.ah-qa-btn {
  height: 36px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--pcms-line);
  background: var(--pcms-panel-2);
  color: var(--pcms-text);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  cursor: pointer;
  min-width: 0;
  transition: border-color 0.14s ease, background-color 0.14s ease, transform 0.1s ease;
}
.ah-qa-btn:hover {
  border-color: var(--pcms-muted);
  background: var(--pcms-panel);
}
.ah-qa-btn:active { transform: scale(0.985); }
.ah-qa-btn span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Recent Activity — sleek flat list with hairline rows */
.ah-act-list {
  max-height: 174px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  scrollbar-width: thin;
  scrollbar-color: var(--pcms-line) transparent;
}
.ah-act-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 2px;
  border-bottom: 1px solid var(--pcms-line);
  min-width: 0;
}
.ah-act-row:last-child { border-bottom: none; }
.ah-act-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.ah-act-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}
.ah-act-copy {
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.ah-act-title {
  font-size: 12px;
  font-weight: 500;
  color: var(--pcms-text);
  white-space: nowrap;
}
.ah-act-res {
  font-size: 11px;
  color: var(--pcms-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ah-act-time {
  font-family: 'IBM Plex Mono', ui-monospace, monospace;
  font-size: 10px;
  color: var(--pcms-muted-2);
  white-space: nowrap;
  flex-shrink: 0;
}

/* AI Auditor */
.ah-audit-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--pcms-muted);
}
.ah-audit-issues {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 7px 9px;
  border-radius: 8px;
  background: var(--pcms-panel-2);
  border: 1px solid var(--pcms-line);
}
.ah-audit-issue {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
}
.ah-audit-issue-text {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ah-audit-fix {
  border: 0;
  background: transparent;
  color: var(--pcms-accent, #6366f1);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}
.ah-audit-foot {
  margin-top: auto;
  padding-top: 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.ah-score-pill {
  height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid rgba(16, 185, 129, 0.25);
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
  font-variant-numeric: tabular-nums;
}
.ah-score-pill.is-warn {
  border-color: rgba(245, 158, 11, 0.28);
  background: rgba(245, 158, 11, 0.1);
  color: #d97706;
}
.ah-run-btn {
  height: 28px;
  padding: 0 11px;
  border-radius: 7px;
  border: 0;
  background: var(--pcms-text);
  color: var(--pcms-bg);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: opacity 0.14s ease;
}
.ah-run-btn:hover:not(:disabled) { opacity: 0.88; }
.ah-run-btn:disabled { opacity: 0.6; cursor: default; }

/* System Status */
.ah-sys-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5.5px 0;
  border-bottom: 1px solid var(--pcms-line);
  font-size: 12px;
}
.ah-sys-row:last-of-type { border-bottom: none; }
.ah-sys-key { color: var(--pcms-muted); }
.ah-sys-val {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 11.5px;
}
.ah-sys-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.ah-sys-btn {
  margin-top: auto;
  height: 30px;
  border-radius: 7px;
  border: 1px solid var(--pcms-line);
  background: var(--pcms-panel-2);
  color: var(--pcms-text);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  transition: border-color 0.14s ease, background-color 0.14s ease;
}
.ah-sys-btn:hover {
  border-color: var(--pcms-muted);
  background: var(--pcms-panel);
}

.ah-empty {
  text-align: center;
  padding: 20px 0;
  color: var(--pcms-muted);
  font-size: 12px;
}

.ah-root button:focus-visible,
.ah-root a:focus-visible {
  outline: 2px solid var(--pcms-accent, #6366f1);
  outline-offset: -1px;
}
`;

/* ── Main HomePanel ── */
export default function HomePanel({ isMobile = false }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const stats = useDashboardStats();
  const [recentActivity, setRecentActivity] = useState([]);
  const [siteSettings, setSiteSettings] = useState(null);
  const [activityLoading, setActivityLoading] = useState(true);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const rawName = user?.email?.split('@')[0]?.split('.')?.[0] || 'Admin';
  const firstName = rawName.charAt(0).toUpperCase() + rawName.slice(1);

  const [bugCount, setBugCount] = useState(0);

  useEffect(() => {
    return subscribeDiagnostics((state) => {
      setBugCount((state?.issues || []).filter((i) => !i.resolved).length);
    });
  }, []);

  useEffect(() => {
    let active = true;
    fetchCached(
      'home:activity_and_settings',
      async () => {
        const [actRes, setRes] = await Promise.all([
          supabase
            .from('admin_audit_logs')
            .select('id, action, resource_name, entity_type, created_at')
            .order('created_at', { ascending: false })
            .limit(12),
          supabase
            .from('site_settings')
            .select('site_disabled, maintenance_enabled, feature_experience')
            .eq('id', 1)
            .maybeSingle(),
        ]);
        return {
          activity: !actRes.error && actRes.data ? actRes.data : [],
          settings: !setRes.error ? setRes.data : null,
        };
      },
      { ttlMs: 25_000 }
    )
      .then((res) => {
        if (!active || !res) return;
        setRecentActivity(res.activity);
        setSiteSettings(res.settings);
      })
      .catch(() => {})
      .finally(() => { if (active) setActivityLoading(false); });
    return () => { active = false; };
  }, []);

  const statCards = [
    {
      key: 'messages',
      label: 'Unread',
      value: stats.unreadMessages,
      icon: MessageSquare,
      color: '#6366F1',
      delta: `${stats.totalMessages} total`,
      onClick: () => navigate('/admin/dashboard/messages'),
    },
    {
      key: 'projects',
      label: 'Projects',
      value: stats.projectCount,
      icon: Briefcase,
      color: '#10B981',
      delta: 'Live builds',
      onClick: () => navigate('/admin/dashboard/projects'),
    },
    {
      key: 'updates',
      label: 'Updates',
      value: stats.updateCount,
      icon: Zap,
      color: '#F59E0B',
      delta: 'Feed posts',
      onClick: () => navigate('/admin/dashboard/updates'),
    },
    {
      key: 'ai',
      label: 'AI Chats',
      value: stats.sessionCount,
      icon: Brain,
      color: '#8B5CF6',
      delta: 'Sessions',
      onClick: () => navigate('/admin/dashboard/chats'),
    },
    {
      key: 'skills',
      label: 'Skills',
      value: stats.skillCount,
      icon: Star,
      color: '#EC4899',
      delta: `${stats.certCount} certs`,
      onClick: () => navigate('/admin/dashboard/skills'),
    },
  ];

  const quickActions = [
    { icon: Plus, label: 'New Project', color: '#10B981', tab: 'projects' },
    { icon: MessageSquare, label: `Messages (${stats.unreadMessages})`, color: '#6366F1', tab: 'messages' },
    { icon: Sparkles, label: 'AI Co-Pilot', color: '#8B5CF6', tab: 'copilot' },
    { icon: BarChart2, label: 'Analytics', color: '#10B981', tab: 'analytics' },
    { icon: Users, label: 'Recruiter CRM', color: '#6366F1', tab: 'crm' },
    { icon: Zap, label: 'Post Update', color: '#F59E0B', tab: 'updates' },
    { icon: Heart, label: 'Health Audit', color: '#EC4899', tab: 'health' },
    { icon: Shield, label: 'Settings', color: '#8B5CF6', tab: 'settings' },
  ];

  function fmtActivityAction(action) {
    const map = {
      CREATE_PROJECT: { text: 'Project added', color: '#10B981' },
      UPDATE_PROJECT: { text: 'Project updated', color: '#6366F1' },
      DELETE_PROJECT: { text: 'Project deleted', color: '#EF4444' },
      UPDATE_SETTINGS: { text: 'Settings changed', color: '#8B5CF6' },
      CREATE_UPDATE: { text: 'Update posted', color: '#F59E0B' },
      CREATE_SKILL: { text: 'Skill added', color: '#EC4899' },
      PURGE_MESSAGES: { text: 'Messages purged', color: '#EF4444' },
    };
    return map[action] || { text: action?.replace(/_/g, ' ').toLowerCase() || 'Event', color: '#3B82F6' };
  }

  function timeAgo(ts) {
    if (!ts) return '';
    const diff = Date.now() - new Date(ts).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  }

  const actionItems = [
    stats.unreadMessages > 0 && {
      id: 'unread',
      label: `${stats.unreadMessages} unread recruiter message${stats.unreadMessages > 1 ? 's' : ''}`,
      severity: 'warn',
      tab: 'messages',
      cta: 'Reply',
    },
    bugCount > 0 && {
      id: 'bugs',
      label: `${bugCount} active runtime issue${bugCount > 1 ? 's' : ''} detected`,
      severity: 'high',
      tab: 'diagnostics',
      cta: 'Inspect',
    },
    siteSettings?.site_disabled && {
      id: 'locked',
      label: 'Portfolio is currently locked (Stealth Mode)',
      severity: 'high',
      tab: 'settings',
      cta: 'Manage',
    },
  ].filter(Boolean);

  return (
    <div className="ah-root">
      <style>{HOME_CSS}</style>

      {/* Compact Welcome Bar (Desktop Only) */}
      {!isMobile && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="ah-head"
        >
          <div className="ah-head-left">
            <h2 className="ah-greeting">{greeting}, {firstName}</h2>
            <span className="ah-date">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </div>
          <div className="ah-head-right">
            {siteSettings && (
              <span className={`ah-status-pill${siteSettings.site_disabled ? ' is-locked' : ''}`}>
                <span className="ah-status-dot" aria-hidden="true" />
                {siteSettings.site_disabled ? 'Locked' : 'Site Live'}
              </span>
            )}
            <a href="/" target="_blank" rel="noreferrer" className="ah-head-link">
              <Globe size={12} aria-hidden="true" />
              <span>View site</span>
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          </div>
        </motion.div>
      )}

      {/* Unified Compact KPI Strip */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className={`ah-kpi-strip${isMobile ? ' is-mobile' : ''}`}
        aria-label="Key metrics"
      >
        {statCards.map(({ key, ...cardProps }) => (
          <KpiCell key={key} {...cardProps} loading={stats.loading} />
        ))}
      </motion.section>

      {/* Balanced 2x2 Bento Grid */}
      <div className={`ah-grid${isMobile ? ' is-mobile' : ''}`}>
        {/* Quick Actions */}
        <section className="ah-card" aria-label="Quick actions">
          <div className="ah-card-head">
            <span className="ah-card-title">
              <Zap size={13} style={{ color: '#F59E0B' }} aria-hidden="true" />
              Quick Actions
            </span>
          </div>
          <div className="ah-card-body">
            <div className="ah-qa-grid">
              {quickActions.map(({ icon: Icon, label, color, tab }) => (
                <button
                  key={label}
                  type="button"
                  className="ah-qa-btn"
                  onClick={() => navigate(`/admin/dashboard/${tab}`)}
                >
                  <Icon size={13.5} style={{ color, flexShrink: 0 }} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Activity */}
        <section className="ah-card" aria-label="Recent activity">
          <div className="ah-card-head">
            <span className="ah-card-title">
              <Activity size={13} style={{ color: '#10B981' }} aria-hidden="true" />
              Recent Activity
            </span>
            <button
              type="button"
              className="ah-card-link"
              onClick={() => navigate('/admin/dashboard/auth_security')}
            >
              Audit log <ArrowRight size={11} aria-hidden="true" />
            </button>
          </div>
          <div className="ah-card-body">
            {activityLoading ? (
              <div className="ah-empty">
                <Loader2 size={18} className="spin" style={{ color: 'var(--pcms-accent)' }} />
              </div>
            ) : recentActivity.length === 0 ? (
              <div className="ah-empty">No activity yet.</div>
            ) : (
              <div className="ah-act-list">
                {recentActivity.map((a, i) => {
                  const info = fmtActivityAction(a.action);
                  return (
                    <div key={a.id || i} className="ah-act-row">
                      <div className="ah-act-left">
                        <span className="ah-act-dot" style={{ background: info.color }} aria-hidden="true" />
                        <div className="ah-act-copy">
                          <span className="ah-act-title">{info.text}</span>
                          {(a.resource_name || a.entity_type) && (
                            <span className="ah-act-res">{a.resource_name || a.entity_type}</span>
                          )}
                        </div>
                      </div>
                      <span className="ah-act-time">{timeAgo(a.created_at)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Action Queue (replaces duplicate auditor box & avoids bundling groq-sdk on Home) */}
        <section className="ah-card" aria-label="Action queue">
          <div className="ah-card-head">
            <span className="ah-card-title">
              <AlertCircle size={13} style={{ color: actionItems.length > 0 ? '#F59E0B' : '#10B981' }} aria-hidden="true" />
              Action Queue
            </span>
            <button
              type="button"
              className={`ah-score-pill${actionItems.length === 0 ? '' : ' is-warn'}`}
              onClick={() => navigate('/admin/dashboard/health')}
            >
              {actionItems.length === 0 ? 'All Clear' : `${actionItems.length} pending`}
            </button>
          </div>
          <div className="ah-card-body">
            {actionItems.length === 0 ? (
              <p className="ah-audit-desc">
                No urgent items waiting. Run a full content, URL, and SEO check in Health &amp; Audit anytime.
              </p>
            ) : (
              <div className="ah-audit-issues">
                {actionItems.map((iss) => (
                  <div key={iss.id} className="ah-audit-issue">
                    <span
                      className="ah-audit-issue-text"
                      style={{ color: iss.severity === 'high' ? '#ef4444' : '#d97706' }}
                    >
                      <AlertCircle size={11} style={{ flexShrink: 0 }} aria-hidden="true" />
                      <span>{iss.label}</span>
                    </span>
                    <button
                      type="button"
                      className="ah-audit-fix"
                      onClick={() => navigate(`/admin/dashboard/${iss.tab}`)}
                    >
                      {iss.cta} →
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="ah-audit-foot">
              <button
                type="button"
                className="ah-card-link"
                onClick={() => navigate('/admin/dashboard/diagnostics')}
              >
                Bug radar <ArrowRight size={11} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="ah-run-btn"
                onClick={() => navigate('/admin/dashboard/health')}
              >
                <Activity size={12} />
                <span>Open Audit</span>
              </button>
            </div>
          </div>
        </section>

        {/* System Status */}
        <section className="ah-card" aria-label="System status">
          <div className="ah-card-head">
            <span className="ah-card-title">
              <Shield size={13} style={{ color: '#8B5CF6' }} aria-hidden="true" />
              System Status
            </span>
          </div>
          <div className="ah-card-body">
            <div>
              {[
                { label: 'Supabase DB', val: 'Connected', color: '#10B981' },
                { label: 'Realtime', val: 'Active', color: '#10B981' },
                { label: 'Site Status', val: siteSettings?.site_disabled ? 'Locked' : 'Live', color: siteSettings?.site_disabled ? '#EF4444' : '#10B981' },
                { label: 'Maintenance', val: siteSettings?.maintenance_enabled ? 'On' : 'Off', color: siteSettings?.maintenance_enabled ? '#F59E0B' : 'var(--pcms-muted)' },
                { label: 'Experience', val: siteSettings?.feature_experience !== false ? 'Enabled' : 'Disabled', color: siteSettings?.feature_experience !== false ? '#10B981' : '#EF4444' },
              ].map((row) => (
                <div key={row.label} className="ah-sys-row">
                  <span className="ah-sys-key">{row.label}</span>
                  <span className="ah-sys-val" style={{ color: row.color }}>
                    <span className="ah-sys-dot" aria-hidden="true" />
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="ah-sys-btn"
              onClick={() => navigate('/admin/dashboard/settings')}
            >
              <Shield size={12.5} aria-hidden="true" />
              <span>Manage Settings</span>
              <ArrowRight size={12} aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* Telemetry Funnel & Security Widgets */}
      <RecruiterFunnelWidget />
      <SecurityShieldWidget />
    </div>
  );
}
