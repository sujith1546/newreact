import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, animate } from 'framer-motion';
import {
  Briefcase, MessageSquare, Zap, Star, BarChart3, Activity,
  Sparkles, Palette, Bug, AlertCircle, ArrowUpRight,
  ChevronRight, Loader2, ExternalLink, Layers, Clock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDashboardStats } from '../shared/useDashboardStats';
import { fetchCached } from '../shared/adminQueryCache';
import { subscribeDiagnostics, calculateHealthScore } from '../../../core/diagnostics/diagnosticsEngine';
import { supabase } from '../../../lib/supabaseClient';
import haptic from '../../../lib/haptics';

// ── Smooth animated count-up number ──
function AnimatedNumber({ value }) {
  const numeric = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [display, setDisplay] = useState(numeric);

  useEffect(() => {
    const controls = animate(display, numeric, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numeric]);

  return <>{display}</>;
}

// ── Animated SVG Health Ring ──
function HeroHealthRing({ score, size = 76 }) {
  const pct = Math.max(0, Math.min(100, Math.round(score)));
  const r = size / 2 - 6;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  const color = pct >= 90 ? '#10b981' : pct >= 65 ? '#f59e0b' : '#ef4444';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`Health score ${pct}%`}>
        <defs>
          <linearGradient id="amxHeroRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={pct >= 90 ? '#06b6d4' : '#f97316'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--pcms-line)"
          strokeWidth={6}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#amxHeroRingGrad)"
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--pcms-text)', letterSpacing: '-0.03em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
          {pct}
        </span>
        <span style={{ fontSize: 8, fontWeight: 700, color: 'var(--pcms-muted)', letterSpacing: '0.06em', marginTop: 2 }}>
          HEALTH
        </span>
      </div>
    </div>
  );
}

