import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { Inbox, Kanban, FileText, Copy, Check, Mail, Clock, RefreshCw, Loader2, Sparkles } from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';
import { fetchCached, invalidateCache } from '../shared/adminQueryCache';
import PanelSkeleton from '../shared/PanelSkeleton';

const MessagesAdmin = lazy(() => import('./MessagesAdmin'));
const RecruiterCRMPanel = lazy(() => import('./RecruiterCRMPanel'));

const TEMPLATES_KEY = 'pcms_reply_templates_v1';

const DEFAULT_TEMPLATES = [
  {
    id: 'initial',
    label: 'Initial Response',
    subject: 'Re: Connecting regarding technical opportunities',
    body: `Hi [Name],\n\nThank you so much for reaching out! I appreciate you taking the time to review my portfolio.\n\nI'd be glad to discuss how my background in machine learning and full-stack engineering aligns with your team's initiatives. Would you be open to a brief 20-minute call this week?\n\nBest regards,\nSujith Thota`,
  },
  {
    id: 'interview',
    label: 'Interview Availability',
    subject: 'Re: Interview Scheduling - Sujith Thota',
    body: `Hi [Name],\n\nThank you for considering me for this position. I am very interested in learning more about the engineering challenges your team is solving.\n\nI am available on weekdays between 10:00 AM and 6:00 PM IST. Feel free to send a calendar invite or scheduling link.\n\nLooking forward to speaking!\n\nBest,\nSujith Thota`,
  },
  {
    id: 'decline',
    label: 'Polite Decline',
    subject: 'Re: Opportunity Discussion',
    body: `Hi [Name],\n\nThank you for thinking of me for this role.\n\nAt this moment, I am focused on AI/ML systems and full-stack roles closely aligned with my current trajectory. I'd love to stay connected for future openings.\n\nWarm regards,\nSujith Thota`,
  },
];

