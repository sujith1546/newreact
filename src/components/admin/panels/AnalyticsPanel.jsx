import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Users, Layers, Download, MessageSquare, Loader2,
  RefreshCw, Eye, TrendingUp, Globe, GitBranch, Briefcase, AlertCircle
} from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';
import { fetchCached, getCached, invalidateCache } from '../shared/adminQueryCache';

function useCounter(end, duration = 650) {
  const [value, setValue] = useState(0);
  const rafRef = useRef(null);
  useEffect(() => {
    if (end === 0) { setValue(0); return undefined; }
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * end));
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [end, duration]);
  return value;
}

function KpiCell({ label, value, icon: Icon, color, suffix = '' }) {
  const animated = useCounter(value);
  return (
    <div className="ac-kpi">
      <div className="ac-kpi-top">
        <span className="ac-kpi-label">{label}</span>
        <Icon size={13} style={{ color }} strokeWidth={2} aria-hidden="true" />
      </div>
      <div className="ac-kpi-val">{animated}{suffix}</div>
    </div>
  );
}

const PAGE_COLORS = {
  home: '#6366F1', about: '#8B5CF6', projects: '#10B981', skills: '#06B6D4',
  education: '#EC4899', experience: '#F59E0B', certifications: '#F97316', moments: '#3B82F6', contact: '#EF4444'
};

