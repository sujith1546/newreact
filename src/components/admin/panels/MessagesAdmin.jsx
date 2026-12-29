import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { Archive, ArchiveRestore, Trash2, Star, Search, Download, Mail, Loader2 } from 'lucide-react';

export function useMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let channel;
    async function load() {
      const { data } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false });
      setMessages(data || []);
      setLoading(false);
    }
    load();

    channel = supabase
      .channel('pcms_messages_admin_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contact_messages' }, (payload) => {
        setMessages((prev) => {
          if (payload.eventType === 'INSERT') return [payload.new, ...prev];
          if (payload.eventType === 'UPDATE') return prev.map((m) => (m.id === payload.new.id ? payload.new : m));
          if (payload.eventType === 'DELETE') return prev.filter((m) => m.id !== payload.old.id);
          return prev;
        });
      })
      .subscribe();

    return () => channel && supabase.removeChannel(channel);
  }, []);

  return { messages, loading };
}

export function useUnreadCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let channel;
    async function load() {
      const { count: c } = await supabase
        .from('contact_messages')
        .select('id', { count: 'exact', head: true })
        .eq('is_read', false)
        .eq('is_archived', false)
        .eq('is_spam', false);
      setCount(c || 0);
    }
    load();

    channel = supabase
      .channel('pcms_messages_unread_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contact_messages' }, load)
      .subscribe();

    return () => channel && supabase.removeChannel(channel);
  }, []);

  return count;
}