function TemplatesView() {
  const [templates, setTemplates] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(TEMPLATES_KEY) || 'null');
      return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_TEMPLATES;
    } catch {
      return DEFAULT_TEMPLATES;
    }
  });
  const [editingId, setEditingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const persist = (next) => {
    setTemplates(next);
    try { localStorage.setItem(TEMPLATES_KEY, JSON.stringify(next)); } catch {}
  };

  const handleCopy = (tpl) => {
    navigator.clipboard.writeText(`Subject: ${tpl.subject}\n\n${tpl.body}`);
    setCopiedId(tpl.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleUpdate = (id, field, value) => {
    persist(templates.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const handleAdd = () => {
    const id = `tpl_${Date.now()}`;
    persist([...templates, { id, label: 'New Template', subject: 'Re: Portfolio Inquiry', body: 'Hi [Name],\n\n' }]);
    setEditingId(id);
  };

  const handleDelete = (id) => {
    if (templates.length <= 1) return;
    persist(templates.filter((t) => t.id !== id));
    if (editingId === id) setEditingId(null);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
      {templates.map((tpl) => {
        const isEditing = editingId === tpl.id;
        return (
          <div key={tpl.id} className="ac-card">
            <div className="ac-card-head">
              {isEditing ? (
                <input
                  value={tpl.label}
                  onChange={(e) => handleUpdate(tpl.id, 'label', e.target.value)}
                  className="ac-search"
                  style={{ paddingLeft: 8, height: 24, maxWidth: 160 }}
                />
              ) : (
                <span className="ac-card-title">{tpl.label}</span>
              )}
              <div style={{ display: 'flex', gap: 4 }}>
                {isEditing && templates.length > 1 && (
                  <button type="button" className="ac-btn is-danger" style={{ height: 22, padding: '0 7px', fontSize: 10.5 }} onClick={() => handleDelete(tpl.id)}>
                    Delete
                  </button>
                )}
                <button type="button" className="ac-btn" style={{ height: 22, padding: '0 7px', fontSize: 10.5 }} onClick={() => setEditingId(isEditing ? null : tpl.id)}>
                  {isEditing ? 'Done' : 'Edit'}
                </button>
                <button type="button" className="ac-btn is-primary" style={{ height: 22, padding: '0 7px', fontSize: 10.5 }} onClick={() => handleCopy(tpl)}>
                  {copiedId === tpl.id ? <Check size={11} /> : <Copy size={11} />}
                  {copiedId === tpl.id ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
            <div className="ac-card-body">
              {isEditing ? (
                <>
                  <input
                    value={tpl.subject}
                    onChange={(e) => handleUpdate(tpl.id, 'subject', e.target.value)}
                    className="ac-search"
                    style={{ paddingLeft: 8, maxWidth: '100%' }}
                    placeholder="Subject line"
                  />
                  <textarea
                    rows={7}
                    value={tpl.body}
                    onChange={(e) => handleUpdate(tpl.id, 'body', e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 7,
                      border: '1px solid var(--pcms-line)',
                      background: 'var(--pcms-panel-2)',
                      color: 'var(--pcms-text)',
                      fontFamily: 'inherit',
                      fontSize: 11.5,
                      lineHeight: 1.5,
                      resize: 'vertical',
                    }}
                  />
                </>
              ) : (
                <>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--pcms-text)' }}>{tpl.subject}</div>
                  <p style={{ margin: 0, fontSize: 11.5, color: 'var(--pcms-muted)', lineHeight: 1.5, whiteSpace: 'pre-line', display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {tpl.body}
                  </p>
                </>
              )}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        onClick={handleAdd}
        className="ac-card"
        style={{
          minHeight: 140,
          alignItems: 'center',
          justifyContent: 'center',
          borderStyle: 'dashed',
          background: 'transparent',
          color: 'var(--pcms-muted)',
          cursor: 'pointer',
          fontSize: 12,
          fontWeight: 600,
          gap: 6,
        }}
      >
        <Sparkles size={15} /> + New Template
      </button>
    </div>
  );
}

export default function InboxCrmPanel({ initialView = 'list' }) {
  const [view, setView] = useState(initialView);
  const [summary, setSummary] = useState({ total: 0, unread: 0, overdue: 0, loading: true });

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  const loadSummary = useCallback(async (force = false) => {
    try {
      const data = await fetchCached(
        'inbox:summary',
        async () => {
          const { data: rows } = await supabase
            .from('contact_messages')
            .select('id, is_read, is_archived, is_spam, created_at')
            .order('created_at', { ascending: false });
          const all = rows || [];
          const active = all.filter((m) => !m.is_archived && !m.is_spam);
          const unread = active.filter((m) => !m.is_read);
          const cutoff = Date.now() - 48 * 60 * 60 * 1000;
          const overdue = unread.filter((m) => new Date(m.created_at).getTime() < cutoff);
          return { total: active.length, unread: unread.length, overdue: overdue.length, loading: false };
        },
        { ttlMs: 20_000, force }
      );
      if (data) setSummary(data);
    } catch {
      setSummary((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    loadSummary(false);
    const onRefresh = () => {
      invalidateCache('inbox:');
      loadSummary(true);
    };
    window.addEventListener('pcms_data_updated', onRefresh);
    window.addEventListener('pcms_force_refresh', onRefresh);
    return () => {
      window.removeEventListener('pcms_data_updated', onRefresh);
      window.removeEventListener('pcms_force_refresh', onRefresh);
    };
  }, [loadSummary]);

  const views = useMemo(() => ([
    { id: 'list', label: 'Inbox', Icon: Inbox },
    { id: 'pipeline', label: 'CRM Pipeline', Icon: Kanban },
    { id: 'templates', label: 'Templates', Icon: FileText },
  ]), []);

  return (
    <div className="ac-page">
      <div className="ac-bar">
        <div className="ac-bar-left">
          <div className="ac-seg" role="tablist" aria-label="Inbox view">
            {views.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                onClick={() => setView(id)}
                className={`ac-seg-btn${view === id ? ' is-active' : ''}`}
              >
                <Icon size={12} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {!summary.loading && (
            <>
              <span className="ac-pill ac-mono"><Mail size={10} /> {summary.total} active</span>
              {summary.unread > 0 && (
                <span className="ac-pill is-accent ac-mono">{summary.unread} unread</span>
              )}
              {summary.overdue > 0 && (
                <span className="ac-pill is-red ac-mono" title="Unread for more than 48 hours">
                  <Clock size={10} /> {summary.overdue} &gt;48h
                </span>
              )}
            </>
          )}
        </div>

        <div className="ac-bar-right">
          <button
            type="button"
            className="ac-icon-btn"
            onClick={() => { invalidateCache('inbox:'); window.dispatchEvent(new CustomEvent('pcms_force_refresh')); loadSummary(true); }}
            title="Refresh inbox"
            aria-label="Refresh inbox"
          >
            {summary.loading ? <Loader2 size={13} className="spin" /> : <RefreshCw size={13} />}
          </button>
        </div>
      </div>

      <Suspense fallback={<PanelSkeleton />}>
        {view === 'list' && <MessagesAdmin />}
        {view === 'pipeline' && <RecruiterCRMPanel />}
        {view === 'templates' && <TemplatesView />}
      </Suspense>
    </div>
  );
}
