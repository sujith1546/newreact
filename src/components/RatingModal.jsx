import { useEffect, useState } from "react";

const css = `
.rt-back{position:fixed;inset:0;z-index:100010;display:grid;place-items:center;padding:16px;background:rgba(15,23,42,.5);backdrop-filter:blur(6px);font-family:inherit}
.rt{position:relative;box-sizing:border-box;width:min(380px,100%);padding:32px 28px 24px;text-align:center;background:#fff;color:#111827;border-radius:20px;box-shadow:0 24px 60px rgba(15,23,42,.25);animation:rt-in .35s cubic-bezier(.2,.8,.2,1)}
.rt-x{position:absolute;top:14px;right:14px;width:30px;height:30px;border:0;border-radius:50%;background:transparent;color:#6b7280;font-size:20px;cursor:pointer}
.rt-x:hover{background:#f3f4f6}
.rt-check{width:56px;height:56px;margin:0 auto 16px;border-radius:50%;display:grid;place-items:center;background:#ecfdf5;color:#059669;box-shadow:0 0 0 8px #f6fefa}
.rt-check path{stroke-dasharray:24;stroke-dashoffset:24;animation:rt-draw .45s .2s ease forwards}
.rt h2{margin:0 0 6px;font-size:21px;letter-spacing:-.01em}
.rt-sub{margin:0;font-size:14px;color:#6b7280}
.rt-score{margin:22px 0;padding:18px 0;border-block:1px solid #eef0f3}
.rt-score b{font-size:46px;line-height:1;letter-spacing:-.03em}
.rt-score b+span{font-size:15px;color:#9ca3af}
.rt-stars{position:relative;display:block;width:max-content;margin:8px auto 6px;font-size:22px;letter-spacing:3px;color:#e5e7eb;line-height:1}
.rt-stars i{position:absolute;left:0;top:0;overflow:hidden;white-space:nowrap;font-style:normal;color:#f59e0b}
.rt-meta{margin:0;font-size:13px;color:#6b7280}
.rt-done{width:100%;padding:13px;border:0;border-radius:12px;background:#111827;color:#fff;font:inherit;font-weight:600;cursor:pointer}
.rt-done:hover{background:#000}
.dark .rt,[data-theme="dark"] .rt{background:#111318;color:#f3f4f6}
.dark .rt-score,[data-theme="dark"] .rt-score{border-color:#272a33}
.dark .rt-done,[data-theme="dark"] .rt-done{background:#f3f4f6;color:#111827}
.rt-step{animation:rt-up .4s cubic-bezier(.2,.8,.2,1)}
.rt-icon{width:56px;height:56px;margin:0 auto 16px;border-radius:16px;display:grid;place-items:center;background:#fffbeb;color:#f59e0b;font-size:28px;animation:rt-pop .5s cubic-bezier(.3,1.6,.5,1)}
.rt-pick{display:flex;justify-content:center;gap:4px;margin:22px 0 6px}
.rt-pick button{border:0;background:none;padding:0 3px;font-size:40px;line-height:1;color:#e5e7eb;cursor:pointer;transition:transform .2s cubic-bezier(.3,1.8,.5,1),color .15s;animation:rt-pop .4s backwards}
.rt-pick button.on{color:#f59e0b}
.rt-pick button:hover,.rt-pick button:focus-visible{transform:scale(1.22) rotate(-6deg)}
.rt-label{height:20px;margin:0 0 18px;font-size:13px;font-weight:600;color:#6b7280}
.rt-done:disabled{opacity:.4;cursor:default}
.rt-err{margin:10px 0 0;font-size:13px;color:#dc2626}
.rt-success{position:relative}
.rt-burst i{position:absolute;left:50%;top:28px;width:7px;height:7px;margin:-3px;border-radius:50%;background:#f59e0b;opacity:0;animation:rt-burst .7s .25s ease-out}
.rt-burst i:nth-child(even){background:#2563eb}
@keyframes rt-up{from{opacity:0;transform:translateY(12px)}}
@keyframes rt-pop{from{opacity:0;transform:scale(.4)}}
@keyframes rt-burst{0%{opacity:1;transform:rotate(var(--a)) translateY(-20px)}100%{opacity:0;transform:rotate(var(--a)) translateY(-70px) scale(.3)}}
@keyframes rt-in{from{opacity:0;transform:translateY(14px) scale(.97)}}
@keyframes rt-draw{to{stroke-dashoffset:0}}
@media(prefers-reduced-motion:reduce){.rt *,.rt{animation:none!important;transition:none!important}.rt-check path{stroke-dashoffset:0}}
`;

const labels = ["Tap a star", "Poor", "Fair", "Good", "Great", "Excellent!"];

export default function RatingModal({ mine, average, total, onSubmit, onClose }) {
  const [pick, setPick] = useState(0);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shown = hover || pick;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await onSubmit(pick);
    } catch {
      setError("Couldn't save your rating. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rt-back" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <style>{css}</style>
      <div className="rt" role="dialog" aria-modal="true" aria-labelledby="rt-title">
        <button type="button" className="rt-x" aria-label="Close" onClick={onClose}>×</button>
        {!mine ? (
          <div className="rt-step" key="ask">
            <div className="rt-icon" aria-hidden="true">★</div>
            <h2 id="rt-title">How's my portfolio?</h2>
            <p className="rt-sub">Your rating takes just a second.</p>
            <div className="rt-pick" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" className={n <= shown ? "on" : ""}
                  style={{ animationDelay: `${n * 60}ms` }} aria-label={`${n} out of 5`}
                  aria-pressed={pick === n} onMouseEnter={() => setHover(n)}
                  onClick={() => setPick(n)}>★</button>
              ))}
            </div>
            <p className="rt-label" aria-live="polite">{labels[shown]}</p>
            <button type="button" className="rt-done" disabled={!pick || busy} onClick={submit}>
              {busy ? "Saving…" : "Submit rating"}
            </button>
            {error && <p className="rt-err" role="alert">{error}</p>}
          </div>
        ) : (
          <div className="rt-step rt-success" key="thanks">
            <span className="rt-burst" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--a": `${i * 36}deg` }} />)}
            </span>
        <div className="rt-check">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </div>
        <h2 id="rt-title">Thanks for your rating!</h2>
        <p className="rt-sub">You gave {mine} out of 5 stars.</p>
        <div className="rt-score">
          <b>{Number(average).toFixed(1)}</b><span> / 5</span>
          <span className="rt-stars" aria-hidden="true">★★★★★<i style={{ width: `${(average / 5) * 100}%` }}>★★★★★</i></span>
          <p className="rt-meta">Average from {total} {total === 1 ? "rating" : "ratings"}</p>
        </div>
        <button type="button" className="rt-done" onClick={onClose} autoFocus>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}