function normalizeReferrer(raw) {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return 'Direct';
  try {
    if (/^https?:\/\//i.test(cleaned)) return new URL(cleaned).hostname.replace(/^www\./, '');
  } catch {}
  return cleaned;
}

const EMPTY_DATA = {
  stats: { views: 0, sections: 0, downloads: 0, contacts: 0 },
  pageData: {},
  referrers: [],
  actions: { resume_download: 0, github_click: 0, linkedin_click: 0, contact_submit: 0 },
  recentViews: [],
  hasRealData: false,
  error: null,
};

function timeAgo(ts) {
  if (!ts) return '';
  const mins = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function AnalyticsPanel() {
  const [range, setRange] = useState('30d');
  const cacheKey = `analytics:${range}`;
  const [loading, setLoading] = useState(() => !getCached(cacheKey));
  const [data, setData] = useState(() => getCached(cacheKey) || EMPTY_DATA);
  const [isLive, setIsLive] = useState(false);

  const rangeFilter = useCallback(() => {
    const now = new Date();
    if (range === '7d') { const d = new Date(now); d.setDate(d.getDate() - 7); return d.toISOString(); }
    if (range === '30d') { const d = new Date(now); d.setDate(d.getDate() - 30); return d.toISOString(); }
    return null;
  }, [range]);

  const loadData = useCallback(async (force = false) => {
    if (force || !getCached(cacheKey)) setLoading(true);
    try {
      const result = await fetchCached(
        cacheKey,
        async () => {
          const since = rangeFilter();
          let pvQuery = supabase
            .from('portfolio_analytics')
            .select('page_path, referrer, created_at', { count: 'exact' });
          if (since) pvQuery = pvQuery.gte('created_at', since);

          let actQuery = supabase.from('recruiter_events').select('event_type');
          if (since) actQuery = actQuery.gte('created_at', since);

          const [pvRes, actRes] = await Promise.all([
            pvQuery.order('created_at', { ascending: false }).limit(400),
            actQuery,
          ]);

          const errs = [pvRes.error, actRes.error].filter(Boolean);
          const pvData = !pvRes.error ? (pvRes.data || []) : [];
          const actData = !actRes.error ? (actRes.data || []) : [];

          const breakdown = {};
          const refMap = {};
          pvData.forEach((r) => {
            const raw = r.page_path || 'home';
            const p = raw.replace(/^\//, '').split('?')[0].split('/')[0] || 'home';
            breakdown[p] = (breakdown[p] || 0) + 1;
            const refLabel = normalizeReferrer(r.referrer);
            refMap[refLabel] = (refMap[refLabel] || 0) + 1;
          });

          const actCounts = { resume_download: 0, github_click: 0, linkedin_click: 0, contact_submit: 0 };
          actData.forEach((r) => {
            const t = r.event_type;
            if (t === 'resume_download') actCounts.resume_download++;
            else if (t === 'contact_click' || t === 'contact_submit') actCounts.contact_submit++;
            else if (t === 'github_click') actCounts.github_click++;
            else if (t === 'linkedin_click') actCounts.linkedin_click++;
          });

          const referrers = Object.entries(refMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);

          return {
            stats: {
              views: pvRes.count ?? pvData.length,
              sections: Object.keys(breakdown).length,
              downloads: actCounts.resume_download,
              contacts: actCounts.contact_submit,
            },
            pageData: breakdown,
            referrers,
            actions: actCounts,
            recentViews: pvData.slice(0, 10).map((v) => ({
              page: (v.page_path || 'home').replace(/^\//, '').split('?')[0] || 'home',
              referrer: normalizeReferrer(v.referrer),
              created_at: v.created_at,
            })),
            hasRealData: pvData.length > 0 || actData.length > 0,
            error: errs.length > 0 ? errs.map((e) => e.message).join('; ') : null,
          };
        },
        { ttlMs: 30_000, force }
      );
      if (result) setData(result);
    } catch {
      setData(EMPTY_DATA);
    }
    setLoading(false);
  }, [cacheKey, rangeFilter]);

  useEffect(() => { loadData(false); }, [loadData]);

  useEffect(() => {
    const channel = supabase.channel('analytics-live-feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'portfolio_analytics' }, () => {
        setIsLive(true);
        invalidateCache('analytics:');
        loadData(true);
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [loadData]);

  const handleExportCsv = () => {
    const rows = [
      ['section', 'views'],
      ...Object.entries(data.pageData),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `portfolio_analytics_${range}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const maxPageCount = Math.max(...Object.values(data.pageData), 1);
  // Show every real route present in pageData, sorted by traffic (no hardcoded allowlist dropping routes)
  const activePages = Object.entries(data.pageData)
    .sort((a, b) => b[1] - a[1])
    .map(([page]) => page);

  return (
    <div className="ac-page">
      <div className="ac-bar">
        <div className="ac-bar-left">
          <p className="ac-desc">Verified traffic &amp; recruiter conversion telemetry</p>
          <span className={`ac-pill ${data.hasRealData ? 'is-green' : ''}`}>
            <span className="ac-dot" aria-hidden="true" />
            {isLive ? 'Live' : data.hasRealData ? 'Synced' : 'No data yet'}
          </span>
        </div>
        <div className="ac-bar-right">
          <div className="ac-seg" role="group" aria-label="Time range">
            {[['7d', '7d'], ['30d', '30d'], ['all', 'All']].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`ac-seg-btn${range === key ? ' is-active' : ''}`}
                onClick={() => setRange(key)}
              >
                {label}
              </button>
            ))}
          </div>
          {data.hasRealData && (
            <button type="button" className="ac-btn" onClick={handleExportCsv} title="Export section traffic CSV">
              <Download size={12} /> CSV
            </button>
          )}
          <button type="button" className="ac-icon-btn" onClick={() => loadData(true)} title="Refresh analytics" aria-label="Refresh">
            <RefreshCw size={13} className={loading ? 'spin' : undefined} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="ac-loading"><Loader2 size={20} className="spin" /></div>
      ) : (
        <>
          {data.error && (
            <div style={{ padding: '9px 12px', borderRadius: 9, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.24)', color: '#ef4444', fontSize: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span>Analytics query warning: {data.error}</span>
            </div>
          )}

          <div className="ac-kpis">
            <KpiCell label="Page Views" value={data.stats.views} icon={Eye} color="#10B981" />
            <KpiCell label="Active Sections" value={data.stats.sections} icon={Layers} color="#6366F1" />
            <KpiCell label="Resume DLs" value={data.stats.downloads} icon={Download} color="#F59E0B" />
            <KpiCell label="Submissions" value={data.stats.contacts} icon={MessageSquare} color="#EC4899" />
          </div>

          <div className="ac-grid-2">
            {/* Section Traffic */}
            <section className="ac-card">
              <div className="ac-card-head">
                <span className="ac-card-title">
                  <Globe size={13} style={{ color: '#6366F1' }} aria-hidden="true" />
                  Traffic by Section
                </span>
                <span className="ac-card-meta ac-mono">{activePages.length} active</span>
              </div>
              <div className="ac-card-body" style={{ gap: 7 }}>
                {activePages.length === 0 ? (
                  <div className="ac-empty" style={{ padding: '20px 0' }}>
                    No page views recorded for this window yet.
                  </div>
                ) : activePages.map((page) => {
                  const count = data.pageData[page] || 0;
                  const pct = Math.round((count / maxPageCount) * 100);
                  const color = PAGE_COLORS[page] || '#6366F1';
                  return (
                    <div key={page} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--pcms-muted)', width: 88, textTransform: 'capitalize', flexShrink: 0 }}>{page}</span>
                      <div style={{ flex: 1, height: 6, background: 'var(--pcms-panel-2)', borderRadius: 99, overflow: 'hidden' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                          style={{ height: '100%', background: color, borderRadius: 99 }}
                        />
                      </div>
                      <span className="ac-mono" style={{ fontSize: 11, fontWeight: 600, color: 'var(--pcms-text)', width: 32, textAlign: 'right', flexShrink: 0 }}>{count}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recruiter Signals */}
            <section className="ac-card">
              <div className="ac-card-head">
                <span className="ac-card-title">
                  <TrendingUp size={13} style={{ color: '#F59E0B' }} aria-hidden="true" />
                  Recruiter Signals
                </span>
                <span className="ac-card-meta">Real events</span>
              </div>
              <div className="ac-card-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                  {[
                    { label: 'Resume Downloads', count: data.actions.resume_download, color: '#10B981', icon: Download },
                    { label: 'GitHub Clicks', count: data.actions.github_click, color: '#6366F1', icon: GitBranch },
                    { label: 'LinkedIn Clicks', count: data.actions.linkedin_click, color: '#3B82F6', icon: Briefcase },
                    { label: 'Contact Forms', count: data.actions.contact_submit, color: '#EC4899', icon: MessageSquare },
                  ].map(({ label, count, color, icon: Icon }) => (
                    <div
                      key={label}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 9,
                        background: 'var(--pcms-panel-2)',
                        border: '1px solid var(--pcms-line)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 11, color: 'var(--pcms-muted)', fontWeight: 500 }}>{label}</span>
                        <Icon size={12.5} style={{ color }} aria-hidden="true" />
                      </div>
                      <div className="ac-mono" style={{ fontSize: 20, fontWeight: 700, color: 'var(--pcms-text)', lineHeight: 1.15 }}>{count}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <div className="ac-grid-2">
            {/* Top Referrers */}
            <section className="ac-card">
              <div className="ac-card-head">
                <span className="ac-card-title">Top Referrers</span>
                <span className="ac-card-meta ac-mono">{data.referrers.length} sources</span>
              </div>
              <div className="ac-card-body" style={{ paddingTop: 4, paddingBottom: 4, gap: 0 }}>
                {data.referrers.length === 0 ? (
                  <div className="ac-empty" style={{ padding: '18px 0' }}>No referrer data yet.</div>
                ) : data.referrers.map(([host, count]) => (
                  <div key={host} className="ac-row">
                    <span style={{ fontSize: 12, color: 'var(--pcms-text)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{host}</span>
                    <span className="ac-pill ac-mono">{count}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Recent Visitor Sessions */}
            <section className="ac-card">
              <div className="ac-card-head">
                <span className="ac-card-title">
                  <Users size={13} style={{ color: '#10B981' }} aria-hidden="true" />
                  Recent Sessions
                </span>
                <span className="ac-card-meta ac-mono">{data.recentViews.length} shown</span>
              </div>
              <div className="ac-card-body" style={{ paddingTop: 4, paddingBottom: 4, gap: 0 }}>
                {data.recentViews.length === 0 ? (
                  <div className="ac-empty" style={{ padding: '18px 0' }}>No recent sessions yet.</div>
                ) : data.recentViews.map((v, i) => (
                  <div key={i} className="ac-row">
                    <div className="ac-row-main">
                      <span className="ac-dot" style={{ color: PAGE_COLORS[v.page] || '#6366F1' }} aria-hidden="true" />
                      <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--pcms-text)', textTransform: 'capitalize' }}>
                        {v.page || 'home'}
                      </span>
                      {v.referrer && (
                        <span className="ac-pill" style={{ height: 19, fontSize: 10 }}>{v.referrer}</span>
                      )}
                    </div>
                    <span className="ac-mono" style={{ fontSize: 10.5, color: 'var(--pcms-muted-2)', flexShrink: 0 }}>
                      {timeAgo(v.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
