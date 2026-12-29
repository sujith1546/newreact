import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle, AlertTriangle, Info, CheckCircle2,
  ArrowRight, Loader2, RefreshCw, TrendingUp
} from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';

const HISTORY_KEY = 'pcms_health_history';

function getGrade(score) {
  if (score >= 90) return { letter: 'A', color: '#10B981', label: 'Executive Quality' };
  if (score >= 75) return { letter: 'B', color: '#3B82F6', label: 'Strong Portfolio' };
  if (score >= 60) return { letter: 'C', color: '#F59E0B', label: 'Needs Attention' };
  if (score >= 40) return { letter: 'D', color: '#F97316', label: 'Incomplete' };
  return { letter: 'F', color: '#EF4444', label: 'Critical Deficits' };
}

function ScoreGauge({ score, loading }) {
  const { letter, color, label } = getGrade(score);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
      <div style={{ position: 'relative', width: 108, height: 108, flexShrink: 0 }}>
        <svg width="108" height="108" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="54" cy="54" r={radius} fill="none" stroke="var(--pcms-line)" strokeWidth={8} />
          {!loading && (
            <motion.circle
              cx="54"
              cy="54"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth={8}
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          )}
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          {loading ? (
            <Loader2 size={20} className="spin" style={{ color: 'var(--pcms-accent)' }} />
          ) : (
            <>
              <span className="ac-mono" style={{ fontSize: 26, fontWeight: 700, color, lineHeight: 1 }}>{score}</span>
              <span style={{ fontSize: 10, color: 'var(--pcms-muted)', fontWeight: 500 }}>/ 100</span>
            </>
          )}
        </div>
      </div>
      {!loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--pcms-text)', fontFamily: "'Space Grotesk', sans-serif" }}>
              Grade {letter}
            </span>
            <span className="ac-pill" style={{ borderColor: `${color}40`, background: `${color}14`, color }}>
              {label}
            </span>
          </div>
          <span style={{ fontSize: 12, color: 'var(--pcms-muted)' }}>
            Automated audit across projects, skills, credentials &amp; inbox.
          </span>
        </div>
      )}
    </div>
  );
}

