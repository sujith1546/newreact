import React, { useState, useEffect, useRef } from 'react';
import { Bell, Mail, Download, Bug, Settings, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { supabase } from '../../../lib/supabaseClient';
import { fetchCached } from './adminQueryCache';
import { subscribeDiagnostics } from '../../../core/diagnostics/diagnosticsEngine';

function timeAgo(ts) {
  if (!ts) return '';
  const mins = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function AdminNotificationsPopover({ unreadCount = 0, onNavigate }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [bugCount, setBugCount] = useState(0);
  const wrapRef = useRef(null);

  useEffect(() => {
    return subscribeDiagnostics((state) => {
      setBugCount((state?.issues || []).filter((i) => !i.resolved).length);
    });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetchCached(
      'notifications:popover_feed',
      async () => {
        const [{ data: msgs }, { data: acts }] = await Promise.all([
          supabase.from('contact_messages').select('id, name, email, is_read, created_at').order('created_at', { ascending: false }).limit(6),
          supabase.from('recruiter_events').select('id, event_type, created_at').order('created_at', { ascending: false }).limit(6),
        ]);
        const mapped = [
          ...(msgs || []).map((m) => ({
            id: `msg-${m.id}`,
            title: m.name || m.email || 'New message',
            sub: m.is_read ? 'Message · read' : 'Unread inquiry',
            ts: m.created_at,
            color: m.is_read ? '#64748B' : '#6366F1',
            route: 'messages',
            kind: 'mail',
          })),
          ...(acts || []).map((a) => ({
            id: `act-${a.id}`,
            title: {
              resume_download: 'Resume downloaded',
              github_click: 'GitHub link clicked',
              linkedin_click: 'LinkedIn profile clicked',
              contact_click: 'Contact drawer opened',
              contact_submit: 'Contact form submitted',
            }[a.event_type] || a.event_type,
            sub: 'Recruiter signal',
            ts: a.created_at,
            color: a.event_type === 'resume_download' ? '#10B981' : '#F59E0B',
            route: 'analytics',
            kind: 'event',
          })),
        ].sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 8);
        return mapped;
      },
      { ttlMs: 20_000 }
    )
      .then((res) => setItems(res || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  const totalBadge = (unreadCount > 0 ? unreadCount : 0) + (bugCount > 0 ? bugCount : 0);

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="pcms-tb-icon-btn"
        title="Activity & Alerts"
        aria-label="Open notifications"
        aria-expanded={open}
        style={{ position: 'relative' }}
      >
        <Bell size={13.5} aria-hidden="true" />
        {totalBadge > 0 && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 4,
              right: 4,
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: bugCount > 0 ? '#ef4444' : '#6366f1',
              border: '1.5px solid var(--pcms-panel)',
            }}
          />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="ac-bell-popover"
            role="dialog"
            aria-label="Recent activity and alerts"
          >
            <div className="ac-card-head" style={{ height: 34, padding: '0 12px' }}>
              <span className="ac-card-title" style={{ fontSize: 11.5 }}>Activity &amp; Alerts</span>
              <button
                type="button"
                onClick={() => { setOpen(false); onNavigate?.('notifications'); }}
                style={{ border: 0, background: 'none', color: 'var(--pcms-accent)', fontSize: 10.5, fontWeight: 600, cursor: 'pointer', padding: 0, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <Settings size={11} /> Preferences
              </button>
            </div>

            {bugCount > 0 && (
              <button
                type="button"
                onClick={() => { setOpen(false); onNavigate?.('diagnostics'); }}
                className="ac-bell-item"
                style={{ background: 'rgba(239,68,68,0.06)', borderBottom: '1px solid var(--pcms-line)' }}
              >
                <Bug size={13} color="#ef4444" style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: '#ef4444' }}>{bugCount} active diagnostic issue{bugCount > 1 ? 's' : ''}</div>
                  <div style={{ fontSize: 10, color: 'var(--pcms-muted)' }}>Open Bug Diagnostics</div>
                </div>
              </button>
            )}

            <div style={{ maxHeight: 280, overflowY: 'auto' }}>
              {loading ? (
                <div className="ac-loading" style={{ padding: 24 }}><Loader2 size={16} className="spin" /></div>
              ) : items.length === 0 ? (
                <div className="ac-empty" style={{ padding: 24 }}>All caught up</div>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => { setOpen(false); onNavigate?.(item.route); }}
                    className="ac-bell-item"
                  >
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                    {item.kind === 'mail' ? <Mail size={12.5} color={item.color} style={{ flexShrink: 0 }} /> : <Download size={12.5} color={item.color} style={{ flexShrink: 0 }} />}
                    <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--pcms-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                      <div style={{ fontSize: 10, color: 'var(--pcms-muted)' }}>{item.sub}</div>
                    </div>
                    <span className="ac-mono" style={{ fontSize: 10, color: 'var(--pcms-muted-2)', flexShrink: 0 }}>{timeAgo(item.ts)}</span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
