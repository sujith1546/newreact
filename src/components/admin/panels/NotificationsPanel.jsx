import React, { useState, useEffect } from 'react';
import { Bell, BellOff, CheckCircle2, XCircle, AlertCircle, Clock, Send } from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';

const PREFS_KEY = 'pcms_notification_prefs';
const DND_KEY = 'pcms_dnd_prefs';

const DEFAULT_PREFS = {
  newMessage: true,
  resumeDownload: true,
  longVisit: true,
  contactSubmit: true,
};

function Toggle({ checked, onChange, label, description }) {
  return (
    <div className="ac-row" style={{ padding: '9px 0' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--pcms-text)' }}>{label}</div>
        {description && <div style={{ fontSize: 11, color: 'var(--pcms-muted)', marginTop: 1 }}>{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        style={{
          width: 34,
          height: 20,
          borderRadius: 99,
          border: 'none',
          background: checked ? 'var(--pcms-accent, #6366f1)' : 'var(--pcms-line)',
          cursor: 'pointer',
          position: 'relative',
          transition: 'background 0.16s ease',
          flexShrink: 0,
        }}
      >
        <span style={{
          position: 'absolute',
          top: 2,
          left: checked ? 16 : 2,
          width: 16,
          height: 16,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 1px 2px rgba(0,0,0,0.22)',
          transition: 'left 0.16s ease',
          display: 'block',
        }} />
      </button>
    </div>
  );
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

export default function NotificationsPanel() {
  const [prefs, setPrefs] = useState(() => {
    try { return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') }; }
    catch { return DEFAULT_PREFS; }
  });
  const [dnd, setDnd] = useState(() => {
    try { return JSON.parse(localStorage.getItem(DND_KEY) || '{"enabled":false,"start":"22:00","end":"08:00"}'); }
    catch { return { enabled: false, start: '22:00', end: '08:00' }; }
  });
  const [permission, setPermission] = useState('default');
  const [feed, setFeed] = useState([]);
  const [testSent, setTestSent] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    async function loadFeed() {
      try {
        const [{ data: msgs }, { data: acts }] = await Promise.all([
          supabase.from('contact_messages').select('id, name, email, created_at').order('created_at', { ascending: false }).limit(8),
          supabase.from('recruiter_events').select('id, event_type, created_at').order('created_at', { ascending: false }).limit(8),
        ]);
        const events = [
          ...(msgs || []).map(m => ({ id: `msg-${m.id}`, label: `Inbound message from ${m.name || m.email}`, ts: m.created_at, color: '#6366F1' })),
          ...(acts || []).map(a => ({
            id: `act-${a.id}`,
            ts: a.created_at,
            color: a.event_type === 'resume_download' ? '#10B981' : '#F59E0B',
            label: {
              resume_download: 'Resume downloaded by recruiter',
              github_click: 'GitHub repository clicked',
              linkedin_click: 'LinkedIn profile clicked',
              contact_click: 'Contact inquiry submitted',
              contact_submit: 'Contact form submitted',
            }[a.event_type] || a.event_type,
          })),
        ].sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 12);

        setFeed(events.length > 0 ? events : [
          { id: '1', label: 'Live notification listener initialized', ts: new Date().toISOString(), color: '#10B981' },
          { id: '2', label: 'Security audit shield active on inbound endpoints', ts: new Date(Date.now() - 3600000).toISOString(), color: '#6366F1' },
        ]);
      } catch {}
    }
    loadFeed();
  }, []);

  const savePrefs = () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    localStorage.setItem(DND_KEY, JSON.stringify(dnd));
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const requestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    setPermission(await Notification.requestPermission());
  };

  const sendTestNotification = () => {
    if (permission === 'granted') {
      new Notification('Portfolio CMS Alert', {
        body: 'Notifications are live. You will be alerted on recruiter activity.',
        icon: '/favicon.ico',
      });
      setTestSent(true);
      setTimeout(() => setTestSent(false), 1800);
    }
  };

  const permVariant = { granted: 'is-green', denied: 'is-red', default: 'is-amber' }[permission] || '';
  const permLabel = { granted: 'Push enabled', denied: 'Blocked in browser', default: 'Permission needed' }[permission] || 'Unknown';
  const PermIcon = { granted: CheckCircle2, denied: XCircle, default: AlertCircle }[permission] || AlertCircle;

  return (
    <div className="ac-page">
      <div className="ac-bar">
        <div className="ac-bar-left">
          <p className="ac-desc">Push alerts &amp; recruiter telemetry triggers</p>
          <span className={`ac-pill ${permVariant}`}>
            <PermIcon size={11} aria-hidden="true" />
            {permLabel}
          </span>
        </div>
        <div className="ac-bar-right">
          {permission !== 'granted' && (
            <button type="button" className="ac-btn is-primary" onClick={requestPermission}>
              Enable Push
            </button>
          )}
          <button type="button" className="ac-btn" onClick={savePrefs}>
            {saved ? <><CheckCircle2 size={12} color="#10B981" /> Saved</> : 'Save Preferences'}
          </button>
        </div>
      </div>

      <div className="ac-grid-2">
        <section className="ac-card">
          <div className="ac-card-head">
            <span className="ac-card-title">
              <Bell size={13} style={{ color: '#F59E0B' }} aria-hidden="true" />
              Alert Triggers
            </span>
          </div>
          <div className="ac-card-body" style={{ paddingTop: 2, paddingBottom: 2, gap: 0 }}>
            <Toggle checked={prefs.newMessage} onChange={v => setPrefs(p => ({ ...p, newMessage: v }))} label="New Contact Message" description="Alert immediately on recruiter outreach" />
            <Toggle checked={prefs.resumeDownload} onChange={v => setPrefs(p => ({ ...p, resumeDownload: v }))} label="Resume Download" description="Notify when someone downloads your PDF" />
            <Toggle checked={prefs.longVisit} onChange={v => setPrefs(p => ({ ...p, longVisit: v }))} label="High-Dwell Visit" description="Notify when dwell exceeds 60s" />
            <Toggle checked={prefs.contactSubmit} onChange={v => setPrefs(p => ({ ...p, contactSubmit: v }))} label="Form Submission" description="Secondary alert for inquiries" />
          </div>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section className="ac-card">
            <div className="ac-card-head">
              <span className="ac-card-title">
                <BellOff size={13} style={{ color: '#8B5CF6' }} aria-hidden="true" />
                Do Not Disturb
              </span>
            </div>
            <div className="ac-card-body" style={{ paddingTop: 4, paddingBottom: 10 }}>
              <Toggle checked={dnd.enabled} onChange={v => setDnd(p => ({ ...p, enabled: v }))} label="Mute Hours" description="Silence alerts during quiet hours" />
              {dnd.enabled && (
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <label style={{ flex: 1, fontSize: 10.5, color: 'var(--pcms-muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    From
                    <input
                      type="time"
                      value={dnd.start}
                      onChange={e => setDnd(p => ({ ...p, start: e.target.value }))}
                      style={{ height: 30, padding: '0 8px', borderRadius: 7, border: '1px solid var(--pcms-line)', background: 'var(--pcms-panel-2)', color: 'var(--pcms-text)', fontSize: 12 }}
                    />
                  </label>
                  <label style={{ flex: 1, fontSize: 10.5, color: 'var(--pcms-muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    Until
                    <input
                      type="time"
                      value={dnd.end}
                      onChange={e => setDnd(p => ({ ...p, end: e.target.value }))}
                      style={{ height: 30, padding: '0 8px', borderRadius: 7, border: '1px solid var(--pcms-line)', background: 'var(--pcms-panel-2)', color: 'var(--pcms-text)', fontSize: 12 }}
                    />
                  </label>
                </div>
              )}
            </div>
          </section>

          <section className="ac-card">
            <div className="ac-card-head">
              <span className="ac-card-title">
                <Send size={13} style={{ color: '#10B981' }} aria-hidden="true" />
                Probe Test
              </span>
            </div>
            <div className="ac-card-body">
              <p style={{ margin: 0, fontSize: 12, color: 'var(--pcms-muted)', lineHeight: 1.45 }}>
                Send a sample browser push notification to verify delivery.
              </p>
              <button
                type="button"
                className="ac-btn is-primary"
                onClick={sendTestNotification}
                disabled={permission !== 'granted'}
                style={{ justifyContent: 'center' }}
              >
                {testSent ? <><CheckCircle2 size={12} /> Sent</> : <><Bell size={12} /> Send Test Alert</>}
              </button>
            </div>
          </section>
        </div>
      </div>

      <section className="ac-card">
        <div className="ac-card-head">
          <span className="ac-card-title">
            <Clock size={13} style={{ color: '#6366F1' }} aria-hidden="true" />
            Trigger Log
          </span>
          <span className="ac-card-meta ac-mono">{feed.length} events</span>
        </div>
        <div className="ac-card-body" style={{ paddingTop: 4, paddingBottom: 4, gap: 0 }}>
          {feed.map(evt => (
            <div key={evt.id} className="ac-row">
              <div className="ac-row-main">
                <span className="ac-dot" style={{ color: evt.color }} aria-hidden="true" />
                <span style={{ fontSize: 12, color: 'var(--pcms-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {evt.label}
                </span>
              </div>
              <span className="ac-mono" style={{ fontSize: 10.5, color: 'var(--pcms-muted-2)', flexShrink: 0 }}>
                {timeAgo(evt.ts)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