// ── Animated 7-day Activity Sparkline (built from real timestamps) ──
function ActivitySparkline({ buckets }) {
  const maxVal = Math.max(1, ...buckets.map((b) => b.count));
  const width = 300;
  const height = 44;
  const padX = 4;
  const padY = 6;
  const stepX = (width - padX * 2) / Math.max(1, buckets.length - 1);

  const pts = buckets.map((b, i) => ({
    x: padX + i * stepX,
    y: height - padY - (b.count / maxVal) * (height - padY * 2),
    ...b,
  }));

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`;
  const total7d = buckets.reduce((acc, b) => acc + b.count, 0);

  return (
    <div className="amx-spark-wrap">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--pcms-muted)' }}>
          7-Day Activity Pulse
        </span>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--pcms-text)', fontVariantNumeric: 'tabular-nums' }}>
          {total7d} {total7d === 1 ? 'event' : 'events'}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 42, display: 'block', overflow: 'visible' }} aria-label="7 day activity sparkline">
        <defs>
          <linearGradient id="amxSparkFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--pcms-accent, #6366f1)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--pcms-accent, #6366f1)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={areaPath}
          fill="url(#amxSparkFill)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        />
        <motion.path
          d={linePath}
          fill="none"
          stroke="var(--pcms-accent, #6366f1)"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
        {pts.map((p, i) => (
          <motion.circle
            key={p.day}
            cx={p.x}
            cy={p.y}
            r={p.count > 0 ? 3 : 2}
            fill={p.count > 0 ? 'var(--pcms-accent, #6366f1)' : 'var(--pcms-line)'}
            stroke="var(--pcms-panel)"
            strokeWidth={1.5}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.25 + i * 0.05, type: 'spring', stiffness: 420, damping: 24 }}
          />
        ))}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
        {buckets.map((b) => (
          <span key={b.key} style={{ fontSize: 9, fontWeight: 600, color: 'var(--pcms-muted)' }}>
            {b.day}
          </span>
        ))}
      </div>
    </div>
  );
}

function timeAgo(ts) {
  if (!ts) return '';
  const mins = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function build7DayBuckets(timestamps) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  const buckets = [];
  const map = new Map();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const entry = { key, day: days[d.getDay()], count: 0 };
    buckets.push(entry);
    map.set(key, entry);
  }
  timestamps.forEach((ts) => {
    if (!ts) return;
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const entry = map.get(key);
    if (entry) entry.count += 1;
  });
  return buckets;
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.055 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] } },
};

export default function MobileHomeShell() {
  const navigate = useNavigate();
  const stats = useDashboardStats();
  const [recentItems, setRecentItems] = useState([]);
  const [sparkTimestamps, setSparkTimestamps] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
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

  const fetchFeedData = useCallback(async (force = false) => {
    try {
      const data = await fetchCached(
        'mobile:home_feed_v2',
        async () => {
          const [msgs, projs, upds] = await Promise.all([
            supabase
              .from('contact_messages')
              .select('id, name, email, is_read, created_at')
              .order('created_at', { ascending: false })
              .limit(12),
            supabase
              .from('projects')
              .select('id, title, created_at')
              .order('created_at', { ascending: false })
              .limit(8),
            supabase
              .from('updates')
              .select('id, title, created_at')
              .order('created_at', { ascending: false })
              .limit(6),
          ]);

          const items = [
            ...(msgs.data || []).slice(0, 4).map((m) => ({
              id: `msg-${m.id}`,
              title: m.name || m.email || 'Inquiry',
              sub: m.is_read ? 'Message' : 'Unread inquiry',
              ts: m.created_at,
              color: m.is_read ? '#64748b' : '#6366f1',
              Icon: MessageSquare,
              route: '/admin/dashboard/messages',
            })),
            ...(projs.data || []).slice(0, 3).map((p) => ({
              id: `proj-${p.id}`,
              title: p.title || 'Project',
              sub: 'Project published',
              ts: p.created_at,
              color: '#10b981',
              Icon: Briefcase,
              route: '/admin/dashboard/projects',
            })),
            ...(upds.data || []).slice(0, 2).map((u) => ({
              id: `upd-${u.id}`,
              title: u.title || 'Update',
              sub: 'Changelog entry',
              ts: u.created_at,
              color: '#f59e0b',
              Icon: Zap,
              route: '/admin/dashboard/updates',
            })),
          ]
            .sort((a, b) => new Date(b.ts) - new Date(a.ts))
            .slice(0, 6);

          const timestamps = [
            ...(msgs.data || []).map((m) => m.created_at),
            ...(projs.data || []).map((p) => p.created_at),
            ...(upds.data || []).map((u) => u.created_at),
          ];

          return { items, timestamps };
        },
        { ttlMs: 25_000, force }
      );
      setRecentItems(data?.items || []);
      setSparkTimestamps(data?.timestamps || []);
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

  const sparkBuckets = useMemo(() => build7DayBuckets(sparkTimestamps), [sparkTimestamps]);

  const go = (route) => {
    haptic.light();
    navigate(route);
  };

  const totalAssets = Math.max(
    1,
    (stats.projectCount || 0) + (stats.updateCount || 0) + (stats.skillCount || 0) + (stats.certCount || 0)
  );

  const mixSegments = [
    { label: 'Projects', count: stats.projectCount || 0, color: '#10b981' },
    { label: 'Updates', count: stats.updateCount || 0, color: '#f59e0b' },
    { label: 'Skills', count: stats.skillCount || 0, color: '#6366f1' },
    { label: 'Certs', count: stats.certCount || 0, color: '#ec4899' },
  ];

  const kpis = [
    {
      label: 'Unread Inbox',
      value: stats.unreadMessages || 0,
      sub: `${stats.totalMessages || 0} total inquiries`,
      pct: Math.min(100, stats.totalMessages ? Math.round(((stats.unreadMessages || 0) / stats.totalMessages) * 100) : 0),
      icon: MessageSquare,
      color: '#6366f1',
      route: '/admin/dashboard/messages',
    },
    {
      label: 'Projects',
      value: stats.projectCount || 0,
      sub: 'Live portfolio builds',
      pct: Math.min(100, Math.round(((stats.projectCount || 0) / totalAssets) * 100) + 12),
      icon: Briefcase,
      color: '#10b981',
      route: '/admin/dashboard/projects',
    },
    {
      label: 'Updates',
      value: stats.updateCount || 0,
      sub: `${stats.sessionCount || 0} AI chat sessions`,
      pct: Math.min(100, Math.round(((stats.updateCount || 0) / totalAssets) * 100) + 10),
      icon: Zap,
      color: '#f59e0b',
      route: '/admin/dashboard/updates',
    },
    {
      label: 'Skills & Certs',
      value: (stats.skillCount || 0) + (stats.certCount || 0),
      sub: `${stats.skillCount || 0} skills · ${stats.certCount || 0} certs`,
      pct: Math.min(100, Math.round((((stats.skillCount || 0) + (stats.certCount || 0)) / totalAssets) * 100)),
      icon: Star,
      color: '#ec4899',
      route: '/admin/dashboard/skills',
    },
  ];

  const quickActions = [
    { label: 'Analytics', icon: BarChart3, color: '#10b981', route: '/admin/dashboard/analytics' },
    { label: 'Health', icon: Activity, color: '#06b6d4', route: '/admin/dashboard/health' },
    { label: 'Co-Pilot', icon: Sparkles, color: '#8b5cf6', route: '/admin/dashboard/copilot' },
    { label: 'Theme', icon: Palette, color: '#ec4899', route: '/admin/dashboard/theme_studio' },
    { label: 'Bug Radar', icon: Bug, color: '#f43f5e', route: '/admin/dashboard/diagnostics' },
    { label: 'Live Site', icon: ExternalLink, color: '#3b82f6', href: '/' },
  ];

  const alerts = [
    stats.unreadMessages > 0 && {
      label: stats.unreadMessages === 1 ? '1 unread recruiter inquiry' : `${stats.unreadMessages} unread recruiter inquiries`,
      color: '#d97706',
      route: '/admin/dashboard/messages',
    },
    diag.count > 0 && {
      label: diag.count === 1 ? '1 active bug detected' : `${diag.count} active bugs detected`,
      color: '#ef4444',
      route: '/admin/dashboard/diagnostics',
    },
  ].filter(Boolean);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      {/* ── 1. Signature Hero Command Card ── */}
      <motion.section variants={itemVariants} className="amx-hero" aria-label="Portfolio command summary">
        <div className="amx-hero-grid">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
              <span className="amx-pulse-dot" aria-hidden="true" />
              <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#10b981' }}>
                {diag.count === 0 ? 'All Systems Live' : 'Attention Needed'}
              </span>
              {stats.dbLatencyMs != null && (
                <span className="ac-pill ac-mono" style={{ height: 18, fontSize: 9.5, padding: '0 6px' }}>
                  {stats.dbLatencyMs}ms
                </span>
              )}
            </div>
            <h1 style={{
              margin: 0,
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.15,
              color: 'var(--pcms-text)',
            }}>
              Command Overview
            </h1>
            <p style={{ margin: '5px 0 0', fontSize: 11.5, color: 'var(--pcms-muted)', lineHeight: 1.4 }}>
              {(stats.projectCount || 0) + (stats.updateCount || 0)} published items · {stats.totalMessages || 0} inquiries tracked
            </p>
          </div>

          <button
            type="button"
            onClick={() => go('/admin/dashboard/diagnostics')}
            style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer' }}
            aria-label="Open diagnostics"
          >
            <HeroHealthRing score={diag.healthScore} />
          </button>
        </div>

        <ActivitySparkline buckets={sparkBuckets} />
      </motion.section>

      {/* ── 2. Priority Alerts ── */}
      {alerts.length > 0 && (
        <motion.div variants={itemVariants} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {alerts.map((a) => (
            <motion.button
              key={a.label}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => go(a.route)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '10px 13px',
                borderRadius: 14,
                border: `1px solid ${a.color}40`,
                background: `${a.color}12`,
                color: a.color,
                fontSize: 12,
                fontWeight: 700,
                fontFamily: 'inherit',
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={15} />
                {a.label}
              </span>
              <ChevronRight size={15} />
            </motion.button>
          ))}
        </motion.div>
      )}

      {/* ── 3. Bento 2x2 Metric Grid ── */}
      <motion.section variants={itemVariants} className="amx-bento" aria-label="Overview metrics">
        {kpis.map(({ label, value, sub, pct, icon: Icon, color, route }) => (
          <motion.button
            key={label}
            type="button"
            whileTap={{ scale: 0.96 }}
            className="amx-metric-card"
            style={{ '--amx-tint': `${color}28` }}
            onClick={() => go(route)}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <span className="amx-metric-ico" style={{ background: `${color}1c`, color }}>
                <Icon size={15.5} strokeWidth={2.1} />
              </span>
              <ArrowUpRight size={14} color="var(--pcms-muted)" />
            </div>

            <div>
              <div className="amx-metric-num">
                {stats.loading ? (
                  <Loader2 size={18} className="spin" color={color} />
                ) : (
                  <AnimatedNumber value={value} />
                )}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--pcms-text)', marginTop: 4 }}>
                {label}
              </div>
              <div style={{ fontSize: 10, color: 'var(--pcms-muted)', marginTop: 1 }}>
                {sub}
              </div>
              <div className="amx-mini-track">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(4, pct)}%` }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  style={{ height: '100%', borderRadius: 999, background: color }}
                />
              </div>
            </div>
          </motion.button>
        ))}
      </motion.section>

      {/* ── 4. Content Mix Visual Strip ── */}
      <motion.section variants={itemVariants} className="amx-card">
        <div className="amx-card-head">
          <span className="amx-card-title">
            <Layers size={13.5} color="var(--pcms-accent, #6366f1)" />
            Portfolio Mix
          </span>
          <span className="ac-mono" style={{ fontSize: 10.5, color: 'var(--pcms-muted)', fontWeight: 600 }}>
            {(stats.projectCount || 0) + (stats.updateCount || 0) + (stats.skillCount || 0) + (stats.certCount || 0)} total
          </span>
        </div>
        <div style={{ padding: '12px 14px 13px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="amx-mix-bar">
            {mixSegments.map((seg) => (
              <motion.div
                key={seg.label}
                initial={{ width: 0 }}
                animate={{ width: `${(seg.count / totalAssets) * 100}%` }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                style={{ height: '100%', background: seg.color, minWidth: seg.count > 0 ? 6 : 0 }}
                title={`${seg.label}: ${seg.count}`}
              />
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {mixSegments.map((seg) => (
              <div key={seg.label} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--pcms-muted)', fontWeight: 600 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: seg.color, flexShrink: 0 }} />
                  {seg.label}
                </span>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--pcms-text)', fontVariantNumeric: 'tabular-nums' }}>
                  {seg.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* ── 5. Quick Launch Bento Grid ── */}
      <motion.section variants={itemVariants} className="amx-card">
        <div className="amx-card-head">
          <span className="amx-card-title">
            <Sparkles size={13.5} color="var(--pcms-accent, #6366f1)" />
            Quick Launch
          </span>
        </div>
        <div style={{ padding: 12 }}>
          <div className="amx-launch-grid">
            {quickActions.map(({ label, icon: Icon, color, route, href }) => (
              href ? (
                <motion.a
                  key={label}
                  whileTap={{ scale: 0.94 }}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="amx-launch-tile"
                >
                  <span className="amx-launch-ico" style={{ background: `${color}1a`, color }}>
                    <Icon size={16.5} strokeWidth={2} />
                  </span>
                  <span>{label}</span>
                </motion.a>
              ) : (
                <motion.button
                  key={label}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  className="amx-launch-tile"
                  onClick={() => go(route)}
                >
                  <span className="amx-launch-ico" style={{ background: `${color}1a`, color }}>
                    <Icon size={16.5} strokeWidth={2} />
                  </span>
                  <span>{label}</span>
                </motion.button>
              )
            ))}
          </div>
        </div>
      </motion.section>

      {/* ── 6. Live Activity Timeline ── */}
      <motion.section variants={itemVariants} className="amx-card">
        <div className="amx-card-head">
          <span className="amx-card-title">
            <Clock size={13.5} color="var(--pcms-accent, #6366f1)" />
            Recent Activity
          </span>
          <button
            type="button"
            onClick={() => go('/admin/dashboard/messages')}
            style={{
              border: 0,
              background: 'none',
              color: 'var(--pcms-accent, #6366f1)',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              padding: 0,
            }}
          >
            View all →
          </button>
        </div>

        <div className="amx-timeline">
          {loadingFeed ? (
            <div className="ac-loading" style={{ padding: 24 }}>
              <Loader2 size={16} className="spin" color="var(--pcms-accent)" />
            </div>
          ) : recentItems.length === 0 ? (
            <div className="ac-empty" style={{ padding: 24 }}>No recent activity yet.</div>
          ) : (
            recentItems.map(({ id, title, sub, ts, color, Icon, route }, idx) => (
              <motion.button
                key={id}
                type="button"
                className="amx-timeline-item"
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.08 + idx * 0.04, duration: 0.25 }}
                onClick={() => go(route)}
              >
                <span style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: `${color}18`,
                  color,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <Icon size={14.5} strokeWidth={2} />
                </span>
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{
                    display: 'block',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: 'var(--pcms-text)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {title}
                  </span>
                  <span style={{ display: 'block', fontSize: 10.5, color: 'var(--pcms-muted)', marginTop: 1 }}>
                    {sub}
                  </span>
                </span>
                <span className="ac-mono" style={{ fontSize: 10.5, color: 'var(--pcms-muted)', flexShrink: 0 }}>
                  {timeAgo(ts)}
                </span>
              </motion.button>
            ))
          )}
        </div>
      </motion.section>
    </motion.div>
  );
}
