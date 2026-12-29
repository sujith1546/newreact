import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, X, Loader2, RefreshCw, Copy, Check } from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';

const COLUMNS = [
  { key: 'new', label: 'New', color: '#6366F1' },
  { key: 'reviewed', label: 'Reviewed', color: '#F59E0B' },
  { key: 'contacted', label: 'Contacted', color: '#10B981' },
  { key: 'closed', label: 'Closed', color: '#64748B' },
];

const EMAIL_TEMPLATES = [
  {
    label: 'Initial Response',
    color: '#6366F1',
    subject: 'Re: Connecting regarding technical opportunities',
    body: `Hi [Name],\n\nThank you so much for reaching out! I appreciate you taking the time to review my portfolio.\n\nI'd be glad to discuss how my background in machine learning and full-stack engineering aligns with your team's initiatives. Would you be open to a brief 20-minute discussion this week?\n\nBest regards,\nSujith Thota`
  },
  {
    label: 'Interview Availability',
    color: '#10B981',
    subject: 'Re: Interview Scheduling - Sujith Thota',
    body: `Hi [Name],\n\nThank you for considering me for this position. I am very interested in learning more about the engineering challenges your team is solving.\n\nI am available for an interview on weekdays between 10:00 AM and 6:00 PM IST. Please feel free to send a calendar invite or link.\n\nLooking forward to speaking!\n\nBest,\nSujith Thota`
  },
  {
    label: 'Polite Decline',
    color: '#EC4899',
    subject: 'Re: Opportunity Discussion',
    body: `Hi [Name],\n\nThank you very much for getting in touch and thinking of me for this role.\n\nAt this moment, I am focused on specialized AI/ML systems roles that closely match my current focus. I would love to stay in touch for future possibilities.\n\nWarm regards,\nSujith Thota`
  },
];

function getPriorityScore(message) {
  const text = (message || '').toLowerCase();
  if (/senior|lead|principal|director|cto|vp|founder/.test(text)) return 5;
  if (/full.?time|permanent|offer|salary|package/.test(text)) return 4;
  if (/interview|opportunity|role|position|opening/.test(text)) return 3;
  if (/freelance|contract|part.?time|intern/.test(text)) return 2;
  return 1;
}

