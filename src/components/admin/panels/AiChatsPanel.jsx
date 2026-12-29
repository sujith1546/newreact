import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { fetchCached, getCached, invalidateCache } from '../shared/adminQueryCache';
import {
  Loader2, MessageSquare, Sparkles, Trash2, UserCheck,
  ShieldAlert, CheckCircle2, ArrowLeft, Search, Copy, Check
} from 'lucide-react';

export default function AiChatsPanel() {
  const [sessions, setSessions] = useState(() => getCached('chats:sessions') || []);
  const [loading, setLoading] = useState(() => !getCached('chats:sessions'));
  const [selectedSession, setSelectedSession] = useState(null);
  const selectedSessionRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [kbGaps, setKbGaps] = useState(() => getCached('chats:kb_gaps') || []);
  const [activeTab, setActiveTab] = useState('sessions');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedGapId, setCopiedGapId] = useState(null);
  const [chatError, setChatError] = useState(null);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));

  useEffect(() => {
    selectedSessionRef.current = selectedSession;
  }, [selectedSession]);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const fetchSessions = async (force = false) => {
    if (force || !getCached('chats:sessions')) setLoading(true);
    try {
      const data = await fetchCached(
        'chats:sessions',
        async () => {
          const { data: rows, error } = await supabase
            .from('chat_sessions')
            .select('id, created_at')
            .order('created_at', { ascending: false })
            .limit(100);
          return !error && rows ? rows : [];
        },
        { ttlMs: 25_000, force }
      );
      setSessions(data || []);
    } catch {}
    setLoading(false);
  };

  const fetchKbGaps = async (force = false) => {
    try {
      const data = await fetchCached(
        'chats:kb_gaps',
        async () => {
          const { data: rows, error } = await supabase
            .from('kb_gaps')
            .select('id, query, top_score, created_at')
            .order('created_at', { ascending: false })
            .limit(40);
          return !error && rows ? rows : [];
        },
        { ttlMs: 30_000, force }
      );
      setKbGaps(data || []);
    } catch {}
  };

  // Single mount subscription — uses ref so changing selectedSession never re-subscribes!
  useEffect(() => {
    fetchSessions(false);
    fetchKbGaps(false);

    const sessionSub = supabase
      .channel('pcms_ai_sessions_live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_sessions' }, (payload) => {
        invalidateCache('chats:sessions');
        setSessions((prev) => [payload.new, ...prev]);
      })
      .subscribe();

    const messageSub = supabase
      .channel('pcms_ai_messages_live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        if (payload.new.session_id === selectedSessionRef.current) {
          setMessages((prev) => (prev.some((m) => m.id === payload.new.id) ? prev : [...prev, payload.new]));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(sessionSub);
      supabase.removeChannel(messageSub);
    };
  }, []);

  const deleteSession = async (id) => {
    if (!window.confirm('Delete this chat session and all its messages?')) return;
    const { error } = await supabase.from('chat_sessions').delete().eq('id', id);
    if (!error) {
      invalidateCache('chats:sessions');
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (selectedSession === id) {
        setSelectedSession(null);
        setMessages([]);
      }
      window.dispatchEvent(new CustomEvent('pcms_data_updated', { detail: { table: 'chat_sessions' } }));
    } else {
      setChatError(`Failed to delete session: ${error.message}`);
    }
  };

  const loadMessages = async (sessionId) => {
    setSelectedSession(sessionId);
    setChatError(null);
    setLoadingMessages(true);
    const { data, error } = await supabase
      .from('chat_messages')
      .select('id, role, content, created_at')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });
    if (error) {
      setChatError(`Failed to load transcript: ${error.message}`);
      setMessages([]);
    } else {
      setMessages(data || []);
    }
    setLoadingMessages(false);
  };

  const dismissGap = async (id) => {
    const { error } = await supabase.from('kb_gaps').delete().eq('id', id);
    if (error) {
      setChatError(`Could not dismiss KB gap: ${error.message}`);
      return;
    }
    invalidateCache('chats:kb_gaps');
    setKbGaps((prev) => prev.filter((g) => g.id !== id));
  };

  const handleCopyGapDraft = (gap) => {
    const template = `## KB FAQ Entry\nQuestion: ${gap.query}\nAnswer: [Add verified answer referencing Sujith's real background/projects/skills]`;
    navigator.clipboard.writeText(template);
    setCopiedGapId(gap.id);
    setTimeout(() => setCopiedGapId(null), 1800);
  };

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => String(s.id || '').toLowerCase().includes(q) || new Date(s.created_at).toLocaleDateString().toLowerCase().includes(q));
  }, [sessions, searchQuery]);

  if (loading) return <div className="ac-loading"><Loader2 className="spin" size={20} /></div>;

  const activeToday = sessions.filter((s) => new Date(s.created_at).toDateString() === new Date().toDateString()).length;

  return (
    <div className="ac-page" style={{ height: isMobile ? 'auto' : 'calc(100vh - 96px)' }}>
      <div className="ac-bar">
        <div className="ac-bar-left">
          <div className="ac-seg" role="tablist" aria-label="AI chat views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'sessions'}
              className={`ac-seg-btn${activeTab === 'sessions' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('sessions')}
            >
              Transcripts <span className="ac-mono" style={{ opacity: 0.65 }}>{sessions.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'gaps'}
              className={`ac-seg-btn${activeTab === 'gaps' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('gaps')}
            >
              KB Gaps
              {kbGaps.length > 0 && (
                <span style={{ background: '#ef4444', color: '#fff', fontSize: 9.5, borderRadius: 99, padding: '0 5px', fontWeight: 700 }}>
                  {kbGaps.length}
                </span>
              )}
            </button>
          </div>

          {activeTab === 'sessions' && (
            <div className="ac-search-wrap" style={{ maxWidth: 210 }}>
              <Search size={12} className="ac-search-ico" />
              <input
                type="text"
                className="ac-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter ID or date…"
              />
            </div>
          )}
        </div>
        <div className="ac-bar-right">
          <span className="ac-pill is-green"><span className="ac-dot" />Live Sync</span>
        </div>
      </div>

      <div className="ac-kpis">
        <div className="ac-kpi">
          <div className="ac-kpi-top"><span className="ac-kpi-label">Total Sessions</span><MessageSquare size={13} color="#8B5CF6" /></div>
          <div className="ac-kpi-val">{sessions.length}</div>
        </div>
        <div className="ac-kpi">
          <div className="ac-kpi-top"><span className="ac-kpi-label">Active Today</span><Sparkles size={13} color="#10B981" /></div>
          <div className="ac-kpi-val">{activeToday}</div>
        </div>
        <div className="ac-kpi">
          <div className="ac-kpi-top"><span className="ac-kpi-label">Loaded Msgs</span><UserCheck size={13} color="#3B82F6" /></div>
          <div className="ac-kpi-val">{selectedSession ? messages.length : '—'}</div>
        </div>
        <div className="ac-kpi">
          <div className="ac-kpi-top"><span className="ac-kpi-label">KB Gaps</span><ShieldAlert size={13} color="#F59E0B" /></div>
          <div className="ac-kpi-val">{kbGaps.length}</div>
        </div>
      </div>

      {chatError && (
        <div style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.24)', color: '#ef4444', fontSize: 11.5 }}>
          {chatError}
        </div>
      )}

      {activeTab === 'sessions' ? (
        <section
          className="ac-card"
          style={{
            flex: 1,
            flexDirection: isMobile ? 'column' : 'row',
            minHeight: isMobile ? 420 : 340,
          }}
        >
          {(!isMobile || !selectedSession) && (
            <div style={{
              width: isMobile ? '100%' : 268,
              borderRight: isMobile ? 'none' : '1px solid var(--pcms-line)',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
              minHeight: 0,
            }}>
              <div className="ac-card-head">
                <span className="ac-card-title">Recent Sessions</span>
                <span className="ac-card-meta ac-mono">{filteredSessions.length}</span>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', maxHeight: isMobile ? 380 : 'none' }}>
                {filteredSessions.length === 0 ? (
                  <div className="ac-empty">No matching sessions.</div>
                ) : filteredSessions.map((session) => {
                  const active = selectedSession === session.id;
                  return (
                    <button
                      type="button"
                      key={session.id}
                      onClick={() => loadMessages(session.id)}
                      style={{
                        width: '100%', textAlign: 'left', border: 0,
                        borderBottom: '1px solid var(--pcms-line)',
                        padding: '9px 12px', cursor: 'pointer', fontFamily: 'inherit',
                        background: active ? 'var(--pcms-panel-2)' : 'transparent',
                        display: 'flex', flexDirection: 'column', gap: 2,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 12, fontWeight: active ? 600 : 500, color: active ? 'var(--pcms-accent)' : 'var(--pcms-text)' }}>
                          Visitor Session
                        </span>
                        <span className="ac-mono" style={{ fontSize: 10, color: 'var(--pcms-muted-2)' }}>
                          {new Date(session.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <span className="ac-mono" style={{ fontSize: 10.5, color: 'var(--pcms-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {String(session?.id || 'session').split('-')[0]}…
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(!isMobile || selectedSession) && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0 }}>
              {selectedSession ? (
                <>
                  <div className="ac-card-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      {isMobile && (
                        <button type="button" className="ac-btn" onClick={() => setSelectedSession(null)}>
                          <ArrowLeft size={12} /> Back
                        </button>
                      )}
                      <span className="ac-card-title">Transcript</span>
                      <span className="ac-card-meta ac-mono" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {String(selectedSession).split('-')[0]}…
                      </span>
                    </div>
                    <button type="button" className="ac-btn is-danger" onClick={() => deleteSession(selectedSession)}>
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                  <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: isMobile ? 420 : 'none' }}>
                    {loadingMessages ? (
                      <div className="ac-loading"><Loader2 className="spin" size={18} /></div>
                    ) : messages.length === 0 ? (
                      <div className="ac-empty">Session opened with no messages.</div>
                    ) : messages.map((msg) => (
                      <div
                        key={msg.id}
                        style={{
                          alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                          maxWidth: isMobile ? '90%' : '76%',
                          background: msg.role === 'user' ? 'var(--pcms-text)' : 'var(--pcms-panel-2)',
                          color: msg.role === 'user' ? 'var(--pcms-bg)' : 'var(--pcms-text)',
                          padding: '8px 12px',
                          borderRadius: msg.role === 'user' ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
                          border: msg.role === 'user' ? 'none' : '1px solid var(--pcms-line)',
                        }}
                      >
                        <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.65, marginBottom: 3 }}>
                          {msg.role === 'user' ? 'Visitor' : 'Atom AI'}
                        </div>
                        <div style={{ fontSize: 12.5, lineHeight: 1.48, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                          {msg.content}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="ac-empty" style={{ margin: 'auto' }}>
                  Select a session to replay its transcript.
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        <section className="ac-card" style={{ flex: 1, overflowY: 'auto' }}>
          <div className="ac-card-head">
            <span className="ac-card-title">Low-Confidence Queries</span>
            <span className="ac-card-meta ac-mono">{kbGaps.length} flagged</span>
          </div>
          <div className="ac-card-body" style={{ paddingTop: 4, paddingBottom: 4, gap: 0 }}>
            {kbGaps.length === 0 ? (
              <div className="ac-empty">
                <CheckCircle2 size={22} color="#10b981" style={{ marginBottom: 6 }} />
                <div>No knowledge-base gaps detected.</div>
              </div>
            ) : kbGaps.map((gap) => (
              <div key={gap.id} className="ac-row">
                <div className="ac-row-main" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--pcms-text)' }}>“{gap.query}”</span>
                  <span className="ac-mono" style={{ fontSize: 10.5, color: 'var(--pcms-muted)' }}>
                    {Number.isFinite(gap.top_score) ? `Score ${(gap.top_score * 100).toFixed(0)}%` : 'Score N/A'} · {gap.created_at ? new Date(gap.created_at).toLocaleDateString() : '—'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <button type="button" className="ac-btn" onClick={() => handleCopyGapDraft(gap)}>
                    {copiedGapId === gap.id ? <Check size={11} /> : <Copy size={11} />}
                    {copiedGapId === gap.id ? 'Copied' : 'Draft FAQ'}
                  </button>
                  <button type="button" className="ac-icon-btn is-danger" style={{ width: 26, height: 26 }} onClick={() => dismissGap(gap.id)} title="Dismiss KB gap" aria-label="Dismiss KB gap">
                    <Trash2 size={12} />
                  </button>
                  <span className="ac-pill is-red">Needs KB</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