export function UnreadBadge() {
  const count = useUnreadCount();
  if (!count) return null;
  return (
    <span style={{
      background: 'var(--pcms-red, #EF4444)',
      color: '#fff',
      fontSize: 10,
      fontWeight: 700,
      padding: '1px 6px',
      borderRadius: 999,
      lineHeight: 1.4,
      fontVariantNumeric: 'tabular-nums',
    }}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

export function useMessageActions(onError) {
  const notify = () => {
    window.dispatchEvent(new CustomEvent('pcms_data_updated', { detail: { table: 'contact_messages' } }));
  };
  async function update(id, patch) {
    const { error } = await supabase.from('contact_messages').update(patch).eq('id', id);
    if (error) onError?.(error.message);
    else notify();
  }
  async function bulkUpdate(ids, patch) {
    if (!ids.length) return;
    const { error } = await supabase.from('contact_messages').update(patch).in('id', ids);
    if (error) onError?.(error.message);
    else notify();
  }
  async function remove(id) {
    const { error } = await supabase.from('contact_messages').delete().eq('id', id);
    if (error) onError?.(error.message);
    else notify();
  }
  async function bulkRemove(ids) {
    if (!ids.length) return;
    const { error } = await supabase.from('contact_messages').delete().in('id', ids);
    if (error) onError?.(error.message);
    else notify();
  }
  return { update, bulkUpdate, remove, bulkRemove };
}

function MessageRow({ msg, selected, onToggleSelect, actions }) {
  const [expanded, setExpanded] = useState(false);
  const [notes, setNotes] = useState(msg.notes || '');

  useEffect(() => {
    setNotes(msg.notes || '');
  }, [msg.notes]);

  function openAndMarkRead() {
    setExpanded((e) => !e);
    if (!msg.is_read) actions.update(msg.id, { is_read: true });
  }

  function markReplied() {
    actions.update(msg.id, { status: 'replied', replied_at: new Date().toISOString() });
  }

  function handleNotesBlur() {
    if ((msg.notes || '') !== notes) {
      actions.update(msg.id, { notes });
    }
  }

  function handleDelete() {
    if (!window.confirm(`Delete message from "${msg.name || msg.email || 'this sender'}"?`)) return;
    actions.remove(msg.id);
  }

  const initial = msg.name ? msg.name.charAt(0).toUpperCase() : '?';

  return (
    <div style={{
      borderBottom: '1px solid var(--pcms-line)',
      background: !msg.is_read ? 'color-mix(in srgb, var(--pcms-accent, #6366f1) 4%, transparent)' : 'transparent',
    }}>
      <div style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <input
          type="checkbox"
          className="pcms-chk"
          checked={selected}
          onChange={() => onToggleSelect(msg.id)}
          aria-label={`Select message from ${msg.name}`}
        />

        <button
          type="button"
          onClick={() => actions.update(msg.id, { is_starred: !msg.is_starred })}
          aria-label={msg.is_starred ? 'Unstar message' : 'Star message'}
          style={{ border: 0, background: 'transparent', padding: 2, cursor: 'pointer', color: msg.is_starred ? '#d97706' : 'var(--pcms-muted-2)', display: 'inline-flex' }}
        >
          <Star size={14} fill={msg.is_starred ? '#d97706' : 'none'} />
        </button>

        <div
          style={{
            width: 28, height: 28, borderRadius: '50%',
            background: msg.is_read ? 'var(--pcms-panel-2)' : 'color-mix(in srgb, var(--pcms-accent, #6366f1) 14%, transparent)',
            color: msg.is_read ? 'var(--pcms-muted)' : 'var(--pcms-accent, #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 11.5, flexShrink: 0,
          }}
        >
          {initial}
        </div>

        <button
          type="button"
          onClick={openAndMarkRead}
          style={{
            flex: 1, minWidth: 0, border: 0, background: 'transparent',
            textAlign: 'left', padding: 0, cursor: 'pointer', fontFamily: 'inherit',
            display: 'flex', alignItems: 'center', gap: 10,
          }}
        >
          <span style={{
            width: 132, flexShrink: 0, fontSize: 12.5,
            fontWeight: msg.is_read ? 500 : 700, color: 'var(--pcms-text)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {msg.name}
          </span>
          <span style={{
            flex: 1, minWidth: 0, fontSize: 12, color: 'var(--pcms-muted)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {msg.message}
          </span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {msg.is_spam && <span className="ac-pill is-red" style={{ height: 19, fontSize: 9.5 }}>Spam</span>}
          {msg.status === 'replied' && <span className="ac-pill is-green" style={{ height: 19, fontSize: 9.5 }}>Replied</span>}
          {msg.status === 'closed' && <span className="ac-pill" style={{ height: 19, fontSize: 9.5 }}>Closed</span>}
          <span className="ac-mono" style={{ fontSize: 10.5, color: 'var(--pcms-muted-2)', width: 46, textAlign: 'right' }}>
            {new Date(msg.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
          <button
            type="button"
            className="ac-icon-btn"
            style={{ width: 24, height: 24, border: 'none', background: 'transparent' }}
            onClick={() => actions.update(msg.id, { is_archived: !msg.is_archived })}
            title={msg.is_archived ? 'Unarchive' : 'Archive'}
            aria-label={msg.is_archived ? 'Unarchive' : 'Archive'}
          >
            {msg.is_archived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
          </button>
          <button
            type="button"
            className="ac-icon-btn is-danger"
            style={{ width: 24, height: 24, border: 'none', background: 'transparent' }}
            onClick={handleDelete}
            title="Delete"
            aria-label="Delete message"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {expanded && (
        <div style={{ padding: '12px 14px 14px 56px', background: 'var(--pcms-panel-2)', borderTop: '1px solid var(--pcms-line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--pcms-text)' }}>{msg.email}</span>
            <div style={{ display: 'flex', gap: 10, fontSize: 10.5, color: 'var(--pcms-muted)' }} className="ac-mono">
              {msg.ip_address && <span>IP {msg.ip_address}</span>}
              {msg.referrer_path && <span>From {msg.referrer_path}</span>}
              <span>Spam {msg.spam_score ?? 0}/100</span>
            </div>
          </div>

          <p style={{ fontSize: 12.5, lineHeight: 1.55, color: 'var(--pcms-text)', margin: '0 0 10px', whiteSpace: 'pre-wrap' }}>
            {msg.message}
          </p>

          <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <a
              href={`mailto:${encodeURIComponent(msg.email || '')}?subject=${encodeURIComponent('Re: your message')}&body=${encodeURIComponent(`Hi ${msg.name || 'there'},\n\n`)}`}
              onClick={markReplied}
              className="ac-btn is-primary"
            >
              <Mail size={12} /> Reply
            </a>
            <select
              value={msg.status || 'new'}
              onChange={(e) => actions.update(msg.id, { status: e.target.value })}
              className="pcms-select"
              style={{ height: 28, fontSize: 11.5, padding: '0 8px' }}
            >
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
              <option value="contacted">Contacted</option>
              <option value="replied">Replied</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <textarea
            placeholder="Private note (only visible to you)…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={handleNotesBlur}
            style={{
              width: '100%', minHeight: 54, fontSize: 12, padding: '8px 10px',
              borderRadius: 8, border: '1px solid var(--pcms-line)',
              background: 'var(--pcms-panel)', fontFamily: 'inherit',
              resize: 'vertical', color: 'var(--pcms-text)', boxSizing: 'border-box',
            }}
          />
        </div>
      )}
    </div>
  );
}

export default function MessagesAdmin() {
  const { messages, loading } = useMessages();
  const [actionError, setActionError] = useState(null);
  const actions = useMessageActions((msg) => {
    setActionError(msg || 'Failed to update message');
    setTimeout(() => setActionError(null), 4000);
  });

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('inbox');
  const [sort, setSort] = useState('newest');
  const [selectedIds, setSelectedIds] = useState([]);

  // Clear selection when switching filters so bulk actions never affect hidden rows
  useEffect(() => {
    setSelectedIds([]);
  }, [filter]);

  // Drop deleted IDs from selection
  useEffect(() => {
    setSelectedIds((prev) => prev.filter((id) => messages.some((m) => m.id === id)));
  }, [messages]);

  const FILTER_OPTIONS = [
    { key: 'inbox', label: 'Inbox' },
    { key: 'unread', label: 'Unread' },
    { key: 'starred', label: 'Starred' },
    { key: 'archived', label: 'Archived' },
    { key: 'spam', label: 'Spam' },
  ];

  const filtered = useMemo(() => {
    let list = messages;
    if (filter === 'inbox') list = list.filter((m) => !m.is_archived && !m.is_spam);
    if (filter === 'unread') list = list.filter((m) => !m.is_read && !m.is_archived && !m.is_spam);
    if (filter === 'starred') list = list.filter((m) => m.is_starred);
    if (filter === 'archived') list = list.filter((m) => m.is_archived);
    if (filter === 'spam') list = list.filter((m) => m.is_spam);

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (m) => (m.name || '').toLowerCase().includes(q) || (m.email || '').toLowerCase().includes(q) || (m.message || '').toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) =>
      sort === 'newest' ? new Date(b.created_at) - new Date(a.created_at) : new Date(a.created_at) - new Date(b.created_at)
    );
  }, [messages, filter, query, sort]);

  function toggleSelect(id) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleBulk(patch, mode) {
    if (mode === 'delete') {
      if (!window.confirm(`Delete ${selectedIds.length} selected message(s)? This cannot be undone.`)) return;
      await actions.bulkRemove(selectedIds);
    } else {
      await actions.bulkUpdate(selectedIds, patch);
    }
    setSelectedIds([]);
  }

  function exportCsv() {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Date', 'Name', 'Email', 'Message', 'Status', 'Starred', 'Location'],
      ...filtered.map((m) => [
        esc(new Date(m.created_at).toLocaleDateString('en-IN')),
        esc(m.name),
        esc(m.email),
        esc(m.message),
        esc(m.status || 'new'),
        esc(m.is_starred ? 'yes' : 'no'),
        esc(m.location || ''),
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `messages-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="ac-page">
      <div className="ac-bar">
        <div className="ac-bar-left">
          <div className="ac-seg" role="tablist" aria-label="Message filters">
            {FILTER_OPTIONS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                className={`ac-seg-btn${filter === f.key ? ' is-active' : ''}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="ac-pill ac-mono">{filtered.length}</span>
        </div>

        <div className="ac-bar-right">
          <div className="ac-search-wrap" style={{ minWidth: 180, maxWidth: 240 }}>
            <Search size={13} className="ac-search-ico" aria-hidden="true" />
            <input
              className="ac-search"
              placeholder="Search messages…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select className="pcms-select" value={sort} onChange={(e) => setSort(e.target.value)} style={{ height: 28, fontSize: 11.5 }}>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
          <button type="button" className="ac-btn" onClick={exportCsv}>
            <Download size={12} /> CSV
          </button>
        </div>
      </div>

      {actionError && (
        <div style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.24)', color: '#ef4444', fontSize: 11.5 }}>
          {actionError}
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="ac-bar" style={{ padding: '6px 12px', borderRadius: 9, background: 'var(--pcms-panel-2)', border: '1px solid var(--pcms-line)' }}>
          <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--pcms-text)' }}>{selectedIds.length} selected</span>
          <div className="ac-bar-right">
            <button type="button" className="ac-btn" onClick={() => handleBulk({ is_read: true })}>Mark read</button>
            <button type="button" className="ac-btn" onClick={() => handleBulk({ is_archived: true })}>Archive</button>
            <button type="button" className="ac-btn is-danger" onClick={() => handleBulk(null, 'delete')}>Delete</button>
          </div>
        </div>
      )}

      <section className="ac-card">
        {loading ? (
          <div className="ac-loading"><Loader2 size={20} className="spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="ac-empty">No messages in this view.</div>
        ) : (
          filtered.map((msg) => (
            <MessageRow
              key={msg.id}
              msg={msg}
              selected={selectedIds.includes(msg.id)}
              onToggleSelect={toggleSelect}
              actions={actions}
            />
          ))
        )}
      </section>
    </div>
  );
}
