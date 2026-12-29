import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase, MessageSquare, Zap, Star, BarChart3, Activity,
  Sparkles, Palette, Bug, AlertCircle, ArrowRight, Loader2, ExternalLink
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDashboardStats } from '../shared/useDashboardStats';
import { fetchCached } from '../shared/adminQueryCache';
import { subscribeDiagnostics } from '../../../core/diagnostics/diagnosticsEngine';
import { supabase } from '../../../lib/supabaseClient';
import haptic from '../../../lib/haptics';

function timeAgo(ts) {
  if (!ts) return '';
  const mins = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function MobileHomeShell() {
  const navigate = useNavigate();
  const stats = useDashboardStats();
  const [recentItems, setRecentItems] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [bugCount, setBugCount] = useState(0);

  useEffect(() => {
    return subscribeDiagnostics((state) => {
      setBugCount((state?.issues || []).filter((i) => !i.resolved).length);
    });
  }, []);

  const fetchFeedData = useCallback(async (force = false) => {
    try {
      const feed = await fetchCached(
        'mobile:home_feed',
        async () => {
          const [msgs, projs] = await Promise.all([
            supabase
              .from('contact_messages')
              .select('id, name, email, is_read, created_at')
              .order('created_at', { ascending: false })
              .limit(4),
            supabase
              .from('projects')
              .select('id, title, created_at')
              .order('created_at', { ascending: false })
              .limit(3),
          ]);
          return [
            ...(msgs.data || []).map((m) => ({
              id: `msg-${m.id}`,
              title: m.name || m.email || 'Inquiry',
              sub: m.is_read ? 'Message' : 'Unread inquiry',
              ts: m.created_at,
              color: m.is_read ? '#64748b' : '#6366f1',
              route: '/admin/dashboard/messages',
            })),
            ...(projs.data || []).map((p) => ({
              id: `proj-${p.id}`,
              title: p.title || 'Project',
              sub: 'Project',
              ts: p.created_at,
              color: '#10b981',
              route: '/admin/dashboard/projects',
            })),
          ].sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 6);
        },
        { ttlMs: 25_000, force }
      );
      setRecentItems(feed || []);
    } catch {}
    setLoadingFeed(false);
  }, []);

  useEffect(() => {
    fetchFeedData(false);
    const refresh = () => fetchFeedData(true);
    window.addEventListener('pcms_force_refresh', refresh);
    window.addEventListener('pcms_data_updated', refresh);
    return () => {
      window.removeEventListener('pcms_force_refresh', refresh);
      window.removeEventListener('pcms_data_updated', refresh);
    };
  }, [fetchFeedData]);

  const go = (route) => {
    haptic.light();
    navigate(route);
  };

  const kpis = [
    { label: 'Unread', value: stats.unreadMessages, sub: `${stats.totalMessages} total`, icon: MessageSquare, color: '#6366f1', route: '/admin/dashboard/messages' },
    { label: 'Projects', value: stats.projectCount, sub: 'Portfolio builds', icon: Briefcase, color: '#10b981', route: '/admin/dashboard/projects' },
    { label: 'Updates', value: stats.updateCount, sub: `${stats.sessionCount} AI chats`, icon: Zap, color: '#f59e0b', route: '/admin/dashboard/updates' },
    { label: 'Skills', value: stats.skillCount, sub: `${stats.certCount} certs`, icon: Star, color: '#ec4899', route: '/admin/dashboard/skills' },
  ];

  const quickActions = [
    { label: 'Analytics', icon: BarChart3, color: '#10b981', route: '/admin/dashboard/analytics' },
    { label: 'Health', icon: Activity, color: '#06b6d4', route: '/admin/dashboard/health' },
    { label: 'Co-Pilot', icon: Sparkles, color: '#8b5cf6', route: '/admin/dashboard/copilot' },
    { label: 'Theme', icon: Palette, color: '#ec4899', route: '/admin/dashboard/theme_studio' },
    { label: 'Bug Radar', icon: Bug, color: '#f43f5e', route: '/admin/dashboard/diagnostics' },
    { label: 'Live Site', icon: ExternalLink, color: '#64748b', href: '/' },
  ];

  const alerts = [
    stats.unreadMessages > 0 && {
      label: stats.unreadMessages === 1 ? '1 unread inquiry' : `${stats.unreadMessages} unread inquiries`,
      color: '#d97706',
      route: '/admin/dashboard/messages',
    },
    bugCount > 0 && {
      label: bugCount === 1 ? '1 active diagnostic issue' : `${bugCount} active diagnostic issues`,
      color: '#ef4444',
      route: '/admin/dashboard/diagnostics',
    },
  ].filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      {/* Status Banner */}
      <div className="ac-bar" style={{ padding: '0 2px' }}>
        <div className="ac-bar-left" style={{ gap: 6 }}>
          <span className="ac-pill is-green">
            <span className="ac-dot" /> Live
          </span>
          {stats.dbLatencyMs != null && (
            <span className="ac-pill ac-mono">{stats.dbLatencyMs}ms</span>
          )}
        </div>
        <span style={{ fontSize: 11, color: 'var(--pcms-muted)' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </span>
      </div>

      {/* Attention Strip */}
      {alerts.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {alerts.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => go(a.route)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '9px 12px',
                borderRadius: 10,
                border: `1px solid ${a.color}38`,
                background: `${a.color}12`,
                color: a.color,
                fontSize: 12,
                fontWeight: 600,
                fontFamily: 'inherit',
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <AlertCircle size={13.5} />
                {a.label}
              </span>
              <ArrowRight size={13} />
            </button>
          ))}
        </div>
      )}

      {/* Unified 2x2 KPI Strip */}
      <section className="am-kpis" aria-label="Overview metrics">
        {kpis.map(({ label, value, sub, icon: Icon, color, route }) => (
          <button key={label} type="button" className="am-kpi" onClick={() => go(route)}>
            <div className="ac-kpi-top">
              <span className="ac-kpi-label">{label}</span>
              <Icon size={13} color={color} strokeWidth={2} />
            </div>
            <div className="ac-kpi-val" style={{ fontSize: 22 }}>
              {stats.loading ? <Loader2 size={15} className="spin" color="var(--pcms-accent)" /> : value}
            </div>
            <div className="ac-kpi-meta">{sub}</div>
          </button>
        ))}
      </section>

      {/* Compact 3x2 Quick Actions */}
      <section className="ac-card">
        <div className="ac-card-head">
          <span className="ac-card-title">Quick Actions</span>
        </div>
        <div className="ac-card-body">
          <div className="am-qa-grid">
            {quickActions.map(({ label, icon: Icon, color, route, href }) => (
              href ? (
                <a key={label} href={href} target="_blank" rel="noreferrer" className="am-qa-btn" style={{ textDecoration: 'none' }}>
                  <Icon size={16} color={color} strokeWidth={1.9} />
                  <span>{label}</span>
                </a>
              ) : (
                <button key={label} type="button" className="am-qa-btn" onClick={() => go(route)}>
                  <Icon size={16} color={color} strokeWidth={1.9} />
                  <span>{label}</span>
                </button>
              )
            ))}
          </div>
        </div>
      </section>

      {/* Flat Hairline Recent Activity */}
      <section className="ac-card">
        <div className="ac-card-head">
          <span className="ac-card-title">Recent Activity</span>
          <button
            type="button"
            onClick={() => go('/admin/dashboard/messages')}
            style={{ border: 0, background: 'none', color: 'var(--pcms-accent)', fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0 }}
          >
            Inbox →
          </button>
        </div>
        <div className="ac-card-body" style={{ paddingTop: 2, paddingBottom: 2, gap: 0 }}>
          {loadingFeed ? (
            <div className="ac-loading" style={{ padding: 20 }}><Loader2 size={16} className="spin" /></div>
          ) : recentItems.length === 0 ? (
            <div className="ac-empty" style={{ padding: 20 }}>No recent activity.</div>
          ) : (
            recentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="ac-row"
                onClick={() => go(item.route)}
                style={{ width: '100%', border: 0, borderBottom: '1px solid var(--pcms-line)', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', padding: '9px 0' }}
              >
                <span className="ac-row-main">
                  <span className="ac-dot" style={{ color: item.color }} aria-hidden="true" />
                  <span style={{ textAlign: 'left', minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: 'var(--pcms-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</span>
                    <span style={{ display: 'block', fontSize: 10.5, color: 'var(--pcms-muted)' }}>{item.sub}</span>
                  </span>
                </span>
                <span className="ac-mono" style={{ fontSize: 10.5, color: 'var(--pcms-muted-2)', flexShrink: 0 }}>{timeAgo(item.ts)}</span>
              </button>
            ))
          )}
        </div>
      </section>
    </motion.div>
  );
}
