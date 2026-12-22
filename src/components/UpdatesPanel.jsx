import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const css = `
.up-bell{position:relative;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1px solid var(--border-color,#e5e7eb);background:var(--bg-secondary,#fff);color:var(--text-primary,#111827);cursor:pointer;transition:border-color .2s,box-shadow .2s,transform .15s;box-shadow:0 2px 8px rgba(0,0,0,.04);padding:0;flex-shrink:0}
.up-bell:hover{border-color:#93b4f8;transform:translateY(-1px)}
.up-bell:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
.up-bell b{position:absolute;top:-3px;right:-3px;min-width:17px;height:17px;padding:0 3px;box-sizing:border-box;border-radius:99px;background:#ef4444;color:#fff;font:700 10px/13px system-ui;border:2px solid var(--bg-secondary,#fff);display:grid;place-items:center}
.up-back{position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,.35);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);animation:up-fade .25s;pointer-events:auto}
html[data-view="desktop"]:not(.admin-mode):not(:has(.admin-shell)) .up-back{zoom:1.3888889}
.up{position:absolute;top:0;right:0;bottom:0;width:min(420px,100%);display:flex;flex-direction:column;background:#fff;color:#111827;border-radius:0;box-shadow:-16px 0 48px rgba(15,23,42,.18);overflow:hidden;animation:up-in .35s cubic-bezier(.2,.8,.2,1);font-family:inherit;text-align:left}
.up-head{display:flex;justify-content:space-between;align-items:flex-start;padding:22px 22px 16px;border-bottom:1px solid #eef0f3}
.up h2{margin:0 0 5px;font-size:20px;letter-spacing:-.01em;color:inherit}
.up-live{display:flex;align-items:center;gap:7px;margin:0;font-size:12px;color:#6b7280}
.up-live i{width:7px;height:7px;border-radius:50%;background:#10b981;animation:up-ping 1.8s infinite}
.up-live.off i{background:#9ca3af;animation:none}
.up-x{width:32px;height:32px;border:0;border-radius:50%;background:#f3f4f6;font-size:19px;line-height:1;color:#4b5563;cursor:pointer;display:grid;place-items:center}
.up-x:hover{background:#e5e7eb;color:#111827}
.up-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:12px 22px;border-bottom:1px solid #eef0f3}
.up-bar button{border:1px solid #e5e7eb;background:transparent;color:inherit;border-radius:99px;padding:5px 11px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;transition:background-color .15s,border-color .15s,color .15s}
.up-bar button[aria-pressed="true"]{background:#111827;border-color:#111827;color:#fff}
.up-bar .up-sort{margin-left:auto;border-color:transparent;color:#2563eb;padding-right:4px}
.up-list{flex:1;overflow:auto;margin:0;padding:20px 22px;list-style:none}
.up-item{position:relative;padding:0 0 22px 24px;animation:up-rise .45s backwards}
.up-item::before{content:"";position:absolute;left:4px;top:14px;bottom:-4px;width:1px;background:#e5e7eb}
.up-item:last-child::before{display:none}
.up-item::after{content:"";position:absolute;left:0;top:4px;width:9px;height:9px;border-radius:50%;background:#d1d5db}
.up-item.new::after{background:#2563eb;box-shadow:0 0 0 4px #dbeafe}
.up-meta{display:flex;gap:8px;align-items:center;font-size:12px;color:#6b7280}
.up-tag{font-weight:600;padding:2px 8px;border-radius:99px;background:#f3f4f6;color:#4b5563}
.up-tag.Feature{background:#eff6ff;color:#1d4ed8}
.up-tag.Fix{background:#ecfdf5;color:#047857}
.up-tag.Design{background:#f5f3ff;color:#6d28d9}
.up-item h3{margin:8px 0 3px;font-size:14px;color:inherit}
.up-item p{margin:0;font-size:13px;line-height:1.55;color:#6b7280}
.up-empty{margin:auto;text-align:center;font-size:14px;color:#6b7280;padding:24px}
.dark .up,[data-theme="dark"] .up{background:#111318;color:#f3f4f6;box-shadow:-16px 0 48px rgba(0,0,0,.45)}
.dark .up-head,[data-theme="dark"] .up-head,.dark .up-bar,[data-theme="dark"] .up-bar{border-color:#272a33}
.dark .up-x,[data-theme="dark"] .up-x{background:#1c1f27;color:#cbd5e1}
.dark .up-x:hover,[data-theme="dark"] .up-x:hover{background:#272a33;color:#fff}
.dark .up-bar button,[data-theme="dark"] .up-bar button{border-color:#272a33}
.dark .up-bar button[aria-pressed="true"],[data-theme="dark"] .up-bar button[aria-pressed="true"]{background:#f3f4f6;border-color:#f3f4f6;color:#111827}
.dark .up-bar .up-sort,[data-theme="dark"] .up-bar .up-sort{color:#60a5fa}
.dark .up-item::before,[data-theme="dark"] .up-item::before{background:#272a33}
.dark .up-item::after,[data-theme="dark"] .up-item::after{background:#4b5563}
.dark .up-item.new::after,[data-theme="dark"] .up-item.new::after{background:#60a5fa;box-shadow:0 0 0 4px rgba(96,165,250,.22)}
.dark .up-item p,[data-theme="dark"] .up-item p,.dark .up-meta,[data-theme="dark"] .up-meta,.dark .up-live,[data-theme="dark"] .up-live{color:#9ca3af}
.dark .up-tag.Feature,[data-theme="dark"] .up-tag.Feature{background:rgba(37,99,235,.18);color:#93c5fd}
.dark .up-tag.Fix,[data-theme="dark"] .up-tag.Fix{background:rgba(16,185,129,.16);color:#6ee7b7}
.dark .up-tag.Design,[data-theme="dark"] .up-tag.Design{background:rgba(139,92,246,.18);color:#c4b5fd}
@keyframes up-fade{from{opacity:0}}
@keyframes up-in{from{opacity:0;transform:translateX(40px)}}
@keyframes up-rise{from{opacity:0;transform:translateY(10px)}}
@keyframes up-ping{0%{box-shadow:0 0 0 0 rgba(16,185,129,.5)}100%{box-shadow:0 0 0 8px rgba(16,185,129,0)}}
@media(prefers-reduced-motion:reduce){.up-back,.up,.up *{animation:none!important}}
`;