export default function PortfolioHealthPanel() {
  const TOTAL_CHECKS = 8;
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState(null);
  const [auditError, setAuditError] = useState(null);
  const [issues, setIssues] = useState([]);
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); }
    catch { return []; }
  });

  const runAudit = useCallback(async () => {
    setLoading(true);
    setAuditError(null);
    const foundIssues = [];

    try {
      const [projRes, skillRes, unreadRes, certRes, settingsRes] = await Promise.all([
        supabase.from('projects').select('title, description, github_url, live_url, tags'),
        supabase.from('skills').select('id', { count: 'exact', head: true }),
        supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('is_read', false).eq('is_archived', false).eq('is_spam', false).lt('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
        supabase.from('certifications').select('id', { count: 'exact', head: true }),
        supabase.from('site_settings').select('resume_url').eq('id', 1).maybeSingle(),
      ]);

      const queryErrors = [projRes.error, skillRes.error, unreadRes.error, certRes.error, settingsRes.error].filter(Boolean);
      if (queryErrors.length > 0) {
        setAuditError(queryErrors.map((e) => e.message).join('; '));
        setScore(null);
        setIssues([]);
        setLoading(false);
        return;
      }

      const projects = projRes.data || [];
      const noDesc = projects.filter(p => !p.description || p.description.trim().length < 15);
      if (noDesc.length > 0) {
        foundIssues.push({ id: 'no-desc', severity: 'high', title: `${noDesc.length} project(s) missing full descriptions`, detail: noDesc.map(p => p.title).slice(0, 3).join(', '), fixTab: 'projects' });
      }
      const noLinks = projects.filter(p => (!p.github_url || p.github_url === '#') && (!p.live_url || p.live_url === '#'));
      if (noLinks.length > 0) {
        foundIssues.push({ id: 'no-links', severity: 'medium', title: `${noLinks.length} project(s) without live link or repo`, detail: 'Recruiters cannot verify working implementations', fixTab: 'projects' });
      }
      const badUrls = projects.filter(p =>
        [p.github_url, p.live_url].some(u => u && u !== '#' && !/^https?:\/\/\S+\.\S+/i.test(u.trim()))
      );
      if (badUrls.length > 0) {
        foundIssues.push({ id: 'bad-urls', severity: 'high', title: `${badUrls.length} project(s) have invalid URL format`, detail: badUrls.map(p => p.title).slice(0, 3).join(', '), fixTab: 'projects' });
      }
      const noStack = projects.filter(p => !p.tags || (Array.isArray(p.tags) && p.tags.length === 0));
      if (noStack.length > 0) {
        foundIssues.push({ id: 'no-stack', severity: 'low', title: `${noStack.length} project(s) missing tech stack tags`, detail: 'Keywords help technical recruiter search ranking', fixTab: 'projects' });
      }

      const skillCount = skillRes.count || 0;
      if (skillCount < 8) {
        foundIssues.push({ id: 'few-skills', severity: 'medium', title: `Only ${skillCount} skills listed`, detail: 'Aim for 10–15 core competencies across languages & frameworks', fixTab: 'skills' });
      }

      const oldUnread = unreadRes.count || 0;
      if (oldUnread > 0) {
        foundIssues.push({ id: 'old-unread', severity: 'high', title: `${oldUnread} unread recruiter message(s) older than 7 days`, detail: 'Prompt response time directly impacts interview conversion', fixTab: 'messages' });
      }

      const certCount = certRes.count || 0;
      if (certCount < 2) {
        foundIssues.push({ id: 'few-certs', severity: 'low', title: `Only ${certCount} certification credential(s)`, detail: 'Cloud and deep learning credentials increase recruiter trust', fixTab: 'certifications' });
      }

      const resumeUrl = (settingsRes.data?.resume_url || '').trim();
      if (!resumeUrl) {
        foundIssues.push({ id: 'no-resume', severity: 'high', title: 'Resume PDF URL is unconfigured', detail: 'Set a resume URL or upload a PDF in Settings → Links & Assets', fixTab: 'settings' });
      }
    } catch (err) {
      setAuditError(err?.message || 'Unable to reach Supabase to run audit.');
      setScore(null);
      setIssues([]);
      setLoading(false);
      return;
    }

    const deductions = foundIssues.reduce((acc, i) => acc + ({ high: 15, medium: 8, low: 3 }[i.severity] || 0), 0);
    const finalScore = Math.max(0, 100 - deductions);

    setScore(finalScore);
    setIssues(foundIssues);

    const todayKey = new Date().toISOString().slice(0, 10);
    const newEntry = {
      key: todayKey,
      score: finalScore,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      issueCount: foundIssues.length,
    };
    setHistory(prev => {
      const updated = [newEntry, ...prev.filter(p => (p.key || p.date) !== todayKey && p.date !== newEntry.date)].slice(0, 5);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });

    setLoading(false);
  }, []);

  useEffect(() => { runAudit(); }, [runAudit]);

  const highIssues = issues.filter(i => i.severity === 'high');
  const medIssues = issues.filter(i => i.severity === 'medium');
  const lowIssues = issues.filter(i => i.severity === 'low');

  return (
    <div className="ac-page">
      <div className="ac-bar">
        <div className="ac-bar-left">
          <p className="ac-desc">Automated quality &amp; completeness audit with one-click fixes</p>
          {!loading && score !== null && (
            <span className={`ac-pill ${issues.length === 0 ? 'is-green' : highIssues.length > 0 ? 'is-red' : 'is-amber'}`}>
              {issues.length === 0 ? 'All checks passed' : `${issues.length} finding${issues.length > 1 ? 's' : ''}`}
            </span>
          )}
        </div>
        <div className="ac-bar-right">
          <button type="button" className="ac-btn is-primary" onClick={runAudit} disabled={loading}>
            {loading ? <Loader2 size={12.5} className="spin" /> : <RefreshCw size={12.5} />}
            <span>{loading ? 'Auditing…' : 'Re-run Audit'}</span>
          </button>
        </div>
      </div>

      {auditError && (
        <div style={{ padding: '10px 12px', borderRadius: 9, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.24)', color: '#ef4444', fontSize: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
          <AlertCircle size={14} style={{ flexShrink: 0 }} />
          <span>Audit failed instead of reporting a false 100/100: {auditError}</span>
        </div>
      )}

      <div className="ac-kpis">
        <div className="ac-kpi">
          <div className="ac-kpi-top"><span className="ac-kpi-label">High Priority</span><AlertCircle size={13} color="#EF4444" /></div>
          <div className="ac-kpi-val" style={{ color: highIssues.length > 0 ? '#EF4444' : undefined }}>{loading || auditError ? '—' : highIssues.length}</div>
        </div>
        <div className="ac-kpi">
          <div className="ac-kpi-top"><span className="ac-kpi-label">Medium</span><AlertTriangle size={13} color="#F59E0B" /></div>
          <div className="ac-kpi-val">{loading || auditError ? '—' : medIssues.length}</div>
        </div>
        <div className="ac-kpi">
          <div className="ac-kpi-top"><span className="ac-kpi-label">Low</span><Info size={13} color="#64748B" /></div>
          <div className="ac-kpi-val">{loading || auditError ? '—' : lowIssues.length}</div>
        </div>
        <div className="ac-kpi">
          <div className="ac-kpi-top"><span className="ac-kpi-label">Verified</span><CheckCircle2 size={13} color="#10B981" /></div>
          <div className="ac-kpi-val" style={{ color: '#10B981' }}>{loading || auditError ? '—' : Math.max(0, TOTAL_CHECKS - issues.length)}</div>
        </div>
      </div>

      <div className="ac-grid-2">
        <section className="ac-card">
          <div className="ac-card-head">
            <span className="ac-card-title">Overall Score</span>
            <span className="ac-card-meta ac-mono">Target ≥ 90</span>
          </div>
          <div className="ac-card-body" style={{ justifyContent: 'center' }}>
            {auditError ? (
              <div className="ac-empty" style={{ padding: '24px 0' }}>Score unavailable until audit succeeds.</div>
            ) : (
              <ScoreGauge score={score ?? 100} loading={loading} />
            )}
          </div>
        </section>

        <section className="ac-card">
          <div className="ac-card-head">
            <span className="ac-card-title">
              <TrendingUp size={13} style={{ color: '#6366F1' }} aria-hidden="true" />
              Score History
            </span>
            <span className="ac-card-meta">Recent runs</span>
          </div>
          <div className="ac-card-body" style={{ justifyContent: 'flex-end' }}>
            {history.length === 0 ? (
              <div className="ac-empty" style={{ padding: '18px 0' }}>No history recorded yet.</div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 92 }}>
                {history.slice().reverse().map((h, i) => {
                  const { color } = getGrade(h.score);
                  return (
                    <div key={h.key || `${h.date}-${i}`} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: 4 }}>
                      <span className="ac-mono" style={{ fontSize: 10, fontWeight: 600, color }}>{h.score}</span>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${Math.max(8, h.score * 0.72)}%` }}
                        transition={{ duration: 0.5, delay: i * 0.06 }}
                        style={{ width: '100%', maxWidth: 42, background: color, borderRadius: '4px 4px 0 0', opacity: 0.85 }}
                      />
                      <span style={{ fontSize: 10, color: 'var(--pcms-muted)' }}>{h.date}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {!loading && !auditError && issues.length === 0 && score !== null && (
        <section className="ac-card">
          <div className="ac-card-body" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: '14px 16px' }}>
            <CheckCircle2 size={18} color="#10B981" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--pcms-text)' }}>All {TOTAL_CHECKS} automated checks passed</div>
              <div style={{ fontSize: 11.5, color: 'var(--pcms-muted)' }}>Projects, URLs, tags, skills, certifications, inbox SLA, and resume link look solid.</div>
            </div>
          </div>
        </section>
      )}

      {!loading && !auditError && issues.length > 0 && (
        <section className="ac-card">
          <div className="ac-card-head">
            <span className="ac-card-title">
              <AlertCircle size={13} style={{ color: '#EF4444' }} aria-hidden="true" />
              Actionable Findings
            </span>
            <span className="ac-card-meta ac-mono">{issues.length} open</span>
          </div>
          <div className="ac-card-body" style={{ paddingTop: 4, paddingBottom: 4, gap: 0 }}>
            {[...highIssues, ...medIssues, ...lowIssues].map(issue => {
              const color = issue.severity === 'high' ? '#EF4444' : issue.severity === 'medium' ? '#F59E0B' : '#64748B';
              const IssueIcon = issue.severity === 'high' ? AlertCircle : issue.severity === 'medium' ? AlertTriangle : Info;
              return (
                <div key={issue.id} className="ac-row">
                  <div className="ac-row-main" style={{ alignItems: 'flex-start' }}>
                    <IssueIcon size={14} color={color} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--pcms-text)' }}>{issue.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--pcms-muted)', marginTop: 1 }}>{issue.detail}</div>
                    </div>
                  </div>
                  <button type="button" className="ac-btn" onClick={() => navigate(`/admin/dashboard/${issue.fixTab}`)}>
                    Resolve <ArrowRight size={11} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