function getPriorityColor(score) {
  return { 5: '#10B981', 4: '#6366F1', 3: '#F59E0B', 2: '#F97316', 1: '#64748B' }[score] || '#64748B';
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

function MessageCard({ msg, onSelect, onMove, isSelected }) {
  const score = getPriorityScore(msg.message);
  const scoreColor = getPriorityColor(score);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      onClick={() => onSelect(msg)}
      style={{
        padding: '9px 10px',
        borderRadius: 8,
        background: isSelected ? 'var(--pcms-panel-2)' : 'var(--pcms-panel)',
        border: `1px solid ${isSelected ? 'var(--pcms-accent, #6366f1)' : 'var(--pcms-line)'}`,
        cursor: 'pointer',
        marginBottom: 6,
        transition: 'border-color 0.14s ease, background-color 0.14s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 3 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: scoreColor, flexShrink: 0 }} title={`Priority ${score}/5`} />
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--pcms-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {msg.name || 'Anonymous'}
          </span>
        </div>
        <span className="ac-mono" style={{ fontSize: 10, color: 'var(--pcms-muted-2)', flexShrink: 0 }}>{timeAgo(msg.created_at)}</span>
      </div>
      <div style={{ fontSize: 10.5, color: 'var(--pcms-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 4 }}>
        {msg.email}
      </div>
      <p style={{ margin: '0 0 7px', fontSize: 11.5, color: 'var(--pcms-text)', opacity: 0.86, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {msg.message}
      </p>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {COLUMNS.filter(c => c.key !== (msg.status === 'replied' ? 'contacted' : (msg.status || 'new'))).map(c => (
          <button
            key={c.key}
            type="button"
            onClick={e => { e.stopPropagation(); onMove(msg.id, c.key); }}
            style={{ fontSize: 9.5, padding: '2px 6px', borderRadius: 5, border: '1px solid var(--pcms-line)', background: 'var(--pcms-panel-2)', color: 'var(--pcms-muted)', cursor: 'pointer', fontWeight: 500 }}
          >
            → {c.label}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

export default function RecruiterCRMPanel() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [copiedTemplate, setCopiedTemplate] = useState(null);

  const loadMessages = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('contact_messages')
        .select('id, name, email, message, status, is_read, is_archived, is_spam, created_at')
        .order('created_at', { ascending: false });
      setMessages(data || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadMessages();
    const onRefresh = () => loadMessages();
    window.addEventListener('pcms_force_refresh', onRefresh);
    return () => window.removeEventListener('pcms_force_refresh', onRefresh);
  }, []);

  const handleMove = async (id, newStatus) => {
    try {
      const { error } = await supabase.from('contact_messages').update({ status: newStatus }).eq('id', id);
      if (error) return;
      setMessages(prev => prev.map(m => m.id === id ? { ...m, status: newStatus } : m));
      if (selected?.id === id) setSelected(prev => ({ ...prev, status: newStatus }));
      window.dispatchEvent(new CustomEvent('pcms_data_updated', { detail: { table: 'contact_messages' } }));
    } catch {}
  };

  const handleMarkRead = async (id) => {
    try {
      const { error } = await supabase.from('contact_messages').update({ is_read: true }).eq('id', id);
      if (error) return;
      setMessages(prev => prev.map(m => m.id === id ? { ...m, is_read: true } : m));
      if (selected?.id === id) setSelected(prev => ({ ...prev, is_read: true }));
      window.dispatchEvent(new CustomEvent('pcms_data_updated', { detail: { table: 'contact_messages' } }));
    } catch {}
  };

  const handleCopyTemplate = (template) => {
    const text = `Subject: ${template.subject}\n\n${template.body.replace('[Name]', selected?.name || 'there')}`;
    navigator.clipboard.writeText(text);
    setCopiedTemplate(template.label);
    setTimeout(() => setCopiedTemplate(null), 2000);
  };

  const activeLeads = messages.filter(m => !m.is_archived && !m.is_spam);
  const normalizeStage = (s) => (s === 'replied' ? 'contacted' : (s || 'new'));
  const columnMessages = (key) => activeLeads.filter(m => normalizeStage(m.status) === key);

  if (loading) {
    return <div className="ac-loading"><Loader2 size={20} className="spin" /></div>;
  }

  return (
    <div className="ac-page">
      <div className="ac-bar">
        <div className="ac-bar-left">
          <p className="ac-desc">Recruiter lead pipeline &amp; outreach templates</p>
          <span className="ac-pill ac-mono">{activeLeads.length} active</span>
          <span className="ac-pill is-accent ac-mono">{columnMessages('new').length} new</span>
          <span className="ac-pill is-green ac-mono">{columnMessages('contacted').length} contacted</span>
        </div>
        <div className="ac-bar-right">
          <button type="button" className="ac-icon-btn" onClick={loadMessages} title="Refresh leads" aria-label="Refresh">
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {/* Kanban */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10, flex: 1, minWidth: 0 }}>
          {COLUMNS.map(col => {
            const colMsgs = columnMessages(col.key);
            return (
              <div
                key={col.key}
                style={{
                  background: 'var(--pcms-panel-2)',
                  border: '1px solid var(--pcms-line)',
                  borderRadius: 10,
                  padding: 8,
                  minWidth: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px 8px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--pcms-text)' }}>
                    <span className="ac-dot" style={{ color: col.color }} aria-hidden="true" />
                    {col.label}
                  </span>
                  <span className="ac-mono" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--pcms-muted)' }}>{colMsgs.length}</span>
                </div>
                <div style={{ maxHeight: 410, overflowY: 'auto', scrollbarWidth: 'thin' }}>
                  <AnimatePresence>
                    {colMsgs.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--pcms-muted-2)', fontSize: 11 }}>Empty</div>
                    ) : (
                      colMsgs.map(msg => (
                        <MessageCard key={msg.id} msg={msg} onSelect={setSelected} onMove={handleMove} isSelected={selected?.id === msg.id} />
                      ))
                    )}
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>

        <AnimatePresence>
          {selected && (
            <motion.aside
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              className="ac-card"
              style={{ width: 276, flexShrink: 0 }}
            >
              <div className="ac-card-head">
                <span className="ac-card-title">Lead Details</span>
                <button type="button" className="ac-icon-btn" style={{ width: 24, height: 24, border: 'none', background: 'transparent' }} onClick={() => setSelected(null)} aria-label="Close details">
                  <X size={14} />
                </button>
              </div>
              <div className="ac-card-body">
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--pcms-text)' }}>{selected.name || 'Anonymous'}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--pcms-muted)', marginTop: 1 }}>{selected.email}</div>
                  <div className="ac-mono" style={{ fontSize: 10, color: 'var(--pcms-muted-2)', marginTop: 3 }}>Received {timeAgo(selected.created_at)} ago</div>
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {(() => {
                    const s = getPriorityScore(selected.message);
                    const c = getPriorityColor(s);
                    return <span className="ac-pill" style={{ borderColor: `${c}40`, background: `${c}12`, color: c }}>P{s} Priority</span>;
                  })()}
                  <span className={`ac-pill ${selected.is_read ? 'is-green' : 'is-red'}`}>
                    {selected.is_read ? 'Read' : 'Unread'}
                  </span>
                  {selected.status === 'replied' && (
                    <span className="ac-pill is-accent">Replied</span>
                  )}
                </div>
                <div style={{ padding: '9px 11px', borderRadius: 8, background: 'var(--pcms-panel-2)', border: '1px solid var(--pcms-line)', fontSize: 12, color: 'var(--pcms-text)', lineHeight: 1.5, maxHeight: 140, overflowY: 'auto' }}>
                  {selected.message}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <a
                    href={`mailto:${encodeURIComponent(selected.email || '')}?subject=${encodeURIComponent('Re: Inbound from portfolio')}&body=${encodeURIComponent(`Hi ${selected.name || 'there'},\n\n`)}`}
                    className="ac-btn is-primary"
                    style={{ flex: 1, justifyContent: 'center' }}
                  >
                    <Mail size={12.5} /> Reply
                  </a>
                  {!selected.is_read && (
                    <button type="button" className="ac-btn" onClick={() => handleMarkRead(selected.id)}>Mark Read</button>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--pcms-muted)', marginBottom: 5 }}>Move Stage</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {COLUMNS.filter(c => c.key !== normalizeStage(selected.status)).map(c => (
                      <button key={c.key} type="button" className="ac-btn" style={{ height: 24, fontSize: 10.5, padding: '0 8px' }} onClick={() => handleMove(selected.id, c.key)}>
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Response Templates */}
      <section className="ac-card">
        <div className="ac-card-head">
          <span className="ac-card-title">
            <Mail size={13} style={{ color: '#10B981' }} aria-hidden="true" />
            Email Templates
          </span>
          <span className="ac-card-meta">One-click copy</span>
        </div>
        <div className="ac-card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {EMAIL_TEMPLATES.map(t => (
              <div key={t.label} style={{ padding: '10px 12px', borderRadius: 9, background: 'var(--pcms-panel-2)', border: '1px solid var(--pcms-line)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--pcms-text)' }}>
                    <span className="ac-dot" style={{ color: t.color }} aria-hidden="true" />
                    {t.label}
                  </span>
                  <button type="button" className="ac-btn" style={{ height: 23, fontSize: 10.5, padding: '0 7px' }} onClick={() => handleCopyTemplate(t)}>
                    {copiedTemplate === t.label ? <Check size={11} color="#10B981" /> : <Copy size={11} />}
                    {copiedTemplate === t.label ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--pcms-muted)', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {t.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