function ago(date) {
  const min = Math.floor((Date.now() - new Date(date)) / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  if (min < 1440) return `${Math.floor(min / 60)}h ago`;
  if (min < 43200) return `${Math.floor(min / 1440)}d ago`;
  return new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const readSeen = () => { try { return Number(localStorage.getItem("updatesSeen")) || 0; } catch { return 0; } };

export default function UpdatesPanel({ items = [], live = true }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(readSeen);
  const [before, setBefore] = useState(seen);
  const [type, setType] = useState("All");
  const [newest, setNewest] = useState(true);
  const list = items
    .filter((u) => type === "All" || u.type === type)
    .sort((a, b) => (new Date(b.created_at) - new Date(a.created_at)) * (newest ? 1 : -1));
  const count = (t) => (t === "All" ? items.length : items.filter((u) => u.type === t).length);
  const unread = items.filter((u) => new Date(u.created_at).getTime() > seen).length;

  function show() {
    setBefore(seen);
    setOpen(true);
  }

  // mark as read while the panel is open, including updates that arrive live
  useEffect(() => {
    if (!open || !unread) return;
    const now = Date.now();
    setSeen(now);
    try { localStorage.setItem("updatesSeen", String(now)); } catch { /* private mode */ }
  }, [open, unread]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <style>{css}</style>
      <button
        type="button"
        className="up-bell"
        onClick={show}
        aria-label={unread ? `What's new, ${unread} unread` : "What's new"}
        aria-expanded={open}
        title={unread ? `What's new · ${unread} unread` : "What's new"}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && <b>{unread > 9 ? "9+" : unread}</b>}
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div className="up-back" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <aside className="up" role="dialog" aria-modal="true" aria-label="What's new">
            <div className="up-head">
              <div>
                <h2>What&apos;s new</h2>
                <p className={live ? "up-live" : "up-live off"}><i />{live ? "Live website updates" : "Reconnecting…"}</p>
              </div>
              <button type="button" className="up-x" aria-label="Close" onClick={() => setOpen(false)} autoFocus>×</button>
            </div>
            <div className="up-bar">
              {["All", "Feature", "Fix", "Design"].map((t) => (
                <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}>
                  {t} {count(t)}
                </button>
              ))}
              <button type="button" className="up-sort" onClick={() => setNewest(!newest)}>
                {newest ? "Newest ↓" : "Oldest ↑"}
              </button>
            </div>
            {list.length === 0 ? <p className="up-empty">No updates yet.</p> : (
              <ul className="up-list" key={type + newest}>
                {list.map((u, i) => (
                  <li key={u.id} style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}
                    className={new Date(u.created_at).getTime() > before ? "up-item new" : "up-item"}>
                    <div className="up-meta"><span className={`up-tag ${u.type}`}>{u.type}</span>{ago(u.created_at)}</div>
                    <h3>{u.title}</h3>
                    <p>{u.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>,
        document.body
      )}
    </>
  );
}
